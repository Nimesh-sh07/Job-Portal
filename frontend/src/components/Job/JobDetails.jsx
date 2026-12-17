import React, { useContext, useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Context } from "../../main";
import toast from "react-hot-toast";
import {
  FaArrowLeft,
  FaBookmark,
  FaRegBookmark,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaCheckCircle,
  FaRupeeSign,
} from "react-icons/fa";
import { API_BASE_URL } from "../../config/api";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { formatSalary, formatSkill } from "../../utils/format";
import "./JobDetails.css";

const JobDetails = () => {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigateTo = useNavigate();

  const { isAuthorized, user } = useContext(Context);

  useEffect(() => {
    let active = true;
    setLoading(true);
    axios
      .get(`${API_BASE_URL}/api/v1/job/${id}`, { withCredentials: true })
      .then((res) => {
        if (active) setJob(res.data.job);
      })
      .catch(() => {
        if (active) navigateTo("/notfound");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigateTo]);

  useEffect(() => {
    if (!isAuthorized || user?.role !== "Job Seeker") return;
    let active = true;
    Promise.all([
      axios.get(`${API_BASE_URL}/api/v1/user/getuser`, { withCredentials: true }),
      axios.get(`${API_BASE_URL}/api/v1/application/jobseeker/getall`, { withCredentials: true }),
    ])
      .then(([userRes, appsRes]) => {
        if (!active) return;
        const saved = userRes.data?.user?.savedJobs || [];
        setIsSaved(saved.some((jId) => String(jId) === String(id)));
        const apps = appsRes.data?.applications || [];
        setAlreadyApplied(apps.some((app) => (app.jobId?._id || app.jobId) === id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthorized, user, id]);

  const handleToggleSave = async () => {
    try {
      if (isSaved) {
        const res = await axios.delete(`${API_BASE_URL}/api/v1/job/unsave/${id}`, {
          withCredentials: true,
        });
        toast.success(res.data.message);
        setIsSaved(false);
      } else {
        const res = await axios.post(
          `${API_BASE_URL}/api/v1/job/save/${id}`,
          {},
          { withCredentials: true }
        );
        toast.success(res.data.message);
        setIsSaved(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Action failed");
    }
  };

  if (loading || !job) {
    return (
      <section className="cc-page-shell">
        <div className="cc-detail-wrap">
          <div className="skeleton-card" style={{ height: "340px" }} />
        </div>
      </section>
    );
  }

  const seekerSkillSet = new Set(
    (user?.resume?.parsedSkills || []).map((s) => String(s).toLowerCase().trim())
  );
  const showSkillOverlap =
    isAuthorized && user?.role === "Job Seeker" && seekerSkillSet.size > 0;

  return (
    <section className="cc-page-shell">
      <div className="cc-detail-wrap reveal-up">
        <Link to="/job/getall" className="cc-back-link">
          <FaArrowLeft /> Back to All Jobs
        </Link>

        <article className="cc-detail-card">
          <div className="cc-detail-head">
            <span className="cc-count-badge">{job.category}</span>
            {job.expired && <span className="cc-closed-pill">Closed</span>}
          </div>

          <h1>{job.title}</h1>

          <div className="cc-detail-meta">
            <span>
              <FaMapMarkerAlt /> {job.location} ({job.city}, {job.country})
            </span>
            <span>
              <FaRupeeSign /> {formatSalary(job)}
            </span>
            {job.jobPostedOn && (
              <span>
                <FaCalendarAlt /> Posted {new Date(job.jobPostedOn).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            )}
          </div>

          <div className="cc-detail-section">
            <h3>Role Description</h3>
            <p>{job.description}</p>
          </div>

          {Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0 && (
            <div className="cc-detail-section">
              <h3>
                Required Technical Skills
                {showSkillOverlap && (
                  <small className="cc-overlap-hint"> (highlighted from your resume)</small>
                )}
              </h3>
              <div className="cc-detail-skills">
                {job.skillsRequired.map((s) => {
                  const hasSkill = showSkillOverlap && seekerSkillSet.has(s.toLowerCase().trim());
                  return (
                    <span
                      key={s}
                      className={`cc-detail-skill ${hasSkill ? "matched" : ""}`}
                    >
                      {hasSkill && <FaCheckCircle />} {formatSkill(s)}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {job.postedBy && (
            <div className="cc-detail-employer">
              <img
                src={resolveMediaUrl(job.postedBy.avatar?.url, "/visuals/avatar-employer.svg")}
                alt={job.postedBy.name}
              />
              <div>
                <span>Posted By</span>
                <strong>{job.postedBy.name}</strong>
              </div>
            </div>
          )}

          <div className="cc-detail-actions">
            {!isAuthorized ? (
              <Link to="/login" className="cc-detail-apply">
                Login as Job Seeker to Apply
              </Link>
            ) : user?.role === "Job Seeker" ? (
              <>
                {alreadyApplied ? (
                  <Link to="/applications/me" className="cc-detail-apply applied">
                    <FaCheckCircle /> Already Applied — View Status
                  </Link>
                ) : job.expired ? (
                  <span className="cc-detail-apply disabled">Position Closed</span>
                ) : (
                  <Link to={`/application/${job._id}`} className="cc-detail-apply">
                    Apply Now
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleToggleSave}
                  className={`cc-detail-save ${isSaved ? "saved" : ""}`}
                >
                  {isSaved ? <FaBookmark /> : <FaRegBookmark />}
                  {isSaved ? "Saved" : "Save Job"}
                </button>
              </>
            ) : null}
          </div>
        </article>
      </div>
    </section>
  );
};

export default JobDetails;
