import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";
import ErrorHandler from "../middlewares/error.js";
import { Application } from "../models/applicationSchema.js";
import { Job } from "../models/jobSchema.js";
import {
  isValidResumeFile,
  isWithinFileSizeLimit,
  processAndStoreResume,
  extractSkillsFromResumeFile,
} from "../utils/resumeHelper.js";
import {
  computeMatchDetails,
  extractSkillsFromText,
  normalizeSkillList,
} from "../utils/skillMatcher.js";

export const postApplication = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.user;
  if (role === "Employer") {
    return next(new ErrorHandler("Employer not allowed to access this resource.", 403));
  }

  const { name, email, coverLetter, phone, address, jobId } = req.body;

  if (!jobId || !mongoose.isValidObjectId(jobId)) {
    return next(new ErrorHandler("Job not found!", 404));
  }
  const jobDetails = await Job.findById(jobId);
  if (!jobDetails) return next(new ErrorHandler("Job not found!", 404));
  if (jobDetails.expired) {
    return next(
      new ErrorHandler("This job posting is closed and no longer accepting applications.", 400)
    );
  }

  if (!name || !email || !coverLetter || !phone || !address) {
    return next(new ErrorHandler("Please fill all fields.", 400));
  }

  const cleanPhone = String(phone).replace(/[^0-9]/g, "");
  if (cleanPhone.length < 7) {
    return next(new ErrorHandler("Please provide a valid phone number.", 400));
  }

  const existingApplication = await Application.findOne({
    "applicantID.user": req.user._id,
    jobId,
  });
  if (existingApplication) {
    return next(new ErrorHandler("You have already applied for this job.", 400));
  }

  const hasUploadedFile = Boolean(req.files && req.files.resume);
  const hasProfileResume = Boolean(req.user && req.user.resume && req.user.resume.url);

  if (!hasUploadedFile && !hasProfileResume) {
    return next(new ErrorHandler("Resume File Required!", 400));
  }

  let resumeRecord = {
    public_id: null,
    url: "",
    parsed: null,
  };
  let candidateSkills = [];

  if (hasUploadedFile) {
    const resumeFile = req.files.resume;
    if (!isValidResumeFile(resumeFile)) {
      return next(
        new ErrorHandler("Invalid file type. Please upload PDF, DOCX, PNG, JPEG, or WEBP.", 400)
      );
    }
    if (!isWithinFileSizeLimit(resumeFile)) {
      return next(new ErrorHandler("Resume file size cannot exceed 5MB.", 400));
    }

    const stored = await processAndStoreResume(resumeFile);
    candidateSkills = stored.parsedSkills;
    resumeRecord = {
      public_id: stored.public_id,
      url: stored.url,
      parsed: { skills: candidateSkills },
    };
  } else {
    candidateSkills = normalizeSkillList(req.user.resume?.parsedSkills || []);

    if (
      candidateSkills.length === 0 &&
      req.user.resume?.url &&
      !req.user.resume.url.startsWith("http")
    ) {
      const filename = path.basename(req.user.resume.url);
      const localPath = path.resolve(process.cwd(), "uploads", "resumes", filename);
      if (fs.existsSync(localPath)) {
        candidateSkills = await extractSkillsFromResumeFile(localPath, filename);
      }
    }

    resumeRecord = {
      public_id: req.user.resume?.public_id || null,
      url: req.user.resume?.url || "",
      parsed: { skills: candidateSkills },
    };
  }

  const jobSkills =
    Array.isArray(jobDetails.skillsRequired) && jobDetails.skillsRequired.length > 0
      ? jobDetails.skillsRequired
      : extractSkillsFromText(
          `${jobDetails.title} ${jobDetails.category} ${jobDetails.description}`
        );

  const { score: fitScore } = computeMatchDetails(candidateSkills, jobSkills);

  try {
    const application = await Application.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      coverLetter: coverLetter.trim(),
      phone: Number(cleanPhone),
      address: address.trim(),
      applicantID: {
        user: req.user._id,
        role: "Job Seeker",
      },
      employerID: {
        user: jobDetails.postedBy,
        role: "Employer",
      },
      jobId,
      resume: resumeRecord,
      fitScore,
    });

    res.status(200).json({
      success: true,
      message: "Application Submitted!",
      application,
    });
  } catch (err) {
    if (err.code === 11000) {
      return next(new ErrorHandler("You have already applied for this job.", 400));
    }
    return next(err);
  }
});

export const employerGetAllApplications = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.user;
  if (role === "Job Seeker") {
    return next(new ErrorHandler("Job Seeker not allowed to access this resource.", 403));
  }
  const { _id } = req.user;
  const applications = await Application.find({ "employerID.user": _id })
    .sort({ _id: -1 })
    .populate(
      "jobId",
      "title description category city country fixedSalary salaryFrom salaryTo expired"
    )
    .populate("applicantID.user", "avatar");

  res.status(200).json({
    success: true,
    applications,
  });
});

export const jobseekerGetAllApplications = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.user;
  if (role === "Employer") {
    return next(new ErrorHandler("Employer not allowed to access this resource.", 403));
  }
  const { _id } = req.user;
  const applications = await Application.find({ "applicantID.user": _id })
    .sort({ _id: -1 })
    .populate(
      "jobId",
      "title description category city country fixedSalary salaryFrom salaryTo expired"
    )
    .populate("employerID.user", "name avatar");

  res.status(200).json({
    success: true,
    applications,
  });
});

export const jobseekerDeleteApplication = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.user;
  if (role === "Employer") {
    return next(new ErrorHandler("Employer not allowed to access this resource.", 403));
  }
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new ErrorHandler("Application not found!", 404));
  }
  const application = await Application.findById(id);
  if (!application) {
    return next(new ErrorHandler("Application not found!", 404));
  }
  if (application?.applicantID?.user?.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("You are not authorized to delete this application.", 403));
  }
  await application.deleteOne();
  res.status(200).json({
    success: true,
    message: "Application Deleted!",
  });
});

export const updateApplicationStatus = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.user;
  const { id } = req.params;
  const { status } = req.body;

  if (role !== "Employer") {
    return next(new ErrorHandler("Only Employer can update application status.", 403));
  }
  const allowedStatuses = ["Pending", "Accepted", "Rejected"];
  if (!allowedStatuses.includes(status)) {
    return next(new ErrorHandler("Invalid status value.", 400));
  }
  if (!mongoose.isValidObjectId(id)) {
    return next(new ErrorHandler("Application not found", 404));
  }

  const application = await Application.findById(id);
  if (!application) {
    return next(new ErrorHandler("Application not found", 404));
  }
  if (application?.employerID?.user?.toString() !== req.user._id.toString()) {
    return next(new ErrorHandler("You are not authorized to update this application.", 403));
  }

  application.status = status;
  await application.save();

  res.status(200).json({
    success: true,
    message: `Application status updated to ${status}`,
  });
});
