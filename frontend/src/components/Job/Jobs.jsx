import React, { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Context } from "../../main";
import {
  FaRegBookmark,
  FaBookmark,
  FaSearch,
  FaMapMarkerAlt,
  FaArrowRight,
  FaSlidersH,
} from "react-icons/fa";
import { API_BASE_URL } from "../../config/api";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { formatSalary, formatSkill } from "../../utils/format";
import { JOB_CATEGORIES } from "../../constants/categories";
import "./Jobs.css";

const Jobs = () => {
  const { isAuthorized, user } = useContext(Context);
  const navigateTo = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [savedJobIds, setSavedJobIds] = useState([]);

  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [jobType, setJobType] = useState("");
  const [minSalary, setMinSalary] = useState("");
  const [maxSalary, setMaxSalary] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const urlCat = searchParams.get("category") || "";
    setCategory((prev) => (prev !== urlCat ? urlCat : prev));
  }, [searchParams]);

  const getSortParams = (sortValue) => {
    switch (sortValue) {
      case "salary_asc":
        return { sortBy: "fixedSalary", sortOrder: "asc" };
      case "salary_desc":
        return { sortBy: "fixedSalary", sortOrder: "desc" };
      case "date_old":
        return { sortBy: "jobPostedOn", sortOrder: "asc" };
      default:
        return { sortBy: "jobPostedOn", sortOrder: "desc" };
    }
  };

  const fetchSavedJobs = useCallback(async () => {
    if (!isAuthorized || user?.role !== "Job Seeker") {
      setSavedJobIds([]);
      return;
    }
    try {
      const res = await axios.get(`${API_BASE_URL}/api/v1/job/saved`, {
        withCredentials: true,
      });
      setSavedJobIds((res.data.savedJobs || []).map((job) => job._id));
    } catch {
      // silent fallback
    }
  }, [isAuthorized, user?.role]);

  useEffect(() => {
    fetchSavedJobs();
  }, [fetchSavedJobs]);

  // Single debounced effect prevents duplicate mount & filter requests
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { sortBy, sortOrder } = getSortParams(sort);
        const res = await axios.get(`${API_BASE_URL}/api/v1/job/getall`, {
          withCredentials: true,
          params: {
            keyword,
            category,
            location,
            jobType,
            minSalary: minSalary || undefined,
            maxSalary: maxSalary || undefined,
            sortBy,
            sortOrder,
            page,
            limit: 9,
          },
        });
        if (!active) return;
        setJobs(res.data.jobs || []);
        setTotalJobs(res.data.totalJobs ?? (res.data.jobs || []).length);
        setPages(res.data.totalPages || 1);
      } catch (err) {
        if (!active) return;
        toast.error(err.response?.data?.message || "Failed to load jobs");
      } finally {
        if (active) setLoading(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [keyword, category, location, jobType, minSalary, maxSalary, sort, page]);

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const handleCategoryChange = (val) => {
    setCategory(val);
    setPage(1);
    if (val) {
      setSearchParams({ category: val });
    } else {
      setSearchParams({});
    }
  };

  const handleSaveJob = async (jobId) => {
    if (!isAuthorized) {
      toast("Please login as a Job Seeker to save jobs");
      navigateTo("/login");
      return;
    }
    try {
      await axios.post(`${API_BASE_URL}/api/v1/job/save/${jobId}`, {}, { withCredentials: true });
      setSavedJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]));
      toast.success("Job saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save job");
    }
  };

  const handleUnsaveJob = async (jobId) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/v1/job/unsave/${jobId}`, { withCredentials: true });
      setSavedJobIds((prev) => prev.filter((id) => id !== jobId));
      toast.success("Removed from saved jobs");
    } catch {
      toast.error("Failed to remove saved job");
    }
  };

  const clearFilters = () => {
    setKeyword("");
    setCategory("");
    setLocation("");
    setJobType("");
    setMinSalary("");
    setMaxSalary("");
    setSort("");
    setPage(1);
    setSearchParams({});
  };

  const isSaved = (jobId) => savedJobIds.includes(jobId);

  return (
    <section className="cc-page-shell">
      <div className="cc-page-container">
        <div className="cc-page-head reveal-up">
          <div>
            <h1>Explore Open Roles</h1>
            <p>Filter verified positions by keyword, engineering domain, city, or compensation</p>
          </div>
          <span className="cc-count-badge">
            Showing {jobs.length} of {totalJobs} Active Position{totalJobs === 1 ? "" : "s"}
          </span>
        </div>

        <div className="cc-jobs-filter-panel reveal-up stagger-1">
          <div className="cc-jobs-filter-row primary">
            <div className="cc-search-box">
              <FaSearch />
              <input
                type="text"
                placeholder="Search title, skill, or stack (e.g. React, C++, FastAPI)..."
                value={keyword}
                onChange={(e) => handleFilterChange(setKeyword)(e.target.value)}
              />
            </div>

            <select value={category} onChange={(e) => handleCategoryChange(e.target.value)}>
              <option value="">All Categories</option>
              {JOB_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="City (e.g. Mumbai)"
              value={location}
              onChange={(e) => handleFilterChange(setLocation)(e.target.value)}
            />

            <select value={sort} onChange={(e) => handleFilterChange(setSort)(e.target.value)}>
              <option value="">Sort: Newest</option>
              <option value="salary_desc">Salary: High to Low</option>
              <option value="salary_asc">Salary: Low to High</option>
              <option value="date_old">Oldest First</option>
            </select>
          </div>

          <div className="cc-jobs-filter-row secondary">
            <span className="cc-filter-hint">
              <FaSlidersH /> Salary Filters
            </span>

            <select value={jobType} onChange={(e) => handleFilterChange(setJobType)(e.target.value)}>
              <option value="">All Salary Types</option>
              <option value="fixed">Fixed Salary</option>
              <option value="ranged">Ranged Salary</option>
            </select>

            <input
              type="number"
              min="0"
              placeholder="Min Salary (₹)"
              value={minSalary}
              onChange={(e) => handleFilterChange(setMinSalary)(e.target.value)}
            />

            <input
              type="number"
              min="0"
              placeholder="Max Salary (₹)"
              value={maxSalary}
              onChange={(e) => handleFilterChange(setMaxSalary)(e.target.value)}
            />

            <button type="button" className="cc-clear-btn" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>
        </div>

        {loading ? (
          <div className="cc-jobs-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
        ) : jobs.length === 0 ? (
          <div className="cc-jobs-empty">
            <h3>No matching roles found</h3>
            <p>Try broadening your keyword, removing salary bounds, or clearing filters.</p>
            <button type="button" className="cc-clear-btn" onClick={clearFilters}>
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="cc-jobs-grid">
            {jobs.map((job, idx) => (
              <article
                className={`cc-job-card hover-lift reveal-up stagger-${(idx % 6) + 1}`}
                key={job._id}
              >
                <div className="cc-job-card-top">
                  <span className="cc-job-cat">{job.category}</span>
                  {(!isAuthorized || user?.role === "Job Seeker") && (
                    <button
                      type="button"
                      className={`cc-bookmark-btn ${isSaved(job._id) ? "saved" : ""}`}
                      onClick={() =>
                        isSaved(job._id) ? handleUnsaveJob(job._id) : handleSaveJob(job._id)
                      }
                      aria-label={isSaved(job._id) ? "Remove saved job" : "Save job"}
                      title={isSaved(job._id) ? "Saved" : "Save job"}
                    >
                      {isSaved(job._id) ? <FaBookmark /> : <FaRegBookmark />}
                    </button>
                  )}
                </div>

                <h3 className="cc-job-title">
                  <Link to={`/job/${job._id}`}>{job.title}</Link>
                </h3>

                <div className="cc-job-company">
                  <img
                    src={resolveMediaUrl(job.postedBy?.avatar?.url, "/visuals/avatar-employer.svg")}
                    alt={job.postedBy?.name || "Employer"}
                  />
                  <span>
                    {job.postedBy?.name || "Hiring Team"} &middot; <FaMapMarkerAlt /> {job.city}
                  </span>
                </div>

                {Array.isArray(job.skillsRequired) && job.skillsRequired.length > 0 && (
                  <div className="cc-job-skills">
                    {job.skillsRequired.slice(0, 5).map((skill) => (
                      <span key={skill} className="cc-skill-tag">
                        {formatSkill(skill)}
                      </span>
                    ))}
                    {job.skillsRequired.length > 5 && (
                      <span className="cc-skill-tag more">
                        +{job.skillsRequired.length - 5}
                      </span>
                    )}
                  </div>
                )}

                <div className="cc-job-footer">
                  <span className="cc-job-salary">{formatSalary(job)}</span>
                  <Link to={`/job/${job._id}`} className="cc-job-details-link">
                    View Details <FaArrowRight />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {pages > 1 && !loading && (
          <div className="cc-pagination">
            {Array.from({ length: pages }, (_, i) => (
              <button
                type="button"
                key={i}
                className={page === i + 1 ? "active" : ""}
                onClick={() => setPage(i + 1)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Jobs;
