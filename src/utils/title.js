const MAX_TITLE_LENGTH = 48;

/**
 * Derives a short, human-readable conversation title from the user's
 * first message. Falls back to "New chat" for empty input. Breaks on a
 * word boundary rather than mid-word when truncating.
 */
export function deriveTitle(message) {
  const cleaned = message.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New chat";
  if (cleaned.length <= MAX_TITLE_LENGTH) return cleaned;

  const truncated = cleaned.slice(0, MAX_TITLE_LENGTH);
  const lastSpace = truncated.lastIndexOf(" ");
  const safeCut = lastSpace > 20 ? truncated.slice(0, lastSpace) : truncated;
  return `${safeCut.trim()}…`;
}
