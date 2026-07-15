import rateLimit from "express-rate-limit";

// General API traffic (conversation list/CRUD, etc.)
export const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down and try again shortly." },
});

// Chat calls hit the Gemini API and are more expensive, so they get a
// tighter limit than general CRUD traffic.
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "You're sending messages too quickly. Please wait a moment and try again.",
  },
});
