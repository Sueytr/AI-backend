import { randomUUID } from "node:crypto";
import { db } from "../db/database.js";

const insertConversation = db.prepare(
  `INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)`
);
const touchConversationStmt = db.prepare(
  `UPDATE conversations SET updated_at = ? WHERE id = ?`
);
const renameConversationStmt = db.prepare(
  `UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?`
);
const deleteConversationStmt = db.prepare(`DELETE FROM conversations WHERE id = ?`);
const findConversationStmt = db.prepare(`SELECT * FROM conversations WHERE id = ?`);
const listConversationsStmt = db.prepare(
  `SELECT * FROM conversations ORDER BY updated_at DESC`
);
const lastMessageStmt = db.prepare(
  `SELECT text, role FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1`
);
const messagesForConversationStmt = db.prepare(
  `SELECT id, role, text, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC`
);
const insertMessageStmt = db.prepare(
  `INSERT INTO messages (conversation_id, role, text, created_at) VALUES (?, ?, ?, ?)`
);

function toConversationDTO(row) {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toMessageDTO(row) {
  return {
    id: row.id,
    role: row.role,
    text: row.text,
    createdAt: row.created_at,
  };
}

export function conversationExists(id) {
  return !!findConversationStmt.get(id);
}

export function createConversation(title) {
  const id = randomUUID();
  const now = Date.now();
  insertConversation.run(id, title, now, now);
  return toConversationDTO(findConversationStmt.get(id));
}

export function touchConversation(id, timestamp = Date.now()) {
  touchConversationStmt.run(timestamp, id);
}

export function renameConversation(id, title) {
  renameConversationStmt.run(title, Date.now(), id);
  return toConversationDTO(findConversationStmt.get(id));
}

export function deleteConversation(id) {
  deleteConversationStmt.run(id);
}

export function listConversations() {
  return listConversationsStmt.all().map((row) => {
    const last = lastMessageStmt.get(row.id);
    return {
      ...toConversationDTO(row),
      preview: last ? last.text.slice(0, 120) : "",
    };
  });
}

export function getConversation(id) {
  const row = findConversationStmt.get(id);
  if (!row) return null;
  const messages = messagesForConversationStmt.all(id).map(toMessageDTO);
  return { ...toConversationDTO(row), messages };
}

export function addMessage(conversationId, role, text) {
  const now = Date.now();
  const info = insertMessageStmt.run(conversationId, role, text, now);
  return { id: info.lastInsertRowid, role, text, createdAt: now };
}
