import { API_BASE_URL } from "../../config/api";
import React, { useContext, useEffect, useState } from "react";
import { Context } from "../../main";
import axios from "axios";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { FaFileAlt, FaTrash, FaArrowRight, FaEnvelope, FaPhoneAlt } from "react-icons/fa";
import ResumeModal from "./ResumeModal";
import ScoreRing from "../Common/ScoreRing";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import "./MyApplications.css";

const MyApplications = () => {
  const { user, isAuthorized } = useContext(Context);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [resumeImageUrl, setResumeImageUrl] = useState("");
  const navigateTo = useNavigate();

  useEffect(() => {
    if (!isAuthorized) {
      navigateTo("/login");
      return;
    }

    let active = true;
    const fetchApplications = async () => {
      setLoading(true);
      try {
        const endpoint =
          user?.role === "Employer"
            ? "/api/v1/application/employer/getall"
            : "/api/v1/application/jobseeker/getall";

        const res = await axios.get(`${API_BASE_URL}${endpoint}`, {
          withCredentials: true,
        });
        if (active) setApplications(res.data.applications || []);
      } catch (error) {
        if (active) toast.error(error.response?.data?.message || "Error fetching applications");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchApplications();
    return () => {
      active = false;
    };
  }, [isAuthorized, user, navigateTo]);

  const deleteApplication = async (id) => {
    if (!window.confirm("Withdraw and delete this application?")) return;
    try {
      const res = await axios.delete(`${API_BASE_URL}/api/v1/application/delete/${id}`, {
        withCredentials: true,
      });
      toast.success(res.data.message);
      setApplications((prev) => prev.filter((application) => application._id !== id));
    } catch (error) {
      toast.error(error.response?.data?.message || "Error deleting application");
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      const res = await axios.put(
        `${API_BASE_URL}/api/v1/application/status/${id}`,
        { status: newStatus },
        { withCredentials: true }
      );
      toast.success(res.data.message);
      setApplications((prev) =>
        prev.map((app) => (app._id === id ? { ...app, status: newStatus } : app))
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  };

  const openModal = (imageUrl) => {
    setResumeImageUrl(imageUrl);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setResumeImageUrl("");
  };

  const isJobSeeker = user?.role === "Job Seeker";
  const acceptedCount = applications.filter((a) => a.status === "Accepted").length;
  const pendingCount = applications.filter((a) => a.status === "Pending").length;
  const rejectedCount = applications.filter((a) => a.status === "Rejected").length;

  return (
    <section className="cc-page-shell">
      <div className="cc-page-container">
        <div className="cc-page-head reveal-up">
          <div>
            <h1>{isJobSeeker ? "My Applications" : "Applications From Job Seekers"}</h1>
            <p>
              {isJobSeeker
                ? "Track your submitted roles, skill fit scores, and real-time hiring decisions"
                : "Review candidate resumes, cover letters, and update hiring decisions"}
            </p>
          </div>
          <span className="cc-count-badge">
            {isJobSeeker ? "Candidate Tracker" : "Employer Workspace"}
          </span>
        </div>

        <div className="cc-apps-kpis reveal-up stagger-1">
          <div className="cc-kpi-card">
            <span>{isJobSeeker ? "Total Applied" : "Total Applicants"}</span>
            <strong>{applications.length}</strong>
          </div>
          <div className="cc-kpi-card">
            <span>Shortlisted / Accepted</span>
            <strong className="ok">{acceptedCount}</strong>
          </div>
          <div className="cc-kpi-card">
            <span>Awaiting Review</span>
            <strong className="warn">{pendingCount}</strong>
          </div>
          <div className="cc-kpi-card">
            <span>Rejected</span>
            <strong className="bad">{rejectedCount}</strong>
          </div>
        </div>

        {loading ? (
          <div className="cc-apps-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : applications.length === 0 ? (
          <div className="cc-apps-empty">
            <h3>No applications found</h3>
            <p>
              {isJobSeeker
                ? "Explore open positions or rank roles with your resume to apply."
                : "Applications submitted to your active job postings will appear here."}
            </p>
            <Link to={isJobSeeker ? "/job/getall" : "/job/post"} className="cc-apps-cta">
              {isJobSeeker ? "Browse Open Jobs" : "Post a Job"} <FaArrowRight />
            </Link>
          </div>
        ) : (
          <div className="cc-apps-grid">
            {applications.map((element) => (
              <ApplicationCard
                key={element._id}
                element={element}
                isJobSeeker={isJobSeeker}
                openModal={openModal}
                deleteApplication={deleteApplication}
                updateStatus={updateStatus}
              />
            ))}
          </div>
        )}
      </div>

      {modalOpen && <ResumeModal imageUrl={resumeImageUrl} onClose={closeModal} />}
    </section>
  );
};

export default MyApplications;

const resolveResumeLink = (url) => {
  if (!url) return "";
  return url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
};

const ApplicationCard = ({ element, isJobSeeker, openModal, deleteApplication, updateStatus }) => {
  const fullUrl = resolveResumeLink(element?.resume?.url);
  const isDoc = /\.(pdf|docx)$/i.test(fullUrl);
  const statusClass = String(element.status || "Pending").toLowerCase();
  const avatarUrl = isJobSeeker
    ? resolveMediaUrl(element?.employerID?.user?.avatar?.url, "/visuals/avatar-employer.svg")
    : resolveMediaUrl(element?.applicantID?.user?.avatar?.url, "/visuals/avatar-seeker.svg");

  return (
    <article className="cc-app-card reveal-up">
      <div className="cc-app-top">
        <div className="cc-app-person">
          <img src={avatarUrl} alt={isJobSeeker ? "Company" : element.name} />
          <div>
            <h3>{isJobSeeker ? element?.jobId?.title || "Job Listing" : element.name}</h3>
            <span>
              {isJobSeeker
                ? element?.employerID?.user?.name || "Hiring Team"
                : `Applied for: ${element?.jobId?.title || "N/A"}`}
            </span>
          </div>
        </div>
        {typeof element.fitScore === "number" && (
          <ScoreRing score={element.fitScore} size={52} strokeWidth={4.5} />
        )}
      </div>

      <div className="cc-app-status-row">
        <span className={`cc-app-status ${statusClass}`}>{element.status}</span>
        {element?.jobId?.city && (
          <span className="cc-app-city">{element.jobId.city}</span>
        )}
      </div>

      <div className="cc-app-contact">
        <span>
          <FaEnvelope /> {element.email}
        </span>
        <span>
          <FaPhoneAlt /> {element.phone}
        </span>
      </div>

      <div className="cc-app-cover">&ldquo;{element.coverLetter}&rdquo;</div>

      <div className="cc-app-footer">
        {fullUrl ? (
          isDoc ? (
            <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cc-resume-link-btn"
            >
              <FaFileAlt /> Inspect Resume
            </a>
          ) : (
            <button
              type="button"
              className="cc-resume-link-btn"
              onClick={() => openModal(fullUrl)}
            >
              <FaFileAlt /> Preview Resume
            </button>
          )
        ) : (
          <span className="cc-no-resume">No file attached</span>
        )}

        {isJobSeeker ? (
          <button
            type="button"
            className="cc-app-del-btn"
            onClick={() => deleteApplication(element._id)}
          >
            <FaTrash /> Withdraw
          </button>
        ) : (
          <select
            className="cc-status-select"
            value={element.status}
            onChange={(e) => updateStatus(element._id, e.target.value)}
            aria-label={`Update status for ${element.name}`}
          >
            <option value="Pending">Status: Pending</option>
            <option value="Accepted">Status: Accepted</option>
            <option value="Rejected">Status: Rejected</option>
          </select>
        )}
      </div>
    </article>
  );
};
