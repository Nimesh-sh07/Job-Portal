import fs from "fs";
import path from "path";
import { Job } from "../models/jobSchema.js";
import { User } from "../models/userSchema.js";
import { extractSkillsFromResumeFile } from "../utils/resumeHelper.js";
import {
  computeMatchDetails,
  extractSkillsFromText,
  normalizeSkillList,
} from "../utils/skillMatcher.js";

export const matchResumeFromProfile = async (req, res) => {
  try {
    const user = req.user;
    if (user?.role !== "Job Seeker") {
      return res
        .status(403)
        .json({ message: "Resume matching is available for Job Seekers only." });
    }

    const resume = user?.resume;
    if (!resume || !resume.url) {
      return res
        .status(400)
        .json({ message: "No resume found in profile. Please upload a resume first." });
    }

    let extractedSkills = [];

    if (!resume.url.startsWith("http")) {
      const filename = path.basename(resume.url);
      const localResumePath = path.resolve(process.cwd(), "uploads", "resumes", filename);
      if (fs.existsSync(localResumePath)) {
        extractedSkills = await extractSkillsFromResumeFile(localResumePath, filename);
        if (extractedSkills.length > 0) {
          await User.findByIdAndUpdate(user._id, {
            "resume.parsedSkills": extractedSkills,
          });
        }
      }
    }

    if (
      extractedSkills.length === 0 &&
      Array.isArray(resume.parsedSkills) &&
      resume.parsedSkills.length > 0
    ) {
      extractedSkills = normalizeSkillList(resume.parsedSkills);
    }

    const jobs = await Job.find({ expired: false }).populate("postedBy", "name avatar");

    if (extractedSkills.length === 0) {
      return res.status(200).json({
        resumeUrl: resume.url,
        totalActiveJobs: jobs.length,
        extractedSkills: [],
        matches: [],
      });
    }

    const matches = jobs.map((job) => {
      const jobSkills =
        Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0
          ? job.skillsRequired
          : extractSkillsFromText(`${job.title} ${job.category} ${job.description}`);

      const { score, matchedSkills, missingSkills } = computeMatchDetails(
        extractedSkills,
        jobSkills
      );
      return {
        job,
        score,
        matchedSkills,
        missingSkills,
      };
    });

    const filteredMatches = matches
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score);

    res.status(200).json({
      resumeUrl: resume.url,
      totalActiveJobs: jobs.length,
      extractedSkills,
      matches: filteredMatches,
    });
  } catch (error) {
    console.error("matchResumeFromProfile error:", error);
    res.status(500).json({
      message: error.response?.data?.message || error.message || "Something went wrong",
    });
  }
};
