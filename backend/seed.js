import mongoose from "mongoose";
import { config } from "dotenv";
import { ensureDemoSetup } from "./utils/seedData.js";
import { Job } from "./models/jobSchema.js";

config();

const run = async () => {
  try {
    await mongoose.connect(process.env.DB_URL, { dbName: "Job_Portal" });
    console.log("Connected to MongoDB...");
    await ensureDemoSetup();
    const total = await Job.countDocuments();
    console.log(`Demo accounts & sample jobs ready! Total jobs in DB: ${total}`);
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
};

run();
