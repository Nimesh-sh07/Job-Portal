import { API_BASE_URL } from "../../config/api";
import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { FaMagic } from "react-icons/fa";
import { Context } from "../../main";
import { JOB_CATEGORIES } from "../../constants/categories";
import "./PostJob.css";

const PostJob = () => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [country, setCountry] = useState("India");
  const [city, setCity] = useState("");
  const [location, setLocation] = useState("");
  const [salaryFrom, setSalaryFrom] = useState("");
  const [salaryTo, setSalaryTo] = useState("");
  const [fixedSalary, setFixedSalary] = useState("");
  const [salaryType, setSalaryType] = useState("Ranged Salary");
  const [skillsRequired, setSkillsRequired] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { isAuthorized, user } = useContext(Context);
  const navigateTo = useNavigate();

  useEffect(() => {
    if (!isAuthorized || (user && user.role !== "Employer")) {
      navigateTo("/");
    }
  }, [isAuthorized, user, navigateTo]);

  const handleJobPost = async (e) => {
    e.preventDefault();

    if (salaryType === "default") {
      toast.error("Please choose Fixed Salary or Ranged Salary.");
      return;
    }

    const skillArray = skillsRequired
      .split(",")
      .map((skill) => skill.trim().toLowerCase())
      .filter((skill) => skill.length > 0);

    const jobData = {
      title,
      description,
      category,
      country,
      city,
      location,
      skillsRequired: skillArray,
    };

    if (salaryType === "Fixed Salary") {
      if (!fixedSalary || Number(fixedSalary) < 1000) {
        toast.error("Fixed salary must be at least ₹1,000.");
        return;
      }
      jobData.fixedSalary = Number(fixedSalary);
    } else {
      if (!salaryFrom || !salaryTo) {
        toast.error("Please enter both Salary From and Salary To.");
        return;
      }
      if (Number(salaryFrom) > Number(salaryTo)) {
        toast.error("Salary From cannot exceed Salary To.");
        return;
      }
      jobData.salaryFrom = Number(salaryFrom);
      jobData.salaryTo = Number(salaryTo);
    }

    try {
      setSubmitting(true);
      const res = await axios.post(`${API_BASE_URL}/api/v1/job/post`, jobData, {
        withCredentials: true,
        headers: { "Content-Type": "application/json" },
      });

      toast.success(res.data.message);
      setTitle("");
      setDescription("");
      setCategory("");
      setCountry("India");
      setCity("");
      setLocation("");
      setSalaryFrom("");
      setSalaryTo("");
      setFixedSalary("");
      setSalaryType("Ranged Salary");
      setSkillsRequired("");
      navigateTo("/job/me");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post job");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="cc-page-shell">
      <div className="cc-form-card reveal-up">
        <div className="cc-form-card-head">
          <h1>Post a New Job</h1>
          <p>Publish an opening and match candidates automatically by required skills</p>
        </div>

        <form onSubmit={handleJobPost} className="cc-post-form">
          <div className="cc-post-row">
            <div className="cc-post-field">
              <label htmlFor="post-title">Job Title</label>
              <input
                id="post-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Full-Stack MERN Developer"
                minLength={3}
                maxLength={100}
                required
              />
            </div>

            <div className="cc-post-field">
              <label htmlFor="post-cat">Category</label>
              <select
                id="post-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option value="">Select Category</option>
                {JOB_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="cc-post-row">
            <div className="cc-post-field">
              <label htmlFor="post-country">Country</label>
              <input
                id="post-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
                required
              />
            </div>
            <div className="cc-post-field">
              <label htmlFor="post-city">City</label>
              <input
                id="post-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai or Remote"
                required
              />
            </div>
          </div>

          <div className="cc-post-field">
            <label htmlFor="post-location">Office Address / Work Mode</label>
            <input
              id="post-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bandra Kurla Complex, Mumbai (Hybrid)"
              minLength={3}
              required
            />
          </div>

          <div className="cc-post-row">
            <div className="cc-post-field">
              <label htmlFor="post-sal-type">Salary Type</label>
              <select
                id="post-sal-type"
                value={salaryType}
                onChange={(e) => setSalaryType(e.target.value)}
              >
                <option value="Ranged Salary">Ranged Salary</option>
                <option value="Fixed Salary">Fixed Salary</option>
              </select>
            </div>

            {salaryType === "Fixed Salary" ? (
              <div className="cc-post-field">
                <label htmlFor="post-fixed">Fixed Annual Salary (₹)</label>
                <input
                  id="post-fixed"
                  type="number"
                  min="1000"
                  placeholder="e.g. 750000"
                  value={fixedSalary}
                  onChange={(e) => setFixedSalary(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="cc-post-field">
                <label>Annual Salary Range (₹)</label>
                <div className="cc-ranged-row">
                  <input
                    type="number"
                    min="1000"
                    placeholder="From (e.g. 600000)"
                    value={salaryFrom}
                    onChange={(e) => setSalaryFrom(e.target.value)}
                    required
                  />
                  <input
                    type="number"
                    min="1000"
                    placeholder="To (e.g. 950000)"
                    value={salaryTo}
                    onChange={(e) => setSalaryTo(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}
          </div>

          <div className="cc-post-field">
            <label htmlFor="post-skills">
              Required Skills <span className="cc-auto-hint"><FaMagic /> Auto-extracted if left blank</span>
            </label>
            <input
              id="post-skills"
              type="text"
              placeholder="react, node.js, express, mongodb, typescript"
              value={skillsRequired}
              onChange={(e) => setSkillsRequired(e.target.value)}
            />
          </div>

          <div className="cc-post-field">
            <label htmlFor="post-desc">Job Description (min 30 characters)</label>
            <textarea
              id="post-desc"
              rows="6"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe responsibilities, tech stack, and qualifications..."
              minLength={30}
              maxLength={2000}
              required
            />
          </div>

          <button type="submit" className="cc-post-submit" disabled={submitting}>
            {submitting ? "Publishing..." : "Publish Job Listing"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default PostJob;
