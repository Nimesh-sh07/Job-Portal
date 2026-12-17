import React, { useContext, useEffect, useState } from "react";
import {
  FaBolt,
  FaBriefcase,
  FaCode,
  FaFileAlt,
  FaMicrochip,
  FaArrowRight,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimes,
  FaFileUpload,
  FaUsers,
} from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Context } from "../../main";
import { API_BASE_URL } from "../../config/api";
import {
  extractResumeFilename,
  formatSalary,
  formatSkill,
  isDemoUser,
} from "../../utils/format";
import ScoreRing from "../Common/ScoreRing";
import "./HeroSection.css";

const FALLBACK_PREVIEW_JOB = {
  _id: null,
  title: "Full-Stack MERN Developer",
  city: "Mumbai",
  postedBy: { name: "TechNova Hiring Team" },
  salaryFrom: 600000,
  salaryTo: 950000,
  skillsRequired: [
    "react",
    "node.js",
    "express",
    "mongodb",
    "javascript",
    "git",
    "rest api",
    "graphql",
  ],
};

const HeroSection = () => {
  const { isAuthorized, user } = useContext(Context);
  const navigate = useNavigate();

  const [stats, setStats] = useState({ totalJobs: 0, skillsTracked: 55 });
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try {
      return sessionStorage.getItem("cc-welcome-dismissed") === "1";
    } catch {
      return false;
    }
  });

  const [analysisMode, setAnalysisMode] = useState("preview");
  const [extractedCount, setExtractedCount] = useState(0);
  const [resumeLabel, setResumeLabel] = useState("");
  const [topMatch, setTopMatch] = useState(null);
  const [secondMatch, setSecondMatch] = useState(null);
  const [employerSnap, setEmployerSnap] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/api/v1/user/stats`)
      .then(({ data }) => {
        setStats({
          totalJobs: data.totalJobs ?? 0,
          skillsTracked: data.skillsTracked ?? 55,
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    const loadPreviewJobs = async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/v1/job/getall`, {
          params: { limit: 2, sortBy: "jobPostedOn", sortOrder: "desc" },
        });
        if (!active) return;
        const list = data?.jobs || [];
        const first = list[0] || FALLBACK_PREVIEW_JOB;
        const second = list[1] || null;
        const skills =
          Array.isArray(first.skillsRequired) && first.skillsRequired.length > 0
            ? first.skillsRequired
            : FALLBACK_PREVIEW_JOB.skillsRequired;

        const splitIdx = Math.max(1, skills.length - 1);
        const matched = skills.slice(0, splitIdx);
        const missing = skills.slice(splitIdx);
        const score = Math.round((matched.length / skills.length) * 100);

        setAnalysisMode("preview");
        setResumeLabel("sample_resume.pdf");
        setExtractedCount(14);
        setTopMatch({ job: first, score, matchedSkills: matched, missingSkills: missing });
        setSecondMatch(
          second ? { job: second, score: Math.max(68, score - 8) } : null
        );
      } catch {
        if (!active) return;
        const skills = FALLBACK_PREVIEW_JOB.skillsRequired;
        setAnalysisMode("preview");
        setResumeLabel("sample_resume.pdf");
        setExtractedCount(14);
        setTopMatch({
          job: FALLBACK_PREVIEW_JOB,
          score: 88,
          matchedSkills: skills.slice(0, 7),
          missingSkills: skills.slice(7),
        });
        setSecondMatch(null);
      }
    };

    const loadSeekerMatch = async () => {
      try {
        const { data } = await axios.post(
          `${API_BASE_URL}/api/v1/resume/match-profile-resume`,
          {},
          { withCredentials: true }
        );
        if (!active) return;
        const matches = data?.matches || [];
        const skills = data?.extractedSkills || [];
        if (matches.length > 0) {
          setAnalysisMode("seeker");
          setResumeLabel(
            extractResumeFilename(user?.resume?.url || data?.resumeUrl) || "your_resume.pdf"
          );
          setExtractedCount(skills.length);
          setTopMatch(matches[0]);
          setSecondMatch(matches[1] || null);
        } else {
          await loadPreviewJobs();
        }
      } catch {
        await loadPreviewJobs();
      }
    };

    const loadEmployerSnapshot = async () => {
      try {
        const [jobsRes, appsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/v1/job/getmyjobs`, { withCredentials: true }),
          axios.get(`${API_BASE_URL}/api/v1/application/employer/getall`, { withCredentials: true }),
        ]);
        if (!active) return;
        const jobs = jobsRes.data?.jobs || [];
        const apps = appsRes.data?.applications || [];
        const activeJobs = jobs.filter((j) => !j.expired).length;
        const accepted = apps.filter((a) => a.status === "Accepted").length;
        const pending = apps.filter((a) => a.status === "Pending").length;
        setAnalysisMode("employer");
        setEmployerSnap({
          activeJobs,
          totalApplicants: apps.length,
          accepted,
          pending,
          topApp: apps[0] || null,
          secondApp: apps[1] || null,
        });
      } catch {
        await loadPreviewJobs();
      }
    };

    if (isAuthorized && user?.role === "Employer") {
      loadEmployerSnapshot();
    } else if (isAuthorized && user?.role === "Job Seeker" && user?.resume?.url) {
      loadSeekerMatch();
    } else {
      loadPreviewJobs();
    }

    return () => {
      active = false;
    };
  }, [isAuthorized, user?.role, user?.resume?.url]);

  const dismissBanner = () => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem("cc-welcome-dismissed", "1");
    } catch {
      // ignore storage errors
    }
  };

  const firstName = user?.name?.split(" ")[0] || "there";
  const demoActive = isDemoUser(user);
  const isEmployer = isAuthorized && user?.role === "Employer";

  const statItems = [
    {
      id: 1,
      value: stats.totalJobs > 0 ? stats.totalJobs.toLocaleString("en-IN") : "0",
      label: "Active Jobs",
      icon: <FaBriefcase />,
    },
    {
      id: 2,
      value: `${stats.skillsTracked}+`,
      label: "Skill Taxonomy",
      icon: <FaCode />,
    },
    {
      id: 3,
      value: "PDF & DOCX",
      label: "Resume Parsing",
      icon: <FaFileAlt />,
    },
    {
      id: 4,
      value: "FastAPI + Node",
      label: "Microservice Architecture",
      icon: <FaMicrochip />,
    },
  ];

  const primaryCtaTo = isEmployer ? "/applications/me" : "/resume-match";
  const primaryCtaText = isEmployer ? "Review Applicants" : "Match My Resume";
  const secondaryCtaTo = isEmployer ? "/job/me" : "/job/getall";
  const secondaryCtaText = isEmployer ? "Manage My Jobs" : "Browse Open Jobs";

  return (
    <section className="cc-hero">
      <div className="cc-hero-inner">
        {isAuthorized && user?.name && !bannerDismissed && (
          <div className="cc-welcome-banner reveal-up">
            <div>
              <strong>
                <span aria-hidden="true">&#128075;</span> Welcome back, {firstName}!
              </strong>
              <p>
                {demoActive
                  ? `You are logged in as a Demo ${user.role} · `
                  : `Signed in as ${user.role} · `}
                {isEmployer
                  ? `Manage your ${employerSnap?.activeJobs ?? 0} active listings and review candidate fit scores.`
                  : `Explore ${stats.totalJobs} active tech jobs or upload a resume to test skill matching.`}
              </p>
            </div>
            <button
              type="button"
              className="cc-welcome-close"
              onClick={dismissBanner}
              aria-label="Dismiss welcome banner"
            >
              <FaTimes />
            </button>
          </div>
        )}

        <div className="cc-hero-grid">
          <div className="cc-hero-left reveal-up">
            <span className="cc-hero-eyebrow">
              <FaBolt /> SKILL-BASED MATCHING ENGINE &middot; MERN + FASTAPI
            </span>

            <h1>
              Find roles that match your{" "}
              <span className="cc-gradient-text">actual technical skills</span>
            </h1>

            <p className="cc-hero-subtitle">
              Browse verified tech openings, upload your resume in PDF, DOCX, or image format,
              and see your exact skill match percentage and missing skill gaps instantly.
            </p>

            <div className="cc-hero-actions">
              <Link to={primaryCtaTo} className="cc-hero-btn-primary">
                {isEmployer ? <FaUsers /> : <FaFileUpload />} {primaryCtaText}
              </Link>
              <Link to={secondaryCtaTo} className="cc-hero-btn-secondary">
                {secondaryCtaText} <FaArrowRight />
              </Link>
            </div>

            <span className="cc-hero-caption">
              Supports .pdf, .docx, and images via Python FastAPI parser
            </span>

            <div className="cc-hero-stats">
              {statItems.map((item, idx) => (
                <div
                  className={`cc-stat-tile hover-lift reveal-up stagger-${idx + 1}`}
                  key={item.id}
                >
                  <div className="cc-stat-icon">{item.icon}</div>
                  <div className="cc-stat-value">{item.value}</div>
                  <div className="cc-stat-label">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="cc-hero-right reveal-up stagger-2">
            {analysisMode === "employer" && employerSnap ? (
              <div className="cc-analysis-stack">
                <div className="cc-analysis-card">
                  <div className="cc-analysis-head">
                    <h3>Employer Hiring Snapshot</h3>
                    <span className="cc-mode-tag live">Live</span>
                  </div>

                  <div className="cc-file-pill">
                    <FaBriefcase className="cc-file-icon" />
                    <div>
                      <strong>{user?.name || "Employer Workspace"}</strong>
                      <span>
                        {employerSnap.activeJobs} Active Roles &middot; {employerSnap.totalApplicants} Applicants
                      </span>
                    </div>
                  </div>

                  <div className="cc-score-center">
                    <ScoreRing
                      score={
                        employerSnap.topApp && typeof employerSnap.topApp.fitScore === "number"
                          ? employerSnap.topApp.fitScore
                          : 0
                      }
                      size={104}
                      strokeWidth={7}
                    />
                    <span className="cc-score-label">
                      {employerSnap.topApp ? "Latest Applicant Fit Score" : "Awaiting Applications"}
                    </span>
                  </div>

                  <div className="cc-emp-mini-stats">
                    <div>
                      <span className="cc-emp-num ok">{employerSnap.accepted}</span>
                      <span>Accepted</span>
                    </div>
                    <div>
                      <span className="cc-emp-num warn">{employerSnap.pending}</span>
                      <span>Pending</span>
                    </div>
                    <div>
                      <span className="cc-emp-num info">{employerSnap.activeJobs}</span>
                      <span>Open Roles</span>
                    </div>
                  </div>

                  {employerSnap.topApp ? (
                    <div className="cc-top-rec">
                      <strong>Latest: {employerSnap.topApp.name}</strong>
                      <span>
                        {employerSnap.topApp.jobId?.title || "Role"} &middot; Status:{" "}
                        {employerSnap.topApp.status}
                      </span>
                    </div>
                  ) : (
                    <div className="cc-top-rec">
                      <strong>No applicants yet</strong>
                      <span>Share your posted jobs to start receiving ranked resumes.</span>
                    </div>
                  )}

                  <Link to="/applications/me" className="cc-analysis-cta">
                    Open Applicants Workspace <FaArrowRight />
                  </Link>
                </div>

                {employerSnap.secondApp && (
                  <div
                    className="cc-peek-card"
                    onClick={() => navigate("/applications/me")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && navigate("/applications/me")}
                  >
                    <span>
                      {employerSnap.secondApp.name} &middot;{" "}
                      {employerSnap.secondApp.fitScore ?? 0}% Fit
                    </span>
                    <FaArrowRight />
                  </div>
                )}
              </div>
            ) : (
              topMatch && (
                <div className="cc-analysis-stack">
                  <div className="cc-analysis-card">
                    <div className="cc-analysis-head">
                      <h3>
                        {analysisMode === "seeker"
                          ? "Live Skill Match Analysis"
                          : "Skill Match Analysis"}
                      </h3>
                      <span className={`cc-mode-tag ${analysisMode === "seeker" ? "live" : ""}`}>
                        {analysisMode === "seeker" ? "Live" : "Preview"}
                      </span>
                    </div>

                    <div className="cc-file-pill">
                      <FaFileAlt className="cc-file-icon" />
                      <div>
                        <strong>{resumeLabel}</strong>
                        <span>{extractedCount} Skills Extracted</span>
                      </div>
                    </div>

                    <div className="cc-score-center">
                      <ScoreRing score={topMatch.score} size={102} strokeWidth={7} />
                      <span className="cc-score-label">Skill Match Score</span>
                    </div>

                    <div className="cc-top-rec">
                      <strong>Top Recommendation: {topMatch.job.title}</strong>
                      <span>
                        {topMatch.job.postedBy?.name || "Hiring Team"} &middot;{" "}
                        {topMatch.job.city || "India"}
                      </span>
                    </div>

                    {topMatch.matchedSkills?.length > 0 && (
                      <div className="cc-skill-block">
                        <span className="cc-skill-title">
                          Matched Skills ({topMatch.matchedSkills.length})
                        </span>
                        <div className="cc-pill-list">
                          {topMatch.matchedSkills.slice(0, 6).map((s) => (
                            <span key={s} className="cc-chip-match">
                              <FaCheckCircle /> {formatSkill(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {topMatch.missingSkills?.length > 0 && (
                      <div className="cc-skill-block">
                        <span className="cc-skill-title">
                          Missing Skills ({topMatch.missingSkills.length})
                        </span>
                        <div className="cc-pill-list">
                          {topMatch.missingSkills.slice(0, 3).map((s) => (
                            <span key={s} className="cc-chip-miss">
                              <FaExclamationTriangle /> {formatSkill(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="cc-analysis-salary">{formatSalary(topMatch.job)}</div>

                    <Link
                      to={
                        analysisMode === "seeker" && topMatch.job._id
                          ? `/job/${topMatch.job._id}`
                          : "/resume-match"
                      }
                      className="cc-analysis-cta"
                    >
                      {analysisMode === "seeker"
                        ? "View Match Breakdown & Apply"
                        : "Upload Resume to Match"}{" "}
                      <FaArrowRight />
                    </Link>
                  </div>

                  {secondMatch?.job && (
                    <div
                      className="cc-peek-card"
                      onClick={() =>
                        navigate(
                          secondMatch.job._id ? `/job/${secondMatch.job._id}` : "/job/getall"
                        )
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) =>
                        e.key === "Enter" &&
                        navigate(
                          secondMatch.job._id ? `/job/${secondMatch.job._id}` : "/job/getall"
                        )
                      }
                    >
                      <span>
                        {secondMatch.job.title} &middot; {secondMatch.score}% Match
                      </span>
                      <FaArrowRight />
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
