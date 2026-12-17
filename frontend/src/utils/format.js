const SKILL_DISPLAY_MAP = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  java: "Java",
  "c++": "C++",
  "c#": "C#",
  kotlin: "Kotlin",
  swift: "Swift",
  golang: "Go",
  rust: "Rust",
  php: "PHP",
  react: "React",
  "react native": "React Native",
  "next.js": "Next.js",
  vue: "Vue.js",
  angular: "Angular",
  html: "HTML",
  css: "CSS",
  tailwind: "Tailwind",
  bootstrap: "Bootstrap",
  redux: "Redux",
  "node.js": "Node.js",
  express: "Express",
  django: "Django",
  flask: "Flask",
  fastapi: "FastAPI",
  "spring boot": "Spring Boot",
  mongodb: "MongoDB",
  mysql: "MySQL",
  postgresql: "PostgreSQL",
  sql: "SQL",
  nosql: "NoSQL",
  redis: "Redis",
  firebase: "Firebase",
  graphql: "GraphQL",
  "rest api": "REST API",
  aws: "AWS",
  azure: "Azure",
  gcp: "GCP",
  docker: "Docker",
  kubernetes: "Kubernetes",
  "ci/cd": "CI/CD",
  "github actions": "GitHub Actions",
  linux: "Linux",
  git: "Git",
  github: "GitHub",
  "machine learning": "Machine Learning",
  "deep learning": "Deep Learning",
  "data science": "Data Science",
  nlp: "NLP",
  "natural language processing": "NLP",
  "artificial intelligence": "AI",
  tensorflow: "TensorFlow",
  pytorch: "PyTorch",
  "scikit-learn": "Scikit-learn",
  pandas: "Pandas",
  numpy: "NumPy",
  "power bi": "Power BI",
  tableau: "Tableau",
  excel: "Excel",
  salesforce: "Salesforce",
  flutter: "Flutter",
  android: "Android",
  ios: "iOS",
  expo: "Expo",
  jest: "Jest",
  cypress: "Cypress",
  playwright: "Playwright",
  photoshop: "Photoshop",
  illustrator: "Illustrator",
  figma: "Figma",
  "ui/ux": "UI/UX",
  agile: "Agile",
  scrum: "Scrum",
  "project management": "Project Mgmt",
  "financial analysis": "Financial Analysis",
};

export const formatSkill = (raw) => {
  const key = String(raw || "").toLowerCase().trim();
  if (!key) return "";
  if (SKILL_DISPLAY_MAP[key]) return SKILL_DISPLAY_MAP[key];
  return key
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
};

export const formatSalary = (job) => {
  if (!job) return "Negotiable";
  if (job.fixedSalary) {
    return `₹${Number(job.fixedSalary).toLocaleString("en-IN")}`;
  }
  if (job.salaryFrom && job.salaryTo) {
    return `₹${Number(job.salaryFrom).toLocaleString("en-IN")} – ₹${Number(
      job.salaryTo
    ).toLocaleString("en-IN")}`;
  }
  return "Negotiable";
};

export const extractResumeFilename = (url) => {
  if (!url) return "";
  try {
    const clean = url.split("?")[0];
    const base = clean.split("/").pop() || "resume.pdf";
    return base.replace(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
      ""
    );
  } catch {
    return "resume.pdf";
  }
};

export const DEMO_EMAILS = new Set([
  "seeker@careerconnect.demo",
  "employer@careerconnect.demo",
]);

export const isDemoUser = (user) =>
  Boolean(user?.email && DEMO_EMAILS.has(String(user.email).toLowerCase()));
