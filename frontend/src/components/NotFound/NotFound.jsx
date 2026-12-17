import React from "react";
import { Link } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa";

const NotFound = () => {
  return (
    <section className="cc-notfound">
      <div className="cc-notfound-card reveal-up">
        <img src="/notfound.png" alt="Page not found - 404" />
        <h2>Page Not Found</h2>
        <p>The page or job listing you are looking for doesn&apos;t exist or may have been removed.</p>
        <Link to="/" className="cc-notfound-link">
          <FaArrowLeft /> Return to Home
        </Link>
      </div>
    </section>
  );
};

export default NotFound;
