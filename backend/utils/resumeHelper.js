import fs from "fs";
import path from "path";
import zlib from "zlib";
import axios from "axios";
import FormData from "form-data";
import { v4 as uuidv4 } from "uuid";
import cloudinary from "cloudinary";
import { extractSkillsFromText, normalizeSkillList } from "./skillMatcher.js";

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_RESUME_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const ALLOWED_RESUME_EXTS = [".pdf", ".docx", ".jpg", ".jpeg", ".png", ".webp"];

export const isValidResumeFile = (file) => {
  if (!file) return false;
  const ext = path.extname(file.name || "").toLowerCase();
  return ALLOWED_RESUME_MIMES.includes(file.mimetype) || ALLOWED_RESUME_EXTS.includes(ext);
};

export const isWithinFileSizeLimit = (file, maxBytes = MAX_UPLOAD_SIZE_BYTES) => {
  if (!file) return false;
  if (file.truncated) return false;
  return typeof file.size !== "number" || file.size <= maxBytes;
};

export const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(
    CLOUDINARY_CLOUD_NAME &&
      CLOUDINARY_API_KEY &&
      CLOUDINARY_API_SECRET &&
      !CLOUDINARY_CLOUD_NAME.startsWith("<")
  );
};

/**
 * Built-in DOCX XML text extractor using the ZIP Central Directory
 * (handles Word / Google Docs archives with data descriptors where local header
 * compressedSize is 0), extracting document.xml plus headers/footers.
 */
