require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const { generatePPTX } = require("./pptxGenerator");
const { parseMarkdown } = require("./markdownParser");
const { structureContent } = require("./aiStructurer");

const app = express();
const PORT = process.env.PORT || 3000;

// Multer — in-memory storage, max 5MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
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
  res.json({ status: "ok", message: "Code EZ PPTX Generator is running" });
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

    if (Buffer.byteLength(markdownContent, "utf8") > 5 * 1024 * 1024) {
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
    const filename = `CodeEZ_${Date.now()}.pptx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("X-Slide-Count", slideStructure.slides.length);
    res.setHeader("X-Title", encodeURIComponent(slideStructure.title || "Presentation"));
    res.send(pptxBuffer);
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
  console.log(`✅ Code EZ PPTX Server running on port ${PORT}`);
});
