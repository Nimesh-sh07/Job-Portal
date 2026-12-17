import "./Navbar.css";
import React, { useContext, useState, useRef, useEffect } from "react";
import { Context } from "../../main";
import { Link, NavLink, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { GiHamburgerMenu } from "react-icons/gi";
import { AiOutlineClose } from "react-icons/ai";
import { FaSun, FaMoon, FaSignOutAlt, FaUserCog } from "react-icons/fa";
import { API_BASE_URL } from "../../config/api";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { isDemoUser } from "../../utils/format";
import BrandLogo from "../Common/BrandLogo";

const Navbar = () => {
  const [showMenu, setShowMenu] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const { isAuthorized, setIsAuthorized, user, setUser, theme, toggleTheme } = useContext(Context);
  const navigateTo = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.avatar?.url]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/user/logout`, {
        withCredentials: true,
      });
      toast.success(response.data.message);
      setIsAuthorized(false);
      setUser(null);
      setShowDropdown(false);
      navigateTo("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Logout failed");
    }
  };

  const defaultRoleAvatar =
    user?.role === "Employer" ? "/visuals/avatar-employer.svg" : "/visuals/avatar-seeker.svg";
  const avatarSrc = resolveMediaUrl(user?.avatar?.url, defaultRoleAvatar);
  const demoActive = isAuthorized && isDemoUser(user);

  return (
    <nav className="cc-navbar">
      <div className="cc-navbar-inner">
        <Link to="/" className="cc-logo" onClick={() => setShowMenu(false)}>
          <BrandLogo size={34} />
          <div className="cc-brand-text">
            <strong>CareerConnect</strong>
            <span>Skill-Matched Hiring</span>
          </div>
        </Link>

        <ul className={showMenu ? "cc-nav-menu open" : "cc-nav-menu"}>
          <li>
            <NavLink to="/" end onClick={() => setShowMenu(false)}>
              Home
            </NavLink>
          </li>
          <li>
            <NavLink to="/job/getall" onClick={() => setShowMenu(false)}>
              All Jobs
            </NavLink>
          </li>

          {(!isAuthorized || user?.role === "Job Seeker") && (
            <li>
              <NavLink to="/resume-match" onClick={() => setShowMenu(false)}>
                Match Resume
              </NavLink>
            </li>
          )}

          {isAuthorized && (
            <li>
              <NavLink to="/applications/me" onClick={() => setShowMenu(false)}>
                {user?.role === "Employer" ? "Applicants" : "My Applications"}
              </NavLink>
            </li>
          )}

          {isAuthorized && user?.role === "Job Seeker" && (
            <li>
              <NavLink to="/saved-jobs" onClick={() => setShowMenu(false)}>
                Saved Jobs
              </NavLink>
            </li>
          )}

          {isAuthorized && user?.role === "Employer" && (
            <>
              <li>
                <NavLink to="/job/post" onClick={() => setShowMenu(false)}>
                  Post Job
                </NavLink>
              </li>
              <li>
                <NavLink to="/job/me" onClick={() => setShowMenu(false)}>
                  My Jobs
                </NavLink>
              </li>
            </>
          )}
        </ul>

        <div className="cc-nav-right">
          {demoActive && (
            <span className="cc-demo-chip" title="You are previewing with a demo account">
              Demo Mode: {user.role}
            </span>
          )}

          <button
            type="button"
            className="cc-theme-btn"
            onClick={toggleTheme}
            title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Theme`}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <FaSun /> : <FaMoon />}
          </button>

          {isAuthorized ? (
            <div className="cc-profile-wrap" ref={dropdownRef}>
              <button
                type="button"
                className="cc-user-pill"
                onClick={() => setShowDropdown((prev) => !prev)}
                aria-label="Account menu"
                aria-expanded={showDropdown}
              >
                <img
                  src={avatarError ? defaultRoleAvatar : avatarSrc}
                  alt={user?.name || "Profile"}
                  className="cc-user-avatar"
                  onError={() => setAvatarError(true)}
                />
                <span className="cc-user-meta">
                  <strong>{user?.name || "Account"}</strong>
                  <span>{user?.role}</span>
                </span>
              </button>

              {showDropdown && (
                <div className="cc-dropdown reveal-up">
                  <div className="cc-dropdown-header">
                    <img
                      src={avatarError ? defaultRoleAvatar : avatarSrc}
                      alt={user?.name || "Profile"}
                    />
                    <div>
                      <strong>{user?.name}</strong>
                      <span>{user?.email}</span>
                    </div>
                  </div>
                  <Link to="/edit-profile" onClick={() => setShowDropdown(false)}>
                    <FaUserCog /> Photo &amp; Profile Settings
                  </Link>
                  <button type="button" onClick={handleLogout} className="cc-logout-btn">
                    <FaSignOutAlt /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="cc-auth-btns">
              <Link to="/login" className="cc-btn-ghost">
                Login
              </Link>
              <Link to="/register" className="cc-btn-grad">
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            className="cc-hamburger"
            onClick={() => setShowMenu((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {showMenu ? <AiOutlineClose /> : <GiHamburgerMenu />}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
