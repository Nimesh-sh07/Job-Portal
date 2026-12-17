import mongoose from "mongoose";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";
import { Job } from "../models/jobSchema.js";
import { User } from "../models/userSchema.js";
import ErrorHandler from "../middlewares/error.js";
import { extractSkillsFromText, normalizeSkillList } from "../utils/skillMatcher.js";

const escapeRegex = (str) => String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get all jobs with search, filters, pagination, and sorting
export const getAllJobs = catchAsyncErrors(async (req, res, next) => {
  let {
    keyword = "",
    category,
    location,
    jobType,
    minSalary,
    maxSalary,
    page = 1,
    limit = 10,
    sortBy = "jobPostedOn",
    sortOrder = "desc",
  } = req.query;

  page = Math.max(1, parseInt(page, 10) || 1);
  limit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

  const query = { expired: false };

  const cleanKeyword = String(keyword || "").trim();
  if (cleanKeyword) {
    const safeKeyword = escapeRegex(cleanKeyword);
    query.$or = [
      { title: { $regex: safeKeyword, $options: "i" } },
      { description: { $regex: safeKeyword, $options: "i" } },
      { category: { $regex: safeKeyword, $options: "i" } },
      { city: { $regex: safeKeyword, $options: "i" } },
      { skillsRequired: { $regex: safeKeyword, $options: "i" } },
    ];
  }

  if (category) {
    query.category = { $regex: new RegExp(`^${escapeRegex(category)}$`, "i") };
  }
  if (location) {
    query.city = { $regex: escapeRegex(location), $options: "i" };
  }

  if (jobType === "fixed") {
    query.fixedSalary = { $exists: true, $ne: null };
  } else if (jobType === "ranged") {
    query.salaryFrom = { $exists: true, $ne: null };
  }

  const parsedMin = minSalary !== undefined && minSalary !== "" ? Number(minSalary) : null;
  const parsedMax = maxSalary !== undefined && maxSalary !== "" ? Number(maxSalary) : null;

  if (
    (parsedMin !== null && !Number.isNaN(parsedMin)) ||
    (parsedMax !== null && !Number.isNaN(parsedMax))
  ) {
    const salaryFilters = [];

    const fixedSalaryFilter = {};
    if (parsedMin !== null && !Number.isNaN(parsedMin)) fixedSalaryFilter.$gte = parsedMin;
    if (parsedMax !== null && !Number.isNaN(parsedMax)) fixedSalaryFilter.$lte = parsedMax;
    if (Object.keys(fixedSalaryFilter).length > 0) {
      salaryFilters.push({ fixedSalary: fixedSalaryFilter });
    }

    const rangedFilter = {};
    if (parsedMin !== null && !Number.isNaN(parsedMin)) rangedFilter.salaryTo = { $gte: parsedMin };
    if (parsedMax !== null && !Number.isNaN(parsedMax)) rangedFilter.salaryFrom = { $lte: parsedMax };
    if (Object.keys(rangedFilter).length > 0) {
      salaryFilters.push(rangedFilter);
    }

    if (salaryFilters.length > 0) {
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: salaryFilters }];
        delete query.$or;
      } else {
        query.$or = salaryFilters;
      }
    }
  }

  const skip = (page - 1) * limit;
  const dir = sortOrder === "asc" ? 1 : -1;
  const allowedSortFields = ["jobPostedOn", "fixedSalary", "salaryFrom", "salaryTo"];
  if (!allowedSortFields.includes(sortBy)) sortBy = "jobPostedOn";

  const sortOptions =
    sortBy === "fixedSalary"
      ? { fixedSalary: dir, salaryTo: dir, jobPostedOn: -1 }
      : { [sortBy]: dir };

  const totalJobs = await Job.countDocuments(query);
  const jobs = await Job.find(query)
    .sort(sortOptions)
    .skip(skip)
    .limit(limit)
    .populate("postedBy", "name avatar");

  res.status(200).json({
    success: true,
    jobs,
    totalJobs,
    totalPages: Math.max(1, Math.ceil(totalJobs / limit)),
    currentPage: page,
  });
});

