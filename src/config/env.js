import dotenv from "dotenv";

// Loading .env here, as the very first thing this module does, and
// importing this module first (before any other local files) in app.js
// guarantees env vars are set before anything else in the app runs.
dotenv.config();

const required = ["GEMINI_API_KEY"];
const missing = required.filter((key) => !process.env[key]);

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  DB_PATH: process.env.DB_PATH || "./data/chat.db",
  isProduction: (process.env.NODE_ENV || "development") === "production",
};

export const envIssues = missing;
