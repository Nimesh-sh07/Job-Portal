import { API_BASE_URL } from "../../config/api";
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { FaCamera, FaCheckCircle } from "react-icons/fa";
import { Context } from "../../main";
import { Navigate } from "react-router-dom";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { extractResumeFilename } from "../../utils/format";
import "./EditProfile.css";

const EditProfile = () => {
  const { isAuthorized, user, setUser } = useContext(Context);

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [resumeFile, setResumeFile] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    }
  }, [user]);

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

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("name", name);
    formData.append("email", email);
    formData.append("phone", phone);
    if (avatarFile) formData.append("avatar", avatarFile);
    if (resumeFile) formData.append("resume", resumeFile);

    try {
      setLoading(true);
      const { data } = await axios.put(`${API_BASE_URL}/api/v1/user/update`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      });

      setUser(data.user);
      setAvatarFile(null);
      setAvatarPreview("");
      setResumeFile(null);
      toast.success(data.message || "Profile updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Update failed");
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthorized) return <Navigate to="/login" replace />;

  const defaultRoleAvatar =
    user?.role === "Employer" ? "/visuals/avatar-employer.svg" : "/visuals/avatar-seeker.svg";
  const currentAvatar = avatarPreview || resolveMediaUrl(user?.avatar?.url, defaultRoleAvatar);

  return (
    <section className="cc-page-shell cc-profile-shell">
      <div className="cc-profile-card reveal-up">
        <div className="cc-avatar-studio">
          <label className="cc-studio-circle" title="Click to choose a new profile photo">
            <img src={currentAvatar} alt={name || "Profile"} />
            <span className="cc-studio-overlay">
              <FaCamera /> Change
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarChange}
              hidden
            />
          </label>
          <h2>{name || "Your Profile"}</h2>
          <span className="cc-count-badge">{user?.role}</span>
          {avatarFile && (
            <p className="cc-preview-hint">
              New photo selected — click Save Profile &amp; Photo below to apply
            </p>
          )}
        </div>

        <form onSubmit={handleProfileUpdate} className="cc-profile-form">
          <div className="cc-pf-field">
            <label htmlFor="pf-name">Full Name</label>
            <input
              id="pf-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={3}
              maxLength={40}
              required
            />
          </div>

          <div className="cc-pf-field">
            <label htmlFor="pf-email">Email Address</label>
            <input
              id="pf-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="cc-pf-field">
            <label htmlFor="pf-phone">Phone Number</label>
            <input
              id="pf-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          {user?.role === "Job Seeker" && (
            <div className="cc-pf-field">
              <label htmlFor="pf-resume">Resume (PDF, DOCX, JPG, PNG, WebP &middot; Max 5MB)</label>
              <input
                id="pf-resume"
                type="file"
                accept=".pdf,.docx,image/png,image/jpeg,image/webp"
                onChange={handleResumeChange}
                className="cc-pf-file"
              />
              <p className="cc-resume-hint">
                {resumeFile ? (
                  <>Selected: {resumeFile.name}</>
                ) : user?.resume?.url ? (
                  <>
                    <FaCheckCircle /> Active resume: {extractResumeFilename(user.resume.url)}
                  </>
                ) : (
                  "No resume uploaded yet"
                )}
              </p>
            </div>
          )}

          <button type="submit" className="cc-pf-submit" disabled={loading}>
            {loading ? "Saving Changes..." : "Save Profile & Photo"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default EditProfile;
