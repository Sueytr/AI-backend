import { streamChatResponse } from "../services/gemini.service.js";
import { deriveTitle } from "../utils/title.js";
import * as conversations from "../repositories/conversation.repository.js";

const MAX_MESSAGE_LENGTH = 4000;

function toGeminiHistory(messages) {
  return messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
}

/**
 * Handles a chat turn. Persists the user's message, streams the model's
 * reply back to the client as newline-delimited JSON (NDJSON) events, and
 * persists the assembled reply once streaming completes.
 *
 * Event shapes written to the response stream, one JSON object per line:
 *   { type: "meta",  conversationId, title }   -- only when a new conversation was created
 *   { type: "chunk", text }                    -- a piece of the reply
 *   { type: "done",  conversationId, fullText } -- streaming finished successfully
 *   { type: "error", message }                  -- something went wrong mid-stream
 */
export async function handleChat(req, res, next) {
  const { message } = req.body;
  let { conversationId } = req.body;

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Message is required." });
  }

  const trimmedMessage = message.trim();
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({
      error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters).`,
    });
  }

  try {
    let conversation;
    let isNewConversation = false;

    if (conversationId) {
      conversation = conversations.getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found." });
      }
    } else {
      conversation = conversations.createConversation(deriveTitle(trimmedMessage));
      conversation.messages = [];
      conversationId = conversation.id;
      isNewConversation = true;
    }

    const history = toGeminiHistory(conversation.messages);
    conversations.addMessage(conversationId, "user", trimmedMessage);
    conversations.touchConversation(conversationId);

    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let clientDisconnected = false;
    res.on("close", () => {
      clientDisconnected = true;
    });

    const writeEvent = (payload) => {
      if (res.writableEnded || clientDisconnected) return;
      res.write(`${JSON.stringify(payload)}\n`);
    };

    if (isNewConversation) {
      writeEvent({ type: "meta", conversationId, title: conversation.title });
    }

    let fullText = "";
    try {
      for await (const piece of streamChatResponse(history, trimmedMessage)) {
        if (clientDisconnected) break; // e.g. the user clicked "Stop generating"
        fullText += piece;
        writeEvent({ type: "chunk", text: piece });
      }
    } catch (streamErr) {
      console.error("Gemini streaming error:", streamErr.message);
      // Keep whatever partial reply we did get so a reload doesn't lose it.
      if (fullText.trim()) {
        conversations.addMessage(conversationId, "model", fullText.trim());
        conversations.touchConversation(conversationId);
      }
      writeEvent({
        type: "error",
        message:
          "Something went wrong while talking to Gemini. Check your API key and try again.",
      });
      if (!res.writableEnded) res.end();
      return;
    }

    if (fullText.trim()) {
      const savedReply = fullText.trim();
      conversations.addMessage(conversationId, "model", savedReply);
      conversations.touchConversation(conversationId);
      writeEvent({ type: "done", conversationId, fullText: savedReply });
    } else if (!clientDisconnected) {
      const fallback = "I don't have a response for that — could you rephrase?";
      conversations.addMessage(conversationId, "model", fallback);
      conversations.touchConversation(conversationId);
      writeEvent({ type: "done", conversationId, fullText: fallback });
    }

    if (!res.writableEnded) res.end();
  } catch (err) {
    next(err);
  }
}
