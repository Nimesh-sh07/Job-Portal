import React from "react";
import { FaUserPlus } from "react-icons/fa";
import { MdFindInPage } from "react-icons/md";
import { IoMdSend } from "react-icons/io";
import "./HowItWorks.css";

const HowItWorks = () => {
  const steps = [
    {
      num: "01",
      title: "Create Your Profile",
      desc: "Sign up as a Job Seeker or Employer in seconds—or test immediately with our 1-click demo accounts.",
      icon: <FaUserPlus />,
    },
    {
      num: "02",
      title: "Parse & Match Skills",
      desc: "Upload a PDF, DOCX, or image resume. Our FastAPI engine extracts skills and scores every open role.",
      icon: <MdFindInPage />,
    },
    {
      num: "03",
      title: "Apply & Track Status",
      desc: "Submit applications using your saved resume and track Pending, Accepted, or Rejected updates live.",
      icon: <IoMdSend />,
    },
  ];

  return (
    <section className="cc-hiw">
      <div className="cc-hiw-inner">
        <div className="cc-section-heading">
          <span className="cc-section-eyebrow">Workflow</span>
          <h3>How CareerConnect Works</h3>
          <p>Three steps from resume upload to skill-matched hiring</p>
        </div>
        <div className="cc-hiw-grid">
          {steps.map((step, idx) => (
            <div className={`cc-hiw-card hover-lift reveal-up stagger-${idx + 1}`} key={step.num}>
              <div className="cc-hiw-top">
                <div className="cc-hiw-icon">{step.icon}</div>
                <span className="cc-hiw-num">{step.num}</span>
              </div>
              <h4>{step.title}</h4>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