// Post a job (auto-extracts skills if employer leaves skillsRequired blank)
export const postJob = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.user;
  if (role === "Job Seeker") {
    return next(new ErrorHandler("Job Seeker not allowed to access this resource.", 403));
  }

  const {
    title,
    description,
    category,
    country,
    city,
    location,
    fixedSalary,
    salaryFrom,
    salaryTo,
    skillsRequired = [],
  } = req.body;

  if (!title || !description || !category || !country || !city || !location) {
    return next(new ErrorHandler("Please provide full job details.", 400));
  }

  const hasFixed =
    fixedSalary !== undefined && fixedSalary !== null && String(fixedSalary).trim() !== "";
  const hasFrom =
    salaryFrom !== undefined && salaryFrom !== null && String(salaryFrom).trim() !== "";
  const hasTo =
    salaryTo !== undefined && salaryTo !== null && String(salaryTo).trim() !== "";

  if ((!hasFrom || !hasTo) && !hasFixed) {
    return next(new ErrorHandler("Please either provide fixed salary or ranged salary.", 400));
  }
  if ((hasFrom || hasTo) && hasFixed) {
    return next(new ErrorHandler("Cannot enter fixed and ranged salary together.", 400));
  }

  const salaryPayload = {};
  if (hasFixed) {
    const fixedNum = Number(fixedSalary);
    if (Number.isNaN(fixedNum) || fixedNum < 1000) {
      return next(new ErrorHandler("Fixed salary must be at least 1,000.", 400));
    }
    salaryPayload.fixedSalary = fixedNum;
  } else {
    const fromNum = Number(salaryFrom);
    const toNum = Number(salaryTo);
    if (Number.isNaN(fromNum) || Number.isNaN(toNum) || fromNum < 1000 || toNum < 1000) {
      return next(new ErrorHandler("Salary range values must be at least 1,000.", 400));
    }
    if (fromNum > toNum) {
      return next(new ErrorHandler("Salary From cannot exceed Salary To.", 400));
    }
    salaryPayload.salaryFrom = fromNum;
    salaryPayload.salaryTo = toNum;
  }

  let normalizedSkills = normalizeSkillList(skillsRequired);
  if (normalizedSkills.length === 0) {
    normalizedSkills = extractSkillsFromText(`${title} ${category} ${description}`);
  }

  const job = await Job.create({
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    country: country.trim(),
    city: city.trim(),
    location: location.trim(),
    ...salaryPayload,
    skillsRequired: normalizedSkills,
    postedBy: req.user._id,
  });

  res.status(200).json({ success: true, message: "Job Posted Successfully!", job });
});

// Delete job
export const deleteJob = catchAsyncErrors(async (req, res, next) => {
  if (req.user.role === "Job Seeker") {
    return next(new ErrorHandler("Job Seeker not allowed to access this resource.", 403));
  }

  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new ErrorHandler("Invalid job ID.", 400));
  }
  const job = await Job.findById(id);
  if (!job) {
    return next(new ErrorHandler("OOPS! Job not found.", 404));
  }
  if (job.postedBy.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("You are not authorized to delete this job.", 403));
  }

  await job.deleteOne();
  res.status(200).json({ success: true, message: "Job Deleted!" });
});

// Update job (strictly whitelists editable fields to prevent mass assignment)
export const updateJob = catchAsyncErrors(async (req, res, next) => {
  if (req.user.role === "Job Seeker") {
    return next(new ErrorHandler("Job Seeker not allowed to access this resource.", 403));
  }

  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new ErrorHandler("Invalid job ID.", 400));
  }

  let job = await Job.findById(id);
  if (!job) {
    return next(new ErrorHandler("OOPS! Job not found.", 404));
  }
  if (job.postedBy.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("You are not authorized to update this job.", 403));
  }

  const setUpdates = {};
  const unsetUpdates = {};

  for (const field of ["title", "description", "category", "country", "city", "location"]) {
    if (typeof req.body[field] === "string" && req.body[field].trim()) {
      setUpdates[field] = req.body[field].trim();
    }
  }
  if (typeof req.body.expired === "boolean") {
    setUpdates.expired = req.body.expired;
  }

  const hasFixed =
    req.body.fixedSalary !== undefined &&
    req.body.fixedSalary !== null &&
    String(req.body.fixedSalary).trim() !== "";
  const hasFrom =
    req.body.salaryFrom !== undefined &&
    req.body.salaryFrom !== null &&
    String(req.body.salaryFrom).trim() !== "";
  const hasTo =
    req.body.salaryTo !== undefined &&
    req.body.salaryTo !== null &&
    String(req.body.salaryTo).trim() !== "";

  if (hasFixed && (hasFrom || hasTo)) {
    return next(new ErrorHandler("Cannot enter fixed and ranged salary together.", 400));
  }
  if (hasFixed) {
    const fixedNum = Number(req.body.fixedSalary);
    if (Number.isNaN(fixedNum) || fixedNum < 1000) {
      return next(new ErrorHandler("Fixed salary must be at least 1,000.", 400));
    }
    setUpdates.fixedSalary = fixedNum;
    unsetUpdates.salaryFrom = "";
    unsetUpdates.salaryTo = "";
  } else if (hasFrom || hasTo) {
    const fromNum = hasFrom ? Number(req.body.salaryFrom) : job.salaryFrom;
    const toNum = hasTo ? Number(req.body.salaryTo) : job.salaryTo;
    if (Number.isNaN(fromNum) || Number.isNaN(toNum) || fromNum < 1000 || toNum < 1000) {
      return next(new ErrorHandler("Salary range values must be at least 1,000.", 400));
    }
    if (fromNum > toNum) {
      return next(new ErrorHandler("Salary From cannot exceed Salary To.", 400));
    }
    setUpdates.salaryFrom = fromNum;
    setUpdates.salaryTo = toNum;
    unsetUpdates.fixedSalary = "";
  }

  if (req.body.skillsRequired !== undefined) {
    let normalized = normalizeSkillList(req.body.skillsRequired);
    if (normalized.length === 0) {
      normalized = extractSkillsFromText(
        `${setUpdates.title || job.title} ${setUpdates.category || job.category} ${
          setUpdates.description || job.description
        }`
      );
    }
    setUpdates.skillsRequired = normalized;
  }

  const mongoUpdate = { $set: setUpdates };
  if (Object.keys(unsetUpdates).length > 0) {
    mongoUpdate.$unset = unsetUpdates;
  }

  job = await Job.findByIdAndUpdate(id, mongoUpdate, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, message: "Job Updated!", job });
});

