import express from "express";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import dbConnection from "./database/dbConnection.js";
import jobRouter from "./routes/jobRoutes.js";
import userRouter from "./routes/userRoutes.js";
import applicationRouter from "./routes/applicationRoutes.js";
import resumeRouter from "./routes/resumeRoutes.js";
import { config } from "dotenv";
import cors from "cors";
import { errorMiddleware } from "./middlewares/error.js";
import cookieParser from "cookie-parser";
import fileUpload from "express-fileupload";
import { isAuthenticated } from "./middlewares/auth.js";

const app = express();
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Required when deployed behind reverse proxies (Render, Railway, Fly.io, Nginx)
app.set("trust proxy", 1);

// Normalize allowed origins (supports comma-separated list & strips trailing slashes)
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    methods: ["GET", "POST", "DELETE", "PUT", "OPTIONS"],
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check for hosting platforms
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    env: process.env.NODE_ENV || "development",
  });
});

// Avatars are public profile pictures; resumes remain protected behind authentication.
app.use("/uploads/avatars", express.static(path.join(__dirname, "uploads", "avatars")));
app.use("/uploads", isAuthenticated, express.static(path.join(__dirname, "uploads")));

// Enable file uploads with 5MB limit
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: os.tmpdir(),
    limits: { fileSize: 5 * 1024 * 1024 },
    abortOnLimit: false,
  })
);

// API Routes
app.use("/api/v1/user", userRouter);
app.use("/api/v1/job", jobRouter);
app.use("/api/v1/application", applicationRouter);
app.use("/api/v1/resume", resumeRouter);

// JSON 404 handler for unmatched API paths
app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// DB Connection
dbConnection();

// Error Middleware
app.use(errorMiddleware);

export default app;
