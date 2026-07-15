import { Router } from "express";
import { handleChat } from "../controllers/chat.controller.js";
import { chatLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/chat", chatLimiter, handleChat);

export default router;
