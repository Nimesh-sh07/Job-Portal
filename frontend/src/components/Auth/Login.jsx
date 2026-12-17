import React, { useContext, useState } from "react";
import { MdOutlineMailOutline } from "react-icons/md";
import { RiLock2Fill } from "react-icons/ri";
import { FaBolt, FaCheckCircle, FaFileAlt, FaUserTie } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { Context } from "../../main";
import { API_BASE_URL } from "../../config/api";
import BrandLogo from "../Common/BrandLogo";
import "./AuthForm.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState("");

  const { setIsAuthorized, setUser } = useContext(Context);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const { data } = await axios.post(
        `${API_BASE_URL}/api/v1/user/login`,
        { email, password },
        {
          headers: { "Content-Type": "application/json" },
          withCredentials: true,
        }
      );
      toast.success(data.message);
      setUser(data.user);
      setIsAuthorized(true);
      navigate(data.user.role === "Employer" ? "/job/me" : "/resume-match");
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoRole) => {
    try {
      setDemoLoading(demoRole);
      const { data } = await axios.post(
        `${API_BASE_URL}/api/v1/user/demo-login`,
        { role: demoRole },
        {
          headers: { "Content-Type": "application/json" },
          withCredentials: true,
        }
      );
      toast.success(data.message);
      setUser(data.user);
      setIsAuthorized(true);
      navigate(demoRole === "Employer" ? "/job/me" : "/resume-match");
    } catch (error) {
      toast.error(error.response?.data?.message || "Demo login failed");
    } finally {
      setDemoLoading("");
    }
  };

  return (
    <section className="cc-auth-page">
      <div className="cc-auth-grid">
        <div className="cc-auth-card reveal-up">
          <div className="cc-auth-head">
            <div className="cc-auth-logo">
              <BrandLogo size={38} />
            </div>
            <h2>Welcome back</h2>
            <p>Sign in to CareerConnect or launch a 1-click recruiter demo</p>
          </div>

          <div className="cc-demo-panel">
            <div className="cc-demo-label">
              <FaBolt /> Instant Recruiter Preview (1-Click Demo)
            </div>
            <div className="cc-demo-actions">
              <button
                type="button"
                className="cc-demo-btn primary"
                disabled={Boolean(demoLoading) || submitting}
                onClick={() => handleDemoLogin("Job Seeker")}
              >
                <FaFileAlt />
                {demoLoading === "Job Seeker" ? "Launching..." : "Demo Job Seeker"}
              </button>
              <button
                type="button"
                className="cc-demo-btn secondary"
                disabled={Boolean(demoLoading) || submitting}
                onClick={() => handleDemoLogin("Employer")}
              >
                <FaUserTie />
                {demoLoading === "Employer" ? "Launching..." : "Demo Employer"}
              </button>
            </div>
          </div>

          <div className="cc-auth-divider">
            <span>or sign in with email</span>
          </div>

          <form onSubmit={handleLogin} className="cc-auth-form">
            <div className="cc-field">
              <label htmlFor="login-email">Email Address</label>
              <div className="cc-input-wrap">
                <MdOutlineMailOutline />
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="cc-field">
              <label htmlFor="login-password">Password</label>
              <div className="cc-input-wrap">
                <RiLock2Fill />
                <input
                  id="login-password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="cc-auth-submit" disabled={submitting || Boolean(demoLoading)}>
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="cc-auth-switch">
            Don&apos;t have an account? <Link to="/register">Create one free</Link>
          </p>
        </div>

        <aside className="cc-auth-aside reveal-up stagger-2">
          <div className="cc-aside-panel">
            <span className="cc-count-badge">MERN + FastAPI Platform</span>
            <h3>Skill-matched hiring built for clarity</h3>
            <p>
              Skip manual keyword guesswork. Evaluate open roles against extracted resume skills
              and review candidate fit scores transparently.
            </p>
            <ul className="cc-aside-list">
              <li>
                <FaCheckCircle /> Automated PDF, DOCX &amp; OCR skill extraction
              </li>
              <li>
                <FaCheckCircle /> Unified 55+ technical skill taxonomy
              </li>
              <li>
                <FaCheckCircle /> Matched vs. missing skill gap breakdown
              </li>
              <li>
                <FaCheckCircle /> Role-scoped Job Seeker &amp; Employer workspaces
              </li>
            </ul>
            <img
              src="/visuals/hero-showcase.svg"
              alt="CareerConnect dashboard preview"
              className="cc-aside-img float-visual"
            />
          </div>
        </aside>
      </div>
    </section>
  );
};

export default Login;
