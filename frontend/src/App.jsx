import { API_BASE_URL } from "./config/api";
import React, { useContext, useEffect, useState } from "react";
import { Context } from "./main";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import { Toaster } from "react-hot-toast";
import axios from "axios";
import Navbar from "./components/Layout/Navbar";
import Footer from "./components/Layout/Footer";
import Home from "./components/Home/Home";
import Jobs from "./components/Job/Jobs";
import JobDetails from "./components/Job/JobDetails";
import Application from "./components/Application/Application";
import MyApplications from "./components/Application/MyApplications";
import PostJob from "./components/Job/PostJob";
import NotFound from "./components/NotFound/NotFound";
import MyJobs from "./components/Job/MyJobs";
import ResumeUploader from "./components/Resume/ResumeUploader";
import EditProfile from "./components/user/EditProfile";
import SavedJobs from "./components/Job/SavedJobs";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => {
  const { isAuthorized, setIsAuthorized, user, setUser, theme } = useContext(Context);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/v1/user/getuser`, {
          withCredentials: true,
        });
        setUser(response.data.user);
        setIsAuthorized(true);
      } catch (error) {
        setIsAuthorized(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [setIsAuthorized, setUser]);

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          color: "var(--muted)",
          fontWeight: 600,
        }}
      >
        <div
          style={{
            width: "42px",
            height: "42px",
            borderRadius: "50%",
            border: "3px solid var(--border)",
            borderTopColor: "var(--accent)",
            animation: "ccSpin 0.8s linear infinite",
          }}
        />
        <style>{`@keyframes ccSpin { to { transform: rotate(360deg); } }`}</style>
        <span>Loading CareerConnect...</span>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Navbar />
      <main style={{ minHeight: "calc(100vh - 136px)" }}>
        <Routes>
          <Route
            path="/login"
            element={
              isAuthorized ? (
                user?.role === "Employer" ? (
                  <Navigate to="/job/me" replace />
                ) : (
                  <Navigate to="/resume-match" replace />
                )
              ) : (
                <Login />
              )
            }
          />
          <Route
            path="/register"
            element={isAuthorized ? <Navigate to="/" replace /> : <Register />}
          />

          <Route path="/" element={<Home />} />
          <Route path="/job/getall" element={<Jobs />} />
          <Route path="/job/:id" element={<JobDetails />} />
          <Route path="/application/:id" element={<Application />} />
          <Route path="/applications/me" element={<MyApplications />} />
          <Route path="/job/post" element={<PostJob />} />

          <Route
            path="/job/me"
            element={
              isAuthorized && user?.role === "Employer" ? (
                <MyJobs />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route path="/edit-profile" element={<EditProfile />} />
          <Route path="/saved-jobs" element={<SavedJobs />} />
          <Route path="/resume-match" element={<ResumeUploader />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3200,
          style: {
            background: theme === "dark" ? "#162036" : "#ffffff",
            color: theme === "dark" ? "#f8fafc" : "#0f172a",
            border: "1px solid var(--border-strong)",
            borderRadius: "12px",
            boxShadow: "var(--shadow)",
          },
        }}
      />
    </BrowserRouter>
  );
};

export default App;
