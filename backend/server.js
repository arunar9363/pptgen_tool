require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const { generatePPTX } = require("./pptxGenerator");
const { parseMarkdown } = require("./markdownParser");
const { structureContent } = require("./aiStructurer");
const { normalizeDeck } = require("./studioDeck");
const { createMarkdownDeck } = require("./markdownDeck");
const { generateStudioPPTX } = require("./studioPptx");
const { audiences, slideCounts, themes } = require("../frontend/public/deck-kit");

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_MARKDOWN_BYTES = 5 * 1024 * 1024;

// Multer — in-memory storage, max 5MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MARKDOWN_BYTES + 1 },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "text/markdown" ||
      file.mimetype === "text/plain" ||
      file.originalname.endsWith(".md")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only .md files are allowed"), false);
    }
  },
});

app.use(cors());
app.use(express.json({ limit: "5mb" }));

// Serve frontend from /public
app.use(express.static(path.join(__dirname, "../frontend/public")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "PPT-Gen tool is running" });
});

function sendPresentation(res, buffer, deck, filename) {
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("X-Slide-Count", deck.slides.length);
  res.setHeader("X-Title", encodeURIComponent(deck.title || "Presentation"));
  return res.send(buffer);
}

app.post("/api/plan", upload.single("mdFile"), async (req, res) => {
  const { audience = "general", count: requestedCount = 10 } = req.body || {};
  const markdown = req.file ? req.file.buffer.toString("utf8") : req.body?.markdown;
  const count = req.file ? Number(requestedCount) : requestedCount;
  if (typeof markdown !== "string" || !markdown.trim()) {
    return res.status(400).json({ error: "Add Markdown before building slides." });
  }
  if (Buffer.byteLength(markdown, "utf8") > MAX_MARKDOWN_BYTES) {
    return res.status(413).json({ error: "The Markdown exceeds the 5 MB file limit." });
  }
  if (!Object.hasOwn(audiences, audience) || !slideCounts.includes(count)) {
    return res.status(400).json({ error: "Choose a supported audience and slide count." });
  }

  try {
    if (req.file) {
      const sourceName = typeof req.body.sourceName === "string" ? req.body.sourceName : req.file.originalname;
      const plan = createMarkdownDeck(markdown, sourceName, count, audience);
      if (plan?.tooLong) return res.status(422).json({ error: "This Markdown needs more than 30 slides. Split it into smaller files and build each part." });
      const deck = normalizeDeck(plan);
      if (!deck) return res.status(400).json({ error: "This file has no Markdown text or tables to turn into slides." });
      return res.json(deck);
    }
    const plan = await structureContent(parseMarkdown(markdown), markdown, { audience, count });
    const deck = normalizeDeck(plan);
    if (!deck) return res.status(502).json({ error: "No usable slides were returned. Try building again." });
    return res.json(deck);
  } catch (error) {
    console.error("Slide planning error:", error.message);
    return res.status(502).json({ error: "Slide planning is unavailable. Try again in a moment." });
  }
});

app.post("/api/export", async (req, res) => {
  const { deck, theme = "editorial" } = req.body || {};
  const presentation = normalizeDeck(deck);
  if (!presentation || !Object.hasOwn(themes, theme)) {
    return res.status(400).json({ error: "Choose a theme and add at least one slide." });
  }

  try {
    const buffer = await generateStudioPPTX(presentation, themes[theme]);
    return sendPresentation(res, buffer, presentation, "PPT-Gen-tool.pptx");
  } catch (error) {
    console.error("PPTX export error:", error.message);
    return res.status(500).json({ error: "PowerPoint export failed. Try exporting again." });
  }
});

// Main generation endpoint — accepts file upload OR raw markdown text
app.post("/api/generate", upload.single("mdFile"), async (req, res) => {
  try {
    let markdownContent = "";

    if (req.file) {
      // File upload path
      markdownContent = req.file.buffer.toString("utf-8");
    } else if (req.body.markdown) {
      // Raw text path (paste into textarea)
      markdownContent = req.body.markdown;
    } else {
      return res.status(400).json({ error: "No markdown content provided" });
    }

    if (!markdownContent.trim()) {
      return res.status(400).json({ error: "Markdown content is empty" });
    }

    if (Buffer.byteLength(markdownContent, "utf8") > MAX_MARKDOWN_BYTES) {
      return res
        .status(400)
        .json({ error: "Markdown file exceeds 5MB limit" });
    }

    // Step 1: Parse markdown into structured sections
    const parsed = parseMarkdown(markdownContent);

    // Step 2: Use AI to create a coherent storyline + slide plan (10–15 slides)
    const slideStructure = await structureContent(parsed, markdownContent);

    // Step 3: Generate the PPTX
    const pptxBuffer = await generatePPTX(slideStructure);

    // Return the file
    return sendPresentation(res, pptxBuffer, slideStructure, `PPT-Gen-tool_${Date.now()}.pptx`);
  } catch (err) {
    console.error("Generation error:", err);
    res.status(500).json({
      error: "Failed to generate PPTX",
      details: err.message,
    });
  }
});

// Catch-all: return frontend for any non-API route
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/public/index.html"));
});

app.listen(PORT, () => {
  console.log(`✅ PPT-Gen tool running on port ${PORT}`);
});
