export function notFoundHandler(req, res) {
  res.status(404).json({ error: "Not found." });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err);

  if (res.headersSent) {
    // Streaming response had already started; nothing more we can send.
    return res.end();
  }

  const status = err.status || 500;
  const message =
    status < 500 ? err.message : "Something went wrong on our end. Please try again.";

  res.status(status).json({ error: message });
}
