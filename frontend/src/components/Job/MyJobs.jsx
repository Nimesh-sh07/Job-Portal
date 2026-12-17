import { API_BASE_URL } from "../../config/api";
import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { FaCheck, FaPlus, FaTrash, FaEdit } from "react-icons/fa";
import { RxCross2 } from "react-icons/rx";
import { Context } from "../../main";
import { JOB_CATEGORIES } from "../../constants/categories";
import { formatSalary } from "../../utils/format";
import "./MyJobs.css";

const MyJobs = () => {
  const [myJobs, setMyJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingMode, setEditingMode] = useState(null);
  const [originalBackup, setOriginalBackup] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const { isAuthorized, user } = useContext(Context);
  const navigateTo = useNavigate();

  useEffect(() => {
    if (!isAuthorized || (user && user.role !== "Employer")) {
      navigateTo("/");
      return;
    }

    let active = true;
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/v1/job/getmyjobs`, {
          withCredentials: true,
          params: {
            limit: 50,
            status: statusFilter || undefined,
            search: searchTerm || undefined,
          },
        });
        if (!active) return;
        const normalized = (Array.isArray(data.jobs) ? data.jobs : []).map((j) => ({
          ...j,
          skillsText: Array.isArray(j.skillsRequired) ? j.skillsRequired.join(", ") : "",
        }));
        setMyJobs(normalized);
      } catch (error) {
        if (!active) return;
        toast.error(error?.response?.data?.message || "Failed to fetch jobs");
        setMyJobs([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchJobs, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isAuthorized, user, navigateTo, statusFilter, searchTerm]);

  const handleEnableEdit = (job) => {
    setOriginalBackup({ ...job });
    setEditingMode(job._id);
  };

  const handleCancelEdit = (jobId) => {
    if (originalBackup && originalBackup._id === jobId) {
      setMyJobs((prev) => prev.map((j) => (j._id === jobId ? originalBackup : j)));
    }
    setOriginalBackup(null);
    setEditingMode(null);
  };

  const handleUpdateJob = async (jobId) => {
    const target = myJobs.find((job) => job._id === jobId);
    if (!target) return;

    const skillsArray = String(target.skillsText || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const payload = {
      title: target.title,
      country: target.country,
      city: target.city,
      category: target.category,
      location: target.location,
      description: target.description,
      expired: Boolean(target.expired),
      skillsRequired: skillsArray,
    };

    if (target.fixedSalary !== undefined && target.fixedSalary !== null && target.fixedSalary !== "") {
      payload.fixedSalary = Number(target.fixedSalary);
    } else {
      payload.salaryFrom = Number(target.salaryFrom);
      payload.salaryTo = Number(target.salaryTo);
    }

    try {
      const { data } = await axios.put(`${API_BASE_URL}/api/v1/job/update/${jobId}`, payload, {
        withCredentials: true,
      });
      toast.success(data.message);
      const updated = data.job;
      setMyJobs((prev) =>
        prev.map((j) =>
          j._id === jobId
            ? {
                ...updated,
                skillsText: Array.isArray(updated.skillsRequired)
                  ? updated.skillsRequired.join(", ")
                  : "",
              }
            : j
        )
      );
      setOriginalBackup(null);
      setEditingMode(null);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update job");
    }
  };

  const handleDeleteJob = async (jobId, title) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      const { data } = await axios.delete(`${API_BASE_URL}/api/v1/job/delete/${jobId}`, {
        withCredentials: true,
      });
      toast.success(data.message);
      setMyJobs((prev) => prev.filter((job) => job._id !== jobId));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to delete job");
    }
  };

  const handleInputChange = (jobId, field, value) => {
    setMyJobs((prevJobs) =>
      prevJobs.map((job) => (job._id === jobId ? { ...job, [field]: value } : job))
    );
  };

  return (
    <section className="cc-page-shell">
      <div className="cc-page-container">
        <div className="cc-page-head reveal-up">
          <div>
            <h1>My Posted Jobs</h1>
            <p>Edit job details, update required skills, or close listings in real time</p>
          </div>
          <Link to="/job/post" className="cc-myjobs-new-btn">
            <FaPlus /> Post New Job
          </Link>
        </div>

        <div className="cc-myjobs-toolbar reveal-up stagger-1">
          <input
            type="text"
            placeholder="Search your job titles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="expired">Closed / Expired</option>
          </select>
          <span className="cc-count-badge">{myJobs.length} Listing{myJobs.length === 1 ? "" : "s"}</span>
        </div>

        {loading ? (
          <div className="cc-myjobs-list">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : myJobs.length === 0 ? (
          <div className="cc-myjobs-empty">
            <h3>No jobs found</h3>
            <p>Post your first role to start receiving skill-matched applications.</p>
            <Link to="/job/post" className="cc-myjobs-new-btn">
              <FaPlus /> Create Job Listing
            </Link>
          </div>
        ) : (
          <div className="cc-myjobs-list">
            {myJobs.map((element) => {
              const isEditing = editingMode === element._id;
              return (
                <article className={`cc-myjob-card ${isEditing ? "editing" : ""}`} key={element._id}>
                  <div className="cc-myjob-card-head">
                    <div>
                      <span className={`cc-status-dot ${element.expired ? "closed" : "active"}`}>
                        {element.expired ? "Closed" : "Active"}
                      </span>
                      <span className="cc-myjob-sal">{formatSalary(element)}</span>
                    </div>
                    <Link to={`/job/${element._id}`} className="cc-myjob-view">
                      Preview Live &rarr;
                    </Link>
                  </div>

                  <div className="cc-myjob-grid">
                    <div className="cc-mj-field">
                      <label>Title</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={element.title}
                        onChange={(e) => handleInputChange(element._id, "title", e.target.value)}
                      />
                    </div>
                    <div className="cc-mj-field">
                      <label>Category</label>
                      <select
                        disabled={!isEditing}
                        value={element.category}
                        onChange={(e) => handleInputChange(element._id, "category", e.target.value)}
                      >
                        {JOB_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="cc-mj-field">
                      <label>City</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={element.city}
                        onChange={(e) => handleInputChange(element._id, "city", e.target.value)}
                      />
                    </div>
                    <div className="cc-mj-field">
                      <label>Country</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={element.country}
                        onChange={(e) => handleInputChange(element._id, "country", e.target.value)}
                      />
                    </div>
                    <div className="cc-mj-field">
                      <label>Salary (₹)</label>
                      {element.fixedSalary !== undefined && element.fixedSalary !== null ? (
                        <input
                          type="number"
                          disabled={!isEditing}
                          value={element.fixedSalary}
                          onChange={(e) =>
                            handleInputChange(element._id, "fixedSalary", e.target.value)
                          }
                        />
                      ) : (
                        <div className="cc-mj-range">
                          <input
                            type="number"
                            placeholder="From"
                            disabled={!isEditing}
                            value={element.salaryFrom ?? ""}
                            onChange={(e) =>
                              handleInputChange(element._id, "salaryFrom", e.target.value)
                            }
                          />
                          <input
                            type="number"
                            placeholder="To"
                            disabled={!isEditing}
                            value={element.salaryTo ?? ""}
                            onChange={(e) =>
                              handleInputChange(element._id, "salaryTo", e.target.value)
                            }
                          />
                        </div>
                      )}
                    </div>
                    <div className="cc-mj-field">
                      <label>Status</label>
                      <select
                        disabled={!isEditing}
                        value={String(Boolean(element.expired))}
                        onChange={(e) =>
                          handleInputChange(element._id, "expired", e.target.value === "true")
                        }
                      >
                        <option value="false">Active (Open)</option>
                        <option value="true">Closed (Expired)</option>
                      </select>
                    </div>
                  </div>

                  <div className="cc-mj-field">
                    <label>Required Skills (comma separated — auto-extracted if cleared)</label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={element.skillsText}
                      onChange={(e) => handleInputChange(element._id, "skillsText", e.target.value)}
                    />
                  </div>

                  <div className="cc-myjob-long">
                    <div className="cc-mj-field">
                      <label>Description</label>
                      <textarea
                        rows={4}
                        disabled={!isEditing}
                        value={element.description}
                        onChange={(e) =>
                          handleInputChange(element._id, "description", e.target.value)
                        }
                      />
                    </div>
                    <div className="cc-mj-field">
                      <label>Location / Work Mode</label>
                      <textarea
                        rows={4}
                        disabled={!isEditing}
                        value={element.location}
                        onChange={(e) => handleInputChange(element._id, "location", e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="cc-myjob-actions">
                    <div className="cc-mj-left-btns">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateJob(element._id)}
                            className="cc-mj-btn save"
                          >
                            <FaCheck /> Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelEdit(element._id)}
                            className="cc-mj-btn cancel"
                          >
                            <RxCross2 /> Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEnableEdit(element)}
                          className="cc-mj-btn edit"
                        >
                          <FaEdit /> Edit Listing
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(element._id, element.title)}
                      className="cc-mj-btn delete"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default MyJobs;
