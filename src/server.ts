import express from "express";
import path from "path";
import { generatePronounceable } from "./engine";

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// ── API routes ──────────────────────────────────────────────────────────────

/**
 * POST /api/generate
 * Body: { "letters": "abc" }
 * Returns pronounceable permutations of the given letters.
 */
app.post("/api/generate", (req, res) => {
  const { letters } = req.body as { letters?: string };

  if (!letters || typeof letters !== "string") {
    return res.status(400).json({ error: "Please provide a 'letters' string." });
  }

  const clean = letters.toLowerCase().replace(/[^a-z]/g, "");

  if (clean.length === 0) {
    return res.status(400).json({ error: "No valid letters (a-z) provided." });
  }

  if (clean.length > 10) {
    return res.status(400).json({
      error: `Input too long (${clean.length} letters). Max 10 to keep response times reasonable.`,
    });
  }

  const result = generatePronounceable(clean);

  return res.json({
    input: clean,
    count: result.words.length,
    totalChecked: result.totalChecked,
    capped: result.capped,
    words: result.words,
  });
});

// ── Fallback: serve index.html for any non-API route ────────────────────────
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

// ── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🔤 Anagramist running at http://localhost:${PORT}`);
});
