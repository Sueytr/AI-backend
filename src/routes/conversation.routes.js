import { Router } from "express";
import {
  listConversations,
  createConversation,
  getConversationById,
  renameConversation,
  deleteConversation,
} from "../controllers/conversation.controller.js";

const router = Router();

router.get("/conversations", listConversations);
router.post("/conversations", createConversation);
router.get("/conversations/:id", getConversationById);
router.patch("/conversations/:id", renameConversation);
router.delete("/conversations/:id", deleteConversation);

export default router;
