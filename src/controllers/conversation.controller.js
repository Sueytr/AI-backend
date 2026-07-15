import * as conversations from "../repositories/conversation.repository.js";

const MAX_TITLE_LENGTH = 80;

export function listConversations(req, res) {
  res.json(conversations.listConversations());
}

export function createConversation(req, res) {
  const conversation = conversations.createConversation("New chat");
  res.status(201).json({ ...conversation, messages: [] });
}

export function getConversationById(req, res) {
  const conversation = conversations.getConversation(req.params.id);
  if (!conversation) {
    return res.status(404).json({ error: "Conversation not found." });
  }
  res.json(conversation);
}

export function renameConversation(req, res) {
  const { title } = req.body;
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Title is required." });
  }
  if (!conversations.conversationExists(req.params.id)) {
    return res.status(404).json({ error: "Conversation not found." });
  }
  const updated = conversations.renameConversation(
    req.params.id,
    title.trim().slice(0, MAX_TITLE_LENGTH)
  );
  res.json(updated);
}

export function deleteConversation(req, res) {
  if (!conversations.conversationExists(req.params.id)) {
    return res.status(404).json({ error: "Conversation not found." });
  }
  conversations.deleteConversation(req.params.id);
  res.status(204).end();
}
