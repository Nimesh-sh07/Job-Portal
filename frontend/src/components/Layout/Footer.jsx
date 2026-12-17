import "./Footer.css";
import React from "react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import BrandLogo from "../Common/BrandLogo";

function Footer() {
  return (
    <footer className="cc-footer">
      <div className="cc-footer-inner">
        <div className="cc-footer-brand">
          <BrandLogo size={24} />
          <span>&copy; {new Date().getFullYear()} CareerConnect &middot; Built by Nimesh Shetty</span>
        </div>
        <div className="cc-footer-links">
          <a
            href="https://github.com/Nimesh-sh07"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
          >
            <FaGithub />
          </a>
          <a
            href="https://linkedin.com/in/nimesh-shetty07"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
          >
            <FaLinkedin />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
