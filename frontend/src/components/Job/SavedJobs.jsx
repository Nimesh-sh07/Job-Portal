import { API_BASE_URL } from "../../config/api";
import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { Context } from "../../main";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaBookmark, FaMapMarkerAlt, FaArrowRight, FaTrash } from "react-icons/fa";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { formatSalary, formatSkill } from "../../utils/format";
import "./SavedJobs.css";

const SavedJobs = () => {
  const { isAuthorized, user } = useContext(Context);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigateTo = useNavigate();

  useEffect(() => {
    if (!isAuthorized || (user && user.role !== "Job Seeker")) {
      navigateTo("/");
      return;
    }
    let active = true;
    setLoading(true);
    axios
      .get(`${API_BASE_URL}/api/v1/job/saved`, { withCredentials: true })
      .then((res) => {
        if (active) setSavedJobs(res.data.savedJobs || []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load saved jobs");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthorized, user, navigateTo]);

  const handleUnsave = async (jobId) => {
    try {
      const res = await axios.delete(`${API_BASE_URL}/api/v1/job/unsave/${jobId}`, {
        withCredentials: true,
      });
      toast.success(res.data.message);
      setSavedJobs((prev) => prev.filter((job) => job._id !== jobId));
    } catch {
      toast.error("Failed to remove job");
    }
  };

  return (
    <section className="cc-page-shell">
      <div className="cc-page-container">
        <div className="cc-page-head reveal-up">
          <div>
            <h1>Saved Jobs</h1>
            <p>Shortlisted roles bookmarked for quick review and application</p>
          </div>
          <span className="cc-count-badge">
            <FaBookmark /> {savedJobs.length} Saved
          </span>
        </div>

        {loading ? (
          <div className="cc-saved-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : savedJobs.length === 0 ? (
          <div className="cc-saved-empty">
            <h3>No saved roles yet</h3>
            <p>Bookmark interesting positions from All Jobs to compare them here.</p>
            <Link to="/job/getall" className="cc-saved-cta">
              Browse Open Jobs <FaArrowRight />
            </Link>
          </div>
        ) : (
          <div className="cc-saved-grid">
            {savedJobs.map((job) => (
              <article className="cc-saved-card hover-lift reveal-up" key={job._id}>
                <div className="cc-saved-top">
                  <span className="cc-job-cat">{job.category}</span>
                  <button
                    type="button"
                    className="cc-saved-rm"
                    onClick={() => handleUnsave(job._id)}
                    title="Remove from saved"
                    aria-label="Remove saved job"
                  >
                    <FaTrash />
                  </button>
                </div>

                <h3>
                  <Link to={`/job/${job._id}`}>{job.title}</Link>
                </h3>

                <div className="cc-saved-meta">
                  <img
                    src={resolveMediaUrl(job.postedBy?.avatar?.url, "/visuals/avatar-employer.svg")}
                    alt={job.postedBy?.name || "Employer"}
                  />
                  <span>
                    {job.postedBy?.name || "Hiring Team"} &middot; <FaMapMarkerAlt /> {job.city},{" "}
                    {job.country}
                  </span>
                </div>

                {Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0 && (
                  <div className="cc-saved-skills">
                    {job.skillsRequired.slice(0, 5).map((s) => (
                      <span key={s}>{formatSkill(s)}</span>
                    ))}
                  </div>
                )}

                <div className="cc-saved-foot">
                  <strong>{formatSalary(job)}</strong>
                  <Link to={`/job/${job._id}`} className="cc-saved-link">
                    View &amp; Apply <FaArrowRight />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default SavedJobs;
