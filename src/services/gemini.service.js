import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";

// Created lazily (on first use) rather than at import time, so we don't
// read process.env.GEMINI_API_KEY before dotenv.config() has run.
let ai;
function getClient() {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return ai;
}

const SYSTEM_INSTRUCTION =
  "You are a friendly, concise AI assistant embedded in a demo product. " +
  "Use Markdown (headings, lists, code fences) when it helps readability, " +
  "but keep answers focused and avoid unnecessary padding.";

/**
 * Streams the model's reply to `userMessage` as an async generator of text
 * chunks (deltas), given prior conversation `history` in Gemini's format:
 *   [{ role: "user" | "model", parts: [{ text: "..." }] }, ...]
 */
export async function* streamChatResponse(history, userMessage) {
  const chat = getClient().chats.create({
    model: env.GEMINI_MODEL,
    history,
    config: { systemInstruction: SYSTEM_INSTRUCTION },
  });

  const stream = await chat.sendMessageStream({ message: userMessage });
  for await (const chunk of stream) {
    if (chunk.text) yield chunk.text;
  }
}
