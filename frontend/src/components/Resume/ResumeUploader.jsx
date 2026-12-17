import React, { useState, useEffect, useContext, useCallback } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaFileUpload,
  FaCheckCircle,
  FaExclamationTriangle,
  FaArrowRight,
  FaFileAlt,
} from "react-icons/fa";
import { Context } from "../../main";
import { API_BASE_URL } from "../../config/api";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { extractResumeFilename, formatSalary, formatSkill } from "../../utils/format";
import ScoreRing from "../Common/ScoreRing";
import "./ResumeUploader.css";

const ResumeUploader = () => {
  const [matchedJobs, setMatchedJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState("");

  const { isAuthorized, setIsAuthorized, user, setUser } = useContext(Context);
  const navigate = useNavigate();

  const fetchMatches = useCallback(async () => {
    if (!isAuthorized || user?.role !== "Job Seeker") return;
    if (!user?.resume?.url) {
      setMatchedJobs([]);
      setFilteredJobs([]);
      setExtractedSkills([]);
      return;
    }
    setLoading(true);
    setErrorMsg("");
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/resume/match-profile-resume`,
        {},
        { withCredentials: true }
      );
      const matches = response.data?.matches || [];
      const skills = response.data?.extractedSkills || [];
      setExtractedSkills(skills);
      setMatchedJobs(matches);
      setFilteredJobs(matches);
    } catch (error) {
      const msg = error.response?.data?.message || "Could not match resume right now.";
      setErrorMsg(msg);
      setMatchedJobs([]);
      setFilteredJobs([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthorized, user?.role, user?.resume?.url]);

  useEffect(() => {
    if (isAuthorized && user?.role === "Job Seeker") {
      fetchMatches();
    }
  }, [isAuthorized, user?.role, user?.resume?.url, fetchMatches]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Resume file must be under 5MB.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);

    try {
      setUploading(true);
      const { data } = await axios.post(`${API_BASE_URL}/api/v1/user/upload-resume`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      });
      toast.success("Resume uploaded! Running skill match...");
      setUser((prev) => ({ ...prev, resume: data.resume }));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload resume");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDemoSeeker = async () => {
    try {
      setDemoLoading(true);
      const { data } = await axios.post(
        `${API_BASE_URL}/api/v1/user/demo-login`,
        { role: "Job Seeker" },
        { withCredentials: true }
      );
      toast.success(data.message);
      setUser(data.user);
      setIsAuthorized(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Demo login failed");
    } finally {
      setDemoLoading(false);
    }
  };

  const categories = Array.from(
    new Set(matchedJobs.map(({ job }) => job?.category).filter(Boolean))
  );

  useEffect(() => {
    let filtered = matchedJobs;
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        ({ job }) =>
          job?.title?.toLowerCase().includes(lower) ||
          job?.city?.toLowerCase().includes(lower)
      );
    }
    if (minScore > 0) {
      filtered = filtered.filter(({ score }) => score >= minScore);
    }
    if (categoryFilter) {
      filtered = filtered.filter(({ job }) => job?.category === categoryFilter);
    }
    setFilteredJobs(filtered);
  }, [searchTerm, minScore, categoryFilter, matchedJobs]);

  if (!isAuthorized || user?.role !== "Job Seeker") {
    return (
      <section className="cc-page-shell">
        <div className="cc-rm-empty reveal-up">
          <img
            src="/visuals/resume-scanner.svg"
            alt="Resume skill scanner"
            className="cc-rm-empty-svg"
          />
          <span className="cc-count-badge">Resume Skill Matcher</span>
          <h2>Rank Jobs by Your Actual Technical Skills</h2>
          <p>
            Upload a PDF, DOCX, or image resume to automatically extract skills and compare them
            against open job requirements with transparent gap breakdowns.
          </p>
          <div className="cc-rm-empty-actions">
            <button
              type="button"
              className="cc-rm-btn-grad"
              onClick={handleDemoSeeker}
              disabled={demoLoading}
            >
              {demoLoading ? "Launching Demo..." : "Try 1-Click Demo Job Seeker"}
            </button>
            <Link to="/login" className="cc-rm-btn-outline">
              Login to Your Account
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const avatarSrc = resolveMediaUrl(user?.avatar?.url, "/visuals/avatar-seeker.svg");
  const activeFilename = extractResumeFilename(user?.resume?.url);

  return (
    <section className="cc-page-shell">
      <div className="cc-page-container cc-rm-wrap">
        <div className="cc-rm-header reveal-up">
          <div className="cc-rm-header-left">
            <img src={avatarSrc} alt={user?.name} className="cc-rm-avatar" />
            <div>
              <h1>{user?.name}&apos;s Skill Match</h1>
              <p>
                {user?.resume?.url
                  ? "Profile resume parsed and ranked against all active job openings."
                  : "Upload your resume (PDF, DOCX, PNG, JPG, WEBP) to discover best-fit roles."}
              </p>
              <div className="cc-rm-header-actions">
                <label className="cc-rm-upload-btn">
                  <FaFileUpload />
                  {uploading
                    ? "Uploading & Analyzing..."
                    : user?.resume?.url
                    ? "Upload New Resume"
                    : "Upload Resume"}
                  <input
                    type="file"
                    accept=".pdf,.docx,image/png,image/jpeg,image/webp"
                    onChange={handleResumeUpload}
                    disabled={uploading}
                    hidden
                  />
                </label>
                {activeFilename && (
                  <span className="cc-rm-file-chip">
                    <FaFileAlt /> {activeFilename}
                  </span>
                )}
              </div>
            </div>
          </div>

          <img
            src="/visuals/resume-scanner.svg"
            alt="Animated resume scanner"
            className="cc-rm-scanner"
          />
        </div>

        {extractedSkills.length > 0 && (
          <div className="cc-rm-skills-card reveal-up stagger-1">
            <h3>Extracted Skills from Your Resume ({extractedSkills.length})</h3>
            <div className="cc-rm-pill-row">
              {extractedSkills.map((skill) => (
                <span key={skill} className="cc-rm-ext-pill">
                  {formatSkill(skill)}
                </span>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="cc-rm-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : errorMsg ? (
          <div className="cc-rm-error">{errorMsg}</div>
        ) : matchedJobs.length === 0 ? (
          <div className="cc-rm-status">
            {user?.resume?.url
              ? "No skill matches found for this file. Upload a resume with technical keywords or browse "
              : "No resume uploaded yet. Upload your PDF or DOCX above, or browse "}
            <Link to="/job/getall">All Jobs</Link>.
          </div>
        ) : (
          <>
            <div className="cc-rm-filters reveal-up stagger-2">
              <input
                type="text"
                placeholder="Search matched job titles or cities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))}>
                <option value={0}>Min Match Score: All</option>
                <option value={50}>50%+ Match</option>
                <option value={70}>70%+ Match</option>
                <option value={80}>80%+ Match</option>
                <option value={90}>90%+ Match</option>
              </select>

              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="cc-rm-status">No roles match your current score or category filters.</div>
            ) : (
              <div className="cc-rm-grid">
                {filteredJobs.map(({ job, score, matchedSkills = [], missingSkills = [] }, idx) => (
                  <article
                    key={job._id}
                    className={`cc-rm-card hover-lift reveal-up stagger-${(idx % 6) + 1}`}
                    onClick={() => navigate(`/job/${job._id}`)}
                  >
                    <div className="cc-rm-card-top">
                      <div>
                        <h4>{job.title}</h4>
                        <span className="cc-rm-meta">
                          {job.category} &middot; {job.city}
                        </span>
                      </div>
                      <ScoreRing score={score} size={58} strokeWidth={5} />
                    </div>

                    <p className="cc-rm-desc">{job.description}</p>

                    {matchedSkills.length > 0 && (
                      <div className="cc-rm-skill-grp">
                        <span className="cc-rm-grp-label">Matched Skills ({matchedSkills.length})</span>
                        <div className="cc-rm-pill-row">
                          {matchedSkills.map((s) => (
                            <span key={s} className="cc-rm-pill-ok">
                              <FaCheckCircle /> {formatSkill(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {missingSkills.length > 0 && (
                      <div className="cc-rm-skill-grp">
                        <span className="cc-rm-grp-label">Missing Skills ({missingSkills.length})</span>
                        <div className="cc-rm-pill-row">
                          {missingSkills.map((s) => (
                            <span key={s} className="cc-rm-pill-miss">
                              <FaExclamationTriangle /> {formatSkill(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="cc-rm-card-foot">
                      <span className="cc-rm-salary">{formatSalary(job)}</span>
                      <span className="cc-rm-cta">
                        View &amp; Apply <FaArrowRight />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default ResumeUploader;
