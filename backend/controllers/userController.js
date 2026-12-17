import { catchAsyncErrors } from "../middlewares/catchAsyncError.js";
import { User } from "../models/userSchema.js";
import ErrorHandler from "../middlewares/error.js";
import { sendToken, getCookieOptions } from "../utils/jwtToken.js";
import { Job } from "../models/jobSchema.js";
import { ensureDemoSetup } from "../utils/seedData.js";
import { SKILL_TAXONOMY } from "../utils/skillMatcher.js";
import {
  isValidResumeFile,
  isWithinFileSizeLimit,
  processAndStoreResume,
  processAndStoreAvatar,
} from "../utils/resumeHelper.js";

// REGISTER
export const register = catchAsyncErrors(async (req, res, next) => {
  const { name, email, phone, password, role } = req.body;
  if (!name || !email || !phone || !password || !role) {
    return next(new ErrorHandler("Please fill full form!", 400));
  }

  const cleanPhone = String(phone).replace(/[^0-9]/g, "");
  if (cleanPhone.length < 7) {
    return next(new ErrorHandler("Please provide a valid phone number!", 400));
  }

  const normalizedEmail = email.toLowerCase().trim();
  const isEmail = await User.findOne({ email: normalizedEmail });
  if (isEmail) {
    return next(new ErrorHandler("Email already registered!", 400));
  }

  let resumeData = { public_id: null, url: null, parsedSkills: [] };
  if (role === "Job Seeker" && req.files?.resume) {
    const file = req.files.resume;
    if (!isValidResumeFile(file)) {
      return next(
        new ErrorHandler("Invalid resume format. Please upload PDF, DOCX, PNG, JPG, or WEBP.", 400)
      );
    }
    if (!isWithinFileSizeLimit(file)) {
      return next(new ErrorHandler("Resume file size cannot exceed 5MB.", 400));
    }
    resumeData = await processAndStoreResume(file);
  }

  let avatarData = { public_id: null, url: null };
  if (req.files?.avatar) {
    try {
      avatarData = await processAndStoreAvatar(req.files.avatar);
    } catch (err) {
      return next(new ErrorHandler(err.message, 400));
    }
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: Number(cleanPhone),
    password,
    role,
    resume: resumeData,
    avatar: avatarData,
  });

  sendToken(user, 201, res, "User Registered Successfully!");
});

// LOGIN
export const login = catchAsyncErrors(async (req, res, next) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return next(new ErrorHandler("Please provide email and password!", 400));
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    return next(new ErrorHandler("Invalid email or password!", 401));
  }

  if (role && user.role !== role) {
    return next(new ErrorHandler(`This account is registered as ${user.role}.`, 401));
  }

  sendToken(user, 200, res, "User Logged In Successfully!");
});

// LOGOUT
export const logout = catchAsyncErrors(async (req, res, next) => {
  const baseOptions = getCookieOptions();
  res
    .status(200)
    .cookie("token", "", {
      ...baseOptions,
      expires: new Date(0),
    })
    .json({ success: true, message: "Logged Out Successfully!" });
});

// GET LOGGED-IN USER
export const getUser = catchAsyncErrors((req, res, next) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

// UPLOAD RESUME
export const uploadResume = catchAsyncErrors(async (req, res, next) => {
  const { role, _id } = req.user;
  if (role !== "Job Seeker") {
    return next(new ErrorHandler("Only job seekers can upload resumes", 403));
  }

  if (!req.files?.resume) {
    return next(new ErrorHandler("Resume file is required", 400));
  }

  const file = req.files.resume;
  if (!isValidResumeFile(file)) {
    return next(
      new ErrorHandler("Invalid file format. Please upload PDF, DOCX, PNG, JPG, or WEBP.", 400)
    );
  }
  if (!isWithinFileSizeLimit(file)) {
    return next(new ErrorHandler("Resume file size cannot exceed 5MB.", 400));
  }

  const user = await User.findById(_id);
  user.resume = await processAndStoreResume(file, user.resume?.public_id);
  await user.save();

  res.status(200).json({
    success: true,
    message: "Resume uploaded and analyzed successfully",
    resume: user.resume,
  });
});

// UPDATE PROFILE
export const updateProfile = catchAsyncErrors(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  if (!user) return next(new ErrorHandler("User not found", 404));

  const { name, email, phone } = req.body;
  if (name && name.trim()) user.name = name.trim();
  if (email && email.trim()) user.email = email.toLowerCase().trim();
  if (phone !== undefined && String(phone).trim() !== "") {
    const cleanPhone = String(phone).replace(/[^0-9]/g, "");
    if (cleanPhone.length < 7) {
      return next(new ErrorHandler("Please provide a valid phone number!", 400));
    }
    user.phone = Number(cleanPhone);
  }

  if (user.role === "Job Seeker" && req.files?.resume) {
    const resumeFile = req.files.resume;
    if (!isValidResumeFile(resumeFile)) {
      return next(
        new ErrorHandler("Invalid resume format. Please upload PDF, DOCX, PNG, JPG, or WEBP.", 400)
      );
    }
    if (!isWithinFileSizeLimit(resumeFile)) {
      return next(new ErrorHandler("Resume file size cannot exceed 5MB.", 400));
    }
    user.resume = await processAndStoreResume(resumeFile, user.resume?.public_id);
  }

  if (req.files?.avatar) {
    try {
      user.avatar = await processAndStoreAvatar(req.files.avatar, user.avatar?.public_id);
    } catch (err) {
      return next(new ErrorHandler(err.message, 400));
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user,
  });
});

// GET PLATFORM STATS
export const getPlatformStats = catchAsyncErrors(async (req, res, next) => {
  const [totalJobs, totalJobSeekers, totalEmployers] = await Promise.all([
    Job.countDocuments({ expired: false }),
    User.countDocuments({ role: "Job Seeker" }),
    User.countDocuments({ role: "Employer" }),
  ]);

  res.status(200).json({
    success: true,
    totalJobs,
    totalJobSeekers,
    totalEmployers,
    skillsTracked: SKILL_TAXONOMY.length,
  });
});

// ONE-CLICK DEMO LOGIN
export const demoLogin = catchAsyncErrors(async (req, res, next) => {
  const { role } = req.body;
  if (role !== "Job Seeker" && role !== "Employer") {
    return next(new ErrorHandler("Please specify a valid demo role (Job Seeker or Employer).", 400));
  }

  const { employer, seeker } = await ensureDemoSetup();
  const demoUser = role === "Employer" ? employer : seeker;

  sendToken(demoUser, 200, res, `Logged in as Demo ${role}!`);
});
