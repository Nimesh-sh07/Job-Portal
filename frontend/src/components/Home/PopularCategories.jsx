import React from "react";
import { Link } from "react-router-dom";
import { MdOutlineDesignServices, MdOutlineWebhook } from "react-icons/md";
import { TbAppsFilled } from "react-icons/tb";
import { FaReact, FaCloud, FaServer, FaChartBar } from "react-icons/fa";
import { GiArtificialIntelligence } from "react-icons/gi";
import "./PopularCategories.css";

const PopularCategories = () => {
  const categories = [
    {
      id: 1,
      title: "MERN Stack Development",
      subTitle: "MongoDB, Express, React & Node.js",
      icon: <FaReact />,
    },
    {
      id: 2,
      title: "Frontend Web Development",
      subTitle: "React, Next.js, TypeScript & UI",
      icon: <MdOutlineWebhook />,
    },
    {
      id: 3,
      title: "Mobile App Development",
      subTitle: "React Native, Android & iOS",
      icon: <TbAppsFilled />,
    },
    {
      id: 4,
      title: "Artificial Intelligence",
      subTitle: "Python, FastAPI, NLP & ML",
      icon: <GiArtificialIntelligence />,
    },
    {
      id: 5,
      title: "Cloud & DevOps",
      subTitle: "AWS, Docker, Linux & CI/CD",
      icon: <FaCloud />,
    },
    {
      id: 6,
      title: "Data Science & Analytics",
      subTitle: "SQL, Python, BI & Insights",
      icon: <FaChartBar />,
    },
    {
      id: 7,
      title: "Information Technology",
      subTitle: "Full-Stack & Enterprise Systems",
      icon: <FaServer />,
    },
    {
      id: 8,
      title: "Graphics & Design",
      subTitle: "UI/UX, Figma & Product Design",
      icon: <MdOutlineDesignServices />,
    },
  ];

  return (
    <section className="cc-categories">
      <div className="cc-categories-inner">
        <div className="cc-section-heading">
          <span className="cc-section-eyebrow">Explore By Domain</span>
          <h3>Browse Job Categories</h3>
          <p>Filter open listings directly by engineering track</p>
        </div>
        <div className="cc-cat-grid">
          {categories.map((element, idx) => (
            <Link
              to={`/job/getall?category=${encodeURIComponent(element.title)}`}
              className={`cc-cat-card hover-lift reveal-up stagger-${(idx % 4) + 1}`}
              key={element.id}
            >
              <div className="cc-cat-icon">{element.icon}</div>
              <div className="cc-cat-text">
                <strong>{element.title}</strong>
                <span>{element.subTitle}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PopularCategories;