export function extractTextFromDocxBuffer(buf) {
  try {
    if (!Buffer.isBuffer(buf) || buf.length < 22) return "";

    const searchStart = Math.max(0, buf.length - 65557);
    let eocdOffset = -1;
    for (let i = buf.length - 22; i >= searchStart; i--) {
      if (buf.readUInt32LE(i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) return "";

    const totalEntries = buf.readUInt16LE(eocdOffset + 10);
    const cdOffset = buf.readUInt32LE(eocdOffset + 16);
    if (cdOffset + 46 > buf.length) return "";

    const texts = [];
    let ptr = cdOffset;
    for (let i = 0; i < totalEntries && ptr + 46 <= buf.length; i++) {
      if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
      const compression = buf.readUInt16LE(ptr + 10);
      const compressedSize = buf.readUInt32LE(ptr + 20);
      const fileNameLen = buf.readUInt16LE(ptr + 28);
      const extraLen = buf.readUInt16LE(ptr + 30);
      const commentLen = buf.readUInt16LE(ptr + 32);
      const localHeaderOffset = buf.readUInt32LE(ptr + 42);
      const fileName = buf.toString("utf8", ptr + 46, ptr + 46 + fileNameLen);
      ptr += 46 + fileNameLen + extraLen + commentLen;

      if (
        fileName === "word/document.xml" ||
        /^word\/(header|footer)\d*\.xml$/i.test(fileName)
      ) {
        if (localHeaderOffset + 30 > buf.length) continue;
        if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;
        const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
        const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        const dataEnd = dataStart + compressedSize;
        if (dataEnd > buf.length || compressedSize === 0) continue;

        const rawData = buf.subarray(dataStart, dataEnd);
        const xmlBuf = compression === 8 ? zlib.inflateRawSync(rawData) : rawData;
        const xmlStr = xmlBuf.toString("utf8");
        const clean = xmlStr.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        if (clean) texts.push(clean);
      }
    }
    return texts.join(" ").trim();
  } catch {
    return "";
  }
}

/**
 * Lightweight built-in PDF text fallback (reads uncompressed/flate text objects)
 * when FastAPI parser is unavailable.
 */
export function extractTextFromPdfBufferFallback(buf) {
  try {
    const latin = buf.toString("latin1");
    let collected = "";
    const collectFromText = (str) => {
      const tjMatches = str.match(/\(([^()\\]{1,240})\)\s*Tj/g) || [];
      for (const m of tjMatches) {
        collected += " " + m.replace(/^\(|\)\s*Tj$/g, "");
      }
      const tjArrays = str.match(/\[([\s\S]{1,400}?)\]\s*TJ/g) || [];
      for (const arr of tjArrays) {
        const parts = arr.match(/\(([^()\\]{1,160})\)/g) || [];
        for (const p of parts) {
          collected += p.slice(1, -1);
        }
        collected += " ";
      }
    };

    collectFromText(latin);

    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    while ((match = streamRegex.exec(latin)) !== null) {
      try {
        const inflated = zlib.inflateSync(Buffer.from(match[1], "latin1")).toString("latin1");
        collectFromText(inflated);
      } catch {
        // ignore non-flate stream
      }
    }
    return collected.replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

/**
 * Extracts skills from a resume file path by calling the FastAPI microservice first,
 * with an automatic built-in Node.js fallback if FastAPI is offline.
 */
export const extractSkillsFromResumeFile = async (filePath, originalName = "") => {
  if (!filePath || !fs.existsSync(filePath)) {
    return [];
  }

  const filename = originalName || path.basename(filePath);
  const parserUrl = process.env.RESUME_PARSER_URL || "http://localhost:8000/upload-resume/";

  try {
    const form = new FormData();
    form.append("file", fs.createReadStream(filePath), filename);
    const parserRes = await axios.post(parserUrl, form, {
      headers: form.getHeaders(),
      timeout: 8000,
    });

    if (parserRes?.data?.success && Array.isArray(parserRes?.data?.data?.skills)) {
      return normalizeSkillList(parserRes.data.data.skills);
    }
  } catch (err) {
    console.warn("FastAPI parser unavailable, using built-in Node fallback:", err.message);
  }

  try {
    const ext = path.extname(filename).toLowerCase();
    const buf = fs.readFileSync(filePath);
    let text = "";
    if (ext === ".docx") {
      text = extractTextFromDocxBuffer(buf);
    } else if (ext === ".pdf") {
      text = extractTextFromPdfBufferFallback(buf);
    }
    return extractSkillsFromText(text);
  } catch {
    return [];
  }
};

/**
 * Stores a resume in Cloudinary (if configured) or local uploads/resumes/ folder,
 * extracts its skills, and returns { public_id, url, parsedSkills }.
 */
export const processAndStoreResume = async (file, existingPublicId = null) => {
  if (!isWithinFileSizeLimit(file)) {
    throw new Error("Resume file size cannot exceed 5MB.");
  }

  const resumeStorageDir = path.join(process.cwd(), "uploads", "resumes");
  if (!fs.existsSync(resumeStorageDir)) {
    fs.mkdirSync(resumeStorageDir, { recursive: true });
  }

  const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, "_");
  const filename = `${uuidv4()}-${safeName}`;
  const localFilepath = path.join(resumeStorageDir, filename);

  await file.mv(localFilepath);

  const parsedSkills = await extractSkillsFromResumeFile(localFilepath, file.name);

  if (isCloudinaryConfigured()) {
    try {
      if (existingPublicId) {
        await cloudinary.v2.uploader
          .destroy(existingPublicId, { resource_type: "raw" })
          .catch(() => {});
      }
      const cloudRes = await cloudinary.v2.uploader.upload(localFilepath, {
        folder: "resumes",
        resource_type: "auto",
      });
      try {
        fs.unlinkSync(localFilepath);
      } catch {
        // ignore cleanup error
      }
      return {
        public_id: cloudRes.public_id,
        url: cloudRes.secure_url,
        parsedSkills,
      };
    } catch (cloudErr) {
      console.warn("Cloudinary resume upload failed, keeping local file:", cloudErr.message);
    }
  }

  return {
    public_id: null,
    url: `/uploads/resumes/${filename}`,
    parsedSkills,
  };
};

/**
 * Stores a user profile avatar in Cloudinary (if configured) or local uploads/avatars/
 * so profile images work both locally and in production.
 */
export const processAndStoreAvatar = async (file, existingPublicId = null) => {
  const allowedImageFormats = ["image/jpeg", "image/png", "image/webp"];
  if (!file || !allowedImageFormats.includes(file.mimetype)) {
    throw new Error("Invalid profile picture format. Please upload PNG, JPEG, or WEBP.");
  }
  if (!isWithinFileSizeLimit(file)) {
    throw new Error("Profile picture size cannot exceed 5MB.");
  }

  if (isCloudinaryConfigured()) {
    if (existingPublicId) {
      await cloudinary.v2.uploader.destroy(existingPublicId).catch(() => {});
    }
    const avatarUpload = await cloudinary.v2.uploader.upload(file.tempFilePath, {
      folder: "profilePictures",
    });
    return {
      public_id: avatarUpload.public_id,
      url: avatarUpload.secure_url,
    };
  }

  const avatarDir = path.join(process.cwd(), "uploads", "avatars");
  if (!fs.existsSync(avatarDir)) {
    fs.mkdirSync(avatarDir, { recursive: true });
  }
  const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, "_");
  const filename = `${uuidv4()}-${safeName}`;
  const localPath = path.join(avatarDir, filename);
  await file.mv(localPath);

  return {
    public_id: null,
    url: `/uploads/avatars/${filename}`,
  };
};
