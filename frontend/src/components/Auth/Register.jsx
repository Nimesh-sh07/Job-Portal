import { API_BASE_URL } from "../../config/api";
import React, { useContext, useEffect, useState } from "react";
import { FaRegUser, FaCamera, FaPencilAlt, FaCheckCircle } from "react-icons/fa";
import { MdOutlineMailOutline } from "react-icons/md";
import { RiLock2Fill } from "react-icons/ri";
import { FaPhoneFlip } from "react-icons/fa6";
import { Link, Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { Context } from "../../main";
import BrandLogo from "../Common/BrandLogo";
import "./AuthForm.css";

const Register = () => {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Job Seeker");
  const [resumeFile, setResumeFile] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("/visuals/default-avatar.svg");
  const [submitting, setSubmitting] = useState(false);

  const { isAuthorized, setIsAuthorized, setUser } = useContext(Context);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile photo must be under 5MB.");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleResumeChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Resume file must be under 5MB.");
      e.target.value = "";
      return;
    }
    setResumeFile(file);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!role) {
      toast.error("Please select your role.");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("name", name);
      formData.append("email", email);
      formData.append("phone", phone);
      formData.append("password", password);
      formData.append("role", role);
      if (avatarFile) formData.append("avatar", avatarFile);
      if (role === "Job Seeker" && resumeFile) formData.append("resume", resumeFile);

      const { data } = await axios.post(`${API_BASE_URL}/api/v1/user/register`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      });

      toast.success(data.message);
      setUser(data.user);
      setIsAuthorized(true);
      navigate(data.user.role === "Employer" ? "/job/me" : "/resume-match");
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthorized) {
    return <Navigate to="/" replace />;
  }

  return (
    <section className="cc-auth-page">
      <div className="cc-auth-grid">
        <div className="cc-auth-card reveal-up">
          <div className="cc-auth-head">
            <div className="cc-auth-logo">
              <BrandLogo size={38} />
            </div>
            <h2>Create your account</h2>
            <p>Upload your profile photo and resume to start matching right away</p>
          </div>

          <form onSubmit={handleRegister} className="cc-auth-form">
            <div className="cc-avatar-picker-row">
              <label className="cc-avatar-picker" title="Upload profile photo">
                <img src={avatarPreview} alt="Profile preview" />
                <span>
                  <FaCamera /> Photo
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  hidden
                />
              </label>
            </div>

            <div className="cc-field">
              <label htmlFor="reg-role">Register As</label>
              <div className="cc-input-wrap">
                <FaRegUser />
                <select id="reg-role" value={role} onChange={(e) => setRole(e.target.value)} required>
                  <option value="Job Seeker">Job Seeker</option>
                  <option value="Employer">Employer</option>
                </select>
              </div>
            </div>

            <div className="cc-form-row">
              <div className="cc-field">
                <label htmlFor="reg-name">Full Name</label>
                <div className="cc-input-wrap">
                  <FaPencilAlt />
                  <input
                    id="reg-name"
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={3}
                    maxLength={40}
                    required
                  />
                </div>
              </div>

              <div className="cc-field">
                <label htmlFor="reg-phone">Phone Number</label>
                <div className="cc-input-wrap">
                  <FaPhoneFlip />
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="cc-field">
              <label htmlFor="reg-email">Email Address</label>
              <div className="cc-input-wrap">
                <MdOutlineMailOutline />
                <input
                  id="reg-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="cc-field">
              <label htmlFor="reg-password">Password</label>
              <div className="cc-input-wrap">
                <RiLock2Fill />
                <input
                  id="reg-password"
                  type="password"
                  placeholder="Min 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  maxLength={32}
                  required
                />
              </div>
            </div>

            {role === "Job Seeker" && (
              <div className="cc-field">
                <label htmlFor="reg-resume">Resume (Optional — PDF, DOCX, PNG, JPG, WEBP)</label>
                <input
                  id="reg-resume"
                  type="file"
                  accept=".pdf,.docx,image/png,image/jpeg,image/webp"
                  onChange={handleResumeChange}
                  className="cc-file-input"
                />
                {resumeFile && (
                  <span className="cc-file-selected">Selected: {resumeFile.name}</span>
                )}
              </div>
            )}

            <button type="submit" className="cc-auth-submit" disabled={submitting}>
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="cc-auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>

        <aside className="cc-auth-aside reveal-up stagger-2">
          <div className="cc-aside-panel">
            <span className="cc-count-badge">Fast Onboarding</span>
            <h3>One workspace for candidates and hiring teams</h3>
            <p>
              Job Seekers get ranked skill matches and 1-click profile-resume applications.
              Employers auto-extract required skills from job descriptions and manage applicant statuses.
            </p>
            <ul className="cc-aside-list">
              <li>
                <FaCheckCircle /> Instant resume parsing &amp; fit scoring
              </li>
              <li>
                <FaCheckCircle /> Auto-extraction when posting job descriptions
              </li>
              <li>
                <FaCheckCircle /> Save and revisit bookmarked roles anytime
              </li>
              <li>
                <FaCheckCircle /> Duplicate application protection built in
              </li>
            </ul>
            <img
              src="/visuals/hero-showcase.svg"
              alt="CareerConnect platform preview"
              className="cc-aside-img float-visual"
            />
          </div>
        </aside>
      </div>
    </section>
  );
};

export default Register;
