import fs from "fs";
import path from "path";
import { User } from "../models/userSchema.js";
import { Job } from "../models/jobSchema.js";
import { Application } from "../models/applicationSchema.js";
import { computeMatchDetails, extractSkillsFromText } from "./skillMatcher.js";

export const DEMO_EMPLOYER_EMAIL = "employer@careerconnect.demo";
export const DEMO_SEEKER_EMAIL = "seeker@careerconnect.demo";
export const DEMO_PASSWORD = "DemoUser@123";

function buildDemoResumePdf() {
  const lines = [
    "Aarav Sharma - Full-Stack Software Developer",
    "Mumbai, Maharashtra | aarav.sharma@careerconnect.demo",
    "SUMMARY",
    "Full-Stack Developer experienced in React, Node.js, Express, MongoDB, TypeScript, and Python.",
    "SKILLS",
    "Languages: JavaScript, TypeScript, Python, SQL, HTML, CSS",
    "Frontend & Mobile: React, React Native, Next.js, Tailwind, Redux, Expo",
    "Backend & Cloud: Node.js, Express, FastAPI, MongoDB, MySQL, PostgreSQL, Docker, AWS, Git, Linux, REST API",
    "EXPERIENCE",
    "Software Developer - Built MERN stack web applications and REST APIs with JWT authentication.",
  ];

  const ops = ["BT", "/F1 11 Tf", "50 750 Td", "16 TL"];
  lines.forEach((line, idx) => {
    const escaped = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    ops.push(idx === 0 ? `(${escaped}) Tj` : `T* (${escaped}) Tj`);
  });
  ops.push("ET");
  const stream = Buffer.from(ops.join("\n"), "latin1");

  const objs = [
    Buffer.from("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n", "latin1"),
    Buffer.from("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n", "latin1"),
    Buffer.from(
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
      "latin1"
    ),
    Buffer.concat([
      Buffer.from(`4 0 obj\n<< /Length ${stream.length} >>\nstream\n`, "latin1"),
      stream,
      Buffer.from("\nendstream\nendobj\n", "latin1"),
    ]),
    Buffer.from("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n", "latin1"),
  ];

  const chunks = [Buffer.from("%PDF-1.4\n", "latin1")];
  let offset = chunks[0].length;
  const offsets = [];

  for (const obj of objs) {
    offsets.push(offset);
    chunks.push(obj);
    offset += obj.length;
  }

  const xrefStart = offset;
  let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, "latin1"));

  return Buffer.concat(chunks);
}

const SAMPLE_JOBS = [
  {
    title: "Full-Stack MERN Developer",
    description:
      "Build and scale customer-facing web applications using React, Node.js, Express, and MongoDB. Collaborate with product designers to ship clean REST APIs, GraphQL endpoints, and responsive interfaces.",
    category: "MERN Stack Development",
    country: "India",
    city: "Mumbai",
    location: "Bandra Kurla Complex, Mumbai, Maharashtra",
    salaryFrom: 600000,
    salaryTo: 950000,
    skillsRequired: ["react", "node.js", "express", "mongodb", "javascript", "git", "rest api", "graphql"],
  },
  {
    title: "React Native Mobile Engineer",
    description:
      "Develop cross-platform iOS and Android applications using React Native, Expo, and TypeScript. Integrate native device APIs and optimize offline-first mobile workflows.",
    category: "Mobile App Development",
    country: "India",
    city: "Bengaluru",
    location: "HSR Layout Sector 2, Bengaluru, Karnataka",
    salaryFrom: 700000,
    salaryTo: 1100000,
    skillsRequired: ["react native", "react", "typescript", "javascript", "expo", "redux", "git", "ios", "android"],
  },
  {
    title: "Frontend React & Next.js Developer",
    description:
      "Craft fast, accessible user interfaces with React, Next.js, TypeScript, and Tailwind CSS. Own component architecture, Jest unit testing, and Core Web Vitals optimization.",
    category: "Frontend Web Development",
    country: "India",
    city: "Pune",
    location: "Baner Road, Pune, Maharashtra",
    fixedSalary: 750000,
    skillsRequired: ["react", "next.js", "typescript", "tailwind", "html", "css", "javascript", "jest"],
  },
  {
    title: "Python & FastAPI Backend Engineer",
    description:
      "Design high-throughput microservices and NLP document processing pipelines in Python and FastAPI. Work with PostgreSQL, Docker, and cloud deployments.",
    category: "Artificial Intelligence",
    country: "India",
    city: "Hyderabad",
    location: "HITEC City, Hyderabad, Telangana",
    salaryFrom: 800000,
    salaryTo: 1250000,
    skillsRequired: ["python", "fastapi", "nlp", "postgresql", "docker", "rest api", "linux"],
  },
  {
    title: "Associate Software Engineer (Full-Stack)",
    description:
      "Join our core product engineering squad to build internal dashboards, API integrations, and automated workflows across React, Node.js, and MySQL.",
    category: "Information Technology",
    country: "India",
    city: "Mumbai",
    location: "Andheri East, Mumbai, Maharashtra",
    fixedSalary: 550000,
    skillsRequired: ["javascript", "react", "node.js", "mysql", "html", "css", "git"],
  },
  {
    title: "Cloud & Linux Support Engineer",
    description:
      "Manage Linux production servers, troubleshoot DNS/SSL/HTTP incidents, automate deployments with Docker, Kubernetes, and CI/CD pipelines on AWS infrastructure.",
    category: "Cloud & DevOps",
    country: "India",
    city: "Navi Mumbai",
    location: "Airoli Knowledge Park, Navi Mumbai, Maharashtra",
    salaryFrom: 500000,
    salaryTo: 800000,
    skillsRequired: ["linux", "aws", "docker", "git", "python", "sql", "kubernetes", "ci/cd"],
  },
  {
    title: "Data Analyst — SQL & Python",
    description:
      "Analyze user funnel metrics, build automated reporting pipelines using Python and SQL, and surface actionable product insights with Power BI and Excel.",
    category: "Data Science & Analytics",
    country: "India",
    city: "Bengaluru",
    location: "Indiranagar, Bengaluru, Karnataka",
    fixedSalary: 680000,
    skillsRequired: ["python", "sql", "mysql", "excel", "power bi", "data science"],
  },
  {
    title: "UI/UX & Frontend Designer",
    description:
      "Design clean user flows and interactive prototypes in Figma, and translate design systems into responsive HTML, CSS, and React components.",
    category: "Graphics & Design",
    country: "India",
    city: "Remote",
    location: "Remote — Anywhere in India",
    salaryFrom: 480000,
    salaryTo: 720000,
    skillsRequired: ["figma", "ui/ux", "html", "css", "react", "tailwind"],
  },
];