// Get jobs posted by employer with filters
export const getMyJobs = catchAsyncErrors(async (req, res, next) => {
  if (req.user.role === "Job Seeker") {
    return next(new ErrorHandler("Job Seeker not allowed to access this resource.", 403));
  }

  let {
    search = "",
    status,
    fromDate,
    toDate,
    page = 1,
    limit = 20,
    sortBy = "jobPostedOn",
    sortOrder = "desc",
  } = req.query;

  page = Math.max(1, parseInt(page, 10) || 1);
  limit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  const query = { postedBy: req.user._id };

  const cleanSearch = String(search || "").trim();
  if (cleanSearch) {
    query.title = { $regex: escapeRegex(cleanSearch), $options: "i" };
  }

  if (status === "active") query.expired = false;
  else if (status === "expired") query.expired = true;

  if (fromDate || toDate) {
    query.jobPostedOn = {};
    if (fromDate) query.jobPostedOn.$gte = new Date(fromDate);
    if (toDate) query.jobPostedOn.$lte = new Date(toDate);
  }

  const skip = (page - 1) * limit;
  const allowedSortFields = ["jobPostedOn", "fixedSalary", "salaryFrom", "salaryTo"];
  if (!allowedSortFields.includes(sortBy)) sortBy = "jobPostedOn";
  const sortOptions = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

  const totalJobs = await Job.countDocuments(query);
  const jobs = await Job.find(query).sort(sortOptions).skip(skip).limit(limit);

  res.status(200).json({
    success: true,
    jobs,
    totalJobs,
    totalPages: Math.max(1, Math.ceil(totalJobs / limit)),
    currentPage: page,
  });
});

// Get single job by ID
export const getSingleJob = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new ErrorHandler("Job not found.", 404));
  }
  const job = await Job.findById(id).populate("postedBy", "name avatar");
  if (!job) {
    return next(new ErrorHandler("Job not found.", 404));
  }
  res.status(200).json({ success: true, job });
});

// Save job
export const saveJob = catchAsyncErrors(async (req, res, next) => {
  if (req.user.role !== "Job Seeker") {
    return next(new ErrorHandler("Only Job Seekers can save jobs.", 403));
  }

  const jobId = req.params.id;
  if (!mongoose.isValidObjectId(jobId)) {
    return next(new ErrorHandler("Invalid job ID.", 400));
  }
  const jobExists = await Job.exists({ _id: jobId });
  if (!jobExists) {
    return next(new ErrorHandler("Job not found.", 404));
  }

  const user = await User.findById(req.user._id);
  if (!user.savedJobs.some((id) => id.toString() === jobId)) {
    user.savedJobs.push(jobId);
    await user.save();
  }

  res.status(200).json({
    success: true,
    message: "Job saved successfully.",
    savedJobs: user.savedJobs,
  });
});

// Unsave job
export const unsaveJob = catchAsyncErrors(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  const jobId = req.params.id;

  user.savedJobs = user.savedJobs.filter((id) => id.toString() !== jobId);
  await user.save();

  res.status(200).json({
    success: true,
    message: "Job removed from saved list.",
    savedJobs: user.savedJobs,
  });
});

// Get saved jobs
export const getSavedJobs = catchAsyncErrors(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate({
    path: "savedJobs",
    populate: { path: "postedBy", select: "name avatar" },
  });
  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }
  const activeSavedJobs = (user.savedJobs || []).filter(Boolean);
  res.status(200).json({ success: true, savedJobs: activeSavedJobs });
});
