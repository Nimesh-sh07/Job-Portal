import { API_BASE_URL } from "../../config/api";
import axios from "axios";
import React, { useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FaArrowLeft, FaCheckCircle, FaFileAlt } from "react-icons/fa";
import { Context } from "../../main";
import { extractResumeFilename } from "../../utils/format";
import "./Application.css";

const Application = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [resume, setResume] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const { isAuthorized, user } = useContext(Context);
  const navigateTo = useNavigate();
  const { id } = useParams();

  // Safe auth redirect inside useEffect (never during render)
  useEffect(() => {
    if (!isAuthorized) {
      navigateTo("/login", { replace: true });
    } else if (user?.role === "Employer") {
      navigateTo("/", { replace: true });
    }
  }, [isAuthorized, user?.role, navigateTo]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthorized || user?.role !== "Job Seeker") return;
    let active = true;
    Promise.all([
      axios.get(`${API_BASE_URL}/api/v1/job/${id}`).catch(() => null),
      axios
        .get(`${API_BASE_URL}/api/v1/application/jobseeker/getall`, { withCredentials: true })
        .catch(() => null),
    ]).then(([jobRes, appsRes]) => {
      if (!active) return;
      if (jobRes?.data?.job?.title) setJobTitle(jobRes.data.job.title);
      const apps = appsRes?.data?.applications || [];
      setAlreadyApplied(apps.some((app) => (app.jobId?._id || app.jobId) === id));
    });
    return () => {
      active = false;
    };
  }, [isAuthorized, user?.role, id]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setFileError("");

    if (!file) {
      setResume(null);
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/png",
      "image/jpeg",
      "image/webp",
    ];
    const ext = file.name.split(".").pop()?.toLowerCase();
    const allowedExts = ["pdf", "docx", "png", "jpg", "jpeg", "webp"];

    if (!allowedTypes.includes(file.type) && !allowedExts.includes(ext)) {
      setFileError("Please select a PDF, DOCX, PNG, JPEG, or WEBP file.");
      setResume(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFileError("File size must be under 5MB.");
      setResume(null);
      return;
    }

    setResume(file);
  };

  const handleApplication = async (e) => {
    e.preventDefault();

    if (!name || !email || !phone || !address || !coverLetter) {
      toast.error("Please fill in all fields.");
      return;
    }

    const usingExistingResume = Boolean(user?.resume?.url);
    if (!resume && !usingExistingResume) {
      setFileError("Please upload your resume before submitting.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("name", name);
    formData.append("email", email);
    formData.append("phone", phone);
    formData.append("address", address);
    formData.append("coverLetter", coverLetter);
    formData.append("jobId", id);
    if (resume) formData.append("resume", resume);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/v1/application/post`, formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(data.message);
      navigateTo("/applications/me");
    } catch (error) {
      toast.error(error.response?.data?.message || "Submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthorized || user?.role === "Employer") {
    return null;
  }

  if (alreadyApplied) {
    return (
      <section className="cc-page-shell">
        <div className="cc-apply-card reveal-up" style={{ textAlign: "center" }}>
          <FaCheckCircle style={{ fontSize: "2.4rem", color: "var(--success)", marginBottom: "0.75rem" }} />
          <h1>Already Applied</h1>
          <p style={{ color: "var(--muted)", margin: "0.6rem 0 1.5rem" }}>
            You have already submitted an application for {jobTitle || "this position"}.
          </p>
          <Link to="/applications/me" className="cc-apply-submit" style={{ display: "inline-block", textDecoration: "none", width: "auto", padding: "0.75rem 1.5rem" }}>
            View My Applications
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="cc-page-shell">
      <div className="cc-apply-wrap reveal-up">
        <Link to={`/job/${id}`} className="cc-back-link">
          <FaArrowLeft /> Back to Job Details
        </Link>

        <div className="cc-apply-card">
          <div className="cc-apply-head">
            <h1>Submit Application</h1>
            <p>{jobTitle ? `Applying for ${jobTitle}` : "Complete your application below"}</p>
          </div>

          <form onSubmit={handleApplication} className="cc-apply-form">
            <div className="cc-apply-row">
              <div className="cc-apply-field">
                <label htmlFor="app-name">Full Name</label>
                <input
                  id="app-name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  required
                />
              </div>
              <div className="cc-apply-field">
                <label htmlFor="app-email">Email Address</label>
                <input
                  id="app-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="cc-apply-row">
              <div className="cc-apply-field">
                <label htmlFor="app-phone">Phone Number</label>
                <input
                  id="app-phone"
                  type="tel"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="cc-apply-field">
                <label htmlFor="app-address">Current City / Address</label>
                <input
                  id="app-address"
                  type="text"
                  placeholder="Mumbai, Maharashtra"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="cc-apply-field">
              <label htmlFor="app-cover">Cover Letter</label>
              <textarea
                id="app-cover"
                placeholder="Highlight relevant projects, stack experience, and why you fit this role..."
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                required
              />
            </div>

            <div className="cc-apply-field">
              <label htmlFor="app-resume">Resume (PDF, DOCX, PNG, JPG, WEBP &middot; Max 5MB)</label>

              {user?.resume?.url && !resume && (
                <div className="cc-attached-pill">
                  <FaFileAlt />
                  <span>
                    Profile resume attached: <strong>{extractResumeFilename(user.resume.url)}</strong>
                  </span>
                </div>
              )}

              <input
                id="app-resume"
                type="file"
                accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
                onChange={handleFileChange}
                className="cc-apply-file"
              />
              {resume && <span className="cc-file-ok">Replacing with: {resume.name}</span>}
              {fileError && <span className="cc-file-err">{fileError}</span>}
            </div>

            <button type="submit" className="cc-apply-submit" disabled={loading}>
              {loading ? "Submitting Application..." : "Send Application"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default Application;
