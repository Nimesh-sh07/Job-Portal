import express from "express";
import {
  deleteJob,
  getAllJobs,
  getMyJobs,
  getSingleJob,
  postJob,
  updateJob,
  saveJob,
  unsaveJob,
  getSavedJobs,
} from "../controllers/jobController.js";
import { isAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// Public
router.get("/getall", getAllJobs);

// Protected
router.post("/post", isAuthenticated, postJob);
router.get("/getmyjobs", isAuthenticated, getMyJobs);
router.put("/update/:id", isAuthenticated, updateJob);
router.delete("/delete/:id", isAuthenticated, deleteJob);

// Saved Jobs
router.get("/saved", isAuthenticated, getSavedJobs);
router.post("/save/:id", isAuthenticated, saveJob);
router.delete("/unsave/:id", isAuthenticated, unsaveJob);

// Get single job (public)
router.get("/:id", getSingleJob);

export default router;