export const ensureDemoSetup = async () => {
  // 1. Ensure demo resume PDF exists on disk
  const resumeDir = path.join(process.cwd(), "uploads", "resumes");
  if (!fs.existsSync(resumeDir)) {
    fs.mkdirSync(resumeDir, { recursive: true });
  }
  const demoPdfFilename = "demo-seeker-resume.pdf";
  const demoPdfPath = path.join(resumeDir, demoPdfFilename);
  if (!fs.existsSync(demoPdfPath)) {
    fs.writeFileSync(demoPdfPath, buildDemoResumePdf());
  }

  // 2. Ensure Demo Employer
  let employer = await User.findOne({ email: DEMO_EMPLOYER_EMAIL });
  if (!employer) {
    employer = await User.create({
      name: "TechNova Hiring Team",
      email: DEMO_EMPLOYER_EMAIL,
      phone: 9876543210,
      password: DEMO_PASSWORD,
      role: "Employer",
      avatar: { public_id: null, url: "/visuals/avatar-employer.svg" },
    });
  }

  // 3. Ensure Demo Job Seeker
  const demoSkills = extractSkillsFromText(
    "React, Node.js, Express, MongoDB, TypeScript, Python, JavaScript, SQL, HTML, CSS, React Native, Next.js, Tailwind, Redux, Expo, FastAPI, MySQL, PostgreSQL, Docker, AWS, Git, Linux, REST API"
  );
  let seeker = await User.findOne({ email: DEMO_SEEKER_EMAIL });
  if (!seeker) {
    seeker = await User.create({
      name: "Aarav Sharma",
      email: DEMO_SEEKER_EMAIL,
      phone: 9876543211,
      password: DEMO_PASSWORD,
      role: "Job Seeker",
      avatar: { public_id: null, url: "/visuals/avatar-seeker.svg" },
      resume: {
        public_id: null,
        url: `/uploads/resumes/${demoPdfFilename}`,
        parsedSkills: demoSkills,
      },
    });
  } else if (!seeker.resume?.url || !seeker.resume?.parsedSkills?.length) {
    seeker.resume = {
      public_id: seeker.resume?.public_id || null,
      url: seeker.resume?.url || `/uploads/resumes/${demoPdfFilename}`,
      parsedSkills: demoSkills,
    };
    await seeker.save();
  }

  // 4. Seed sample jobs if DB currently has none
  const jobCount = await Job.countDocuments();
  let createdJobs = [];
  if (jobCount === 0) {
    createdJobs = await Job.insertMany(
      SAMPLE_JOBS.map((j) => ({
        ...j,
        postedBy: employer._id,
      }))
    );
  }

  // 5. Seed one sample application so Demo Employer sees an active applicant immediately
  const appCount = await Application.countDocuments();
  if (appCount === 0) {
    const targetJob =
      createdJobs.find((j) => j.title.includes("Associate Software Engineer")) ||
      (await Job.findOne({
        postedBy: employer._id,
        title: /Associate Software Engineer/i,
      }));

    if (targetJob) {
      const { score } = computeMatchDetails(
        seeker.resume?.parsedSkills || demoSkills,
        targetJob.skillsRequired
      );
      await Application.create({
        name: seeker.name,
        email: seeker.email,
        phone: seeker.phone,
        address: "Santacruz East, Mumbai, Maharashtra",
        coverLetter:
          "Excited to contribute across React, Node.js, and SQL APIs. I have built end-to-end MERN applications with automated resume parsing and clean JWT authentication.",
        applicantID: {
          user: seeker._id,
          role: "Job Seeker",
        },
        employerID: {
          user: employer._id,
          role: "Employer",
        },
        jobId: targetJob._id,
        resume: {
          public_id: null,
          url: seeker.resume?.url || `/uploads/resumes/${demoPdfFilename}`,
          parsed: { skills: seeker.resume?.parsedSkills || demoSkills },
        },
        fitScore: score,
        status: "Pending",
      });
    }
  }

  return { employer, seeker };
};
