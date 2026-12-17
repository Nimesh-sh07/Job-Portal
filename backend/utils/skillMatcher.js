// Single source of truth for skill extraction, alias normalization, and fit-score calculation

export const SKILL_TAXONOMY = [
  "python", "javascript", "typescript", "java", "c++", "c#", "kotlin", "swift", "golang", "rust", "php",
  "react", "react native", "next.js", "vue", "angular", "html", "css", "tailwind", "bootstrap",
  "redux", "node.js", "express", "django", "flask", "fastapi", "spring boot",
  "mongodb", "mysql", "postgresql", "sql", "nosql", "redis", "firebase", "graphql", "rest api",
  "aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "github actions", "linux", "git", "github",
  "machine learning", "deep learning", "data science", "nlp", "natural language processing",
  "artificial intelligence", "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
  "power bi", "tableau", "excel", "salesforce",
  "flutter", "android", "ios", "expo", "jest", "cypress", "playwright",
  "photoshop", "illustrator", "figma", "ui/ux", "agile", "scrum", "project management", "financial analysis"
];

export const SKILL_ALIASES = {
  nodejs: "node.js",
  node: "node.js",
  expressjs: "express",
  "express.js": "express",
  nextjs: "next.js",
  reactjs: "react",
  "react.js": "react",
  reactnative: "react native",
  "tailwind css": "tailwind",
  tailwindcss: "tailwind",
  "rest apis": "rest api",
  restful: "rest api",
  "restful api": "rest api",
  postgres: "postgresql",
  mongo: "mongodb",
  "amazon web services": "aws",
  "google cloud": "gcp",
  "google cloud platform": "gcp",
  "microsoft azure": "azure",
  k8s: "kubernetes",
  ai: "artificial intelligence",
  ml: "machine learning",
  go: "golang",
  js: "javascript",
  ts: "typescript",
};

export const normalizeSkill = (raw) => {
  const clean = String(raw || "").toLowerCase().trim();
  if (!clean) return "";
  return SKILL_ALIASES[clean] || clean;
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Extract canonical skills from free text using whole-token boundaries
 * so substrings like "ai" inside "email" or "go" inside "mongodb" never false-match.
 */
export const extractSkillsFromText = (text) => {
  if (!text || typeof text !== "string") return [];
  const textLower = text.toLowerCase();
  const matched = new Set();

  for (const kw of SKILL_TAXONOMY) {
    const pattern = new RegExp(`(?<![a-z0-9+#.])${escapeRegex(kw)}(?![a-z0-9+#])`, "i");
    if (pattern.test(textLower)) {
      matched.add(kw);
    }
  }

  // Also check safe multi-character aliases in lowercase text
  const safeLowerAliases = ["nodejs", "expressjs", "nextjs", "reactjs", "tailwindcss", "tailwind css", "rest apis", "postgres"];
  for (const alias of safeLowerAliases) {
    const pattern = new RegExp(`(?<![a-z0-9+#.])${escapeRegex(alias)}(?![a-z0-9+#])`, "i");
    if (pattern.test(textLower)) {
      matched.add(normalizeSkill(alias));
    }
  }

  // Case-sensitive checks for short uppercase acronyms/languages ("Go", "AI", "ML")
  if (/\bGo\b/.test(text)) matched.add("golang");
  if (/\bAI\b/.test(text)) matched.add("artificial intelligence");
  if (/\bML\b/.test(text)) matched.add("machine learning");

  return Array.from(matched).sort();
};

/**
 * Normalize an array or comma-separated string of skills into deduplicated canonical form.
 */
export const normalizeSkillList = (skillsInput) => {
  const arr = Array.isArray(skillsInput)
    ? skillsInput
    : typeof skillsInput === "string"
    ? skillsInput.split(",")
    : [];

  const normalized = new Set();
  for (const item of arr) {
    const norm = normalizeSkill(item);
    if (norm) normalized.add(norm);
  }
  return Array.from(normalized);
};

/**
 * Single unified fit-score formula used across both /resume/match-profile-resume
 * and /application/post:
 *   score = round((matchedRequiredSkills / totalRequiredSkills) * 100)
 */
export const computeMatchDetails = (resumeSkills = [], jobSkills = []) => {
  const normResumeSet = new Set(normalizeSkillList(resumeSkills));
  const normJobSkills = normalizeSkillList(jobSkills);

  if (normJobSkills.length === 0 || normResumeSet.size === 0) {
    return {
      score: 0,
      matchedSkills: [],
      missingSkills: normJobSkills,
    };
  }

  const matchedSkills = [];
  const missingSkills = [];

  for (const reqSkill of normJobSkills) {
    if (normResumeSet.has(reqSkill)) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const score = Math.round((matchedSkills.length / normJobSkills.length) * 100);
  return {
    score,
    matchedSkills,
    missingSkills,
  };
};
