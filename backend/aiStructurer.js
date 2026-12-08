/**
 * aiStructurer.js
 * Uses Groq to turn parsed markdown into a coherent 10–15 slide plan.
 * Returns a structured JSON slide plan that pptxGenerator.js can consume.
 */

const Groq = require("groq-sdk");
const { audiences } = require("../frontend/public/deck-kit");


const SLIDE_TYPES = [
  "title",
  "agenda",
  "executive_summary",
  "section_intro",
  "content_bullets",
  "content_two_col",
  "data_chart",
  "data_table",
  "infographic_process",
  "infographic_comparison",
  "key_takeaways",
  "conclusion",
];

async function structureContent(parsed, rawMarkdown, options) {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  // Truncate raw markdown for AI to save tokens
  const truncated =
    rawMarkdown.length > 8000
      ? rawMarkdown.substring(0, 8000) + "\n...[content continues]"
      : rawMarkdown;

  const sectionSummary = parsed.sections
    .slice(0, 20)
    .map((s) => `- ${s.heading}`)
    .join("\n");

  const prompt = `You are a professional presentation designer. Analyze the following markdown research report and create a structured slide plan for a PowerPoint presentation.

MARKDOWN SECTIONS:
${sectionSummary}

FIRST 8000 CHARS OF CONTENT:
${truncated}

REQUIREMENTS:
1. ${options ? `Aim for ${options.count} slides for ${audiences[options.audience]}. Use fewer if the source is too short.` : "Generate 10–15 slides."}
2. Follow this flow: Title → Agenda → Executive Summary → Section content → Charts/Data → Conclusion/Key Takeaways
3. Each slide must have a clear single message
4. No walls of text — prefer bullets, data, visuals
5. Detect where charts are needed (numerical data present)
6. Keep body text concise: max 5 bullet points, each under 12 words
7. Preserve source facts and units. Never invent measurements, outcomes, or comparisons.
8. Use specific headlines drawn from the source. Merge repeated points and avoid promotional language.

Respond ONLY with a valid JSON object in this exact format:
{
  "title": "Main presentation title",
  "subtitle": "Subtitle or tagline",
  "slides": [
    {
      "type": "title",
      "title": "...",
      "subtitle": "..."
    },
    {
      "type": "agenda",
      "title": "Agenda",
      "items": ["Topic 1", "Topic 2", "Topic 3", "Topic 4", "Topic 5"]
    },
    {
      "type": "executive_summary",
      "title": "Executive Summary",
      "bullets": ["Key point 1", "Key point 2", "Key point 3", "Key point 4"]
    },
    {
      "type": "content_bullets",
      "title": "Slide Title",
      "subtitle": "Optional subtitle",
      "bullets": ["Point 1", "Point 2", "Point 3", "Point 4", "Point 5"]
    },
    {
      "type": "content_two_col",
      "title": "Slide Title",
      "left_heading": "Column A",
      "left_bullets": ["Point 1", "Point 2"],
      "right_heading": "Column B",
      "right_bullets": ["Point 1", "Point 2"]
    },
    {
      "type": "data_chart",
      "title": "Chart Title",
      "chart_type": "bar",
      "chart_title": "Chart label",
      "categories": ["Cat1", "Cat2", "Cat3"],
      "series": [{"name": "Series1", "values": [10, 20, 30]}],
      "insight": "One sentence takeaway from this data"
    },
    {
      "type": "data_table",
      "title": "Table Title",
      "headers": ["Col1", "Col2", "Col3"],
      "rows": [["A", "B", "C"], ["D", "E", "F"]],
      "insight": "Key takeaway"
    },
    {
      "type": "infographic_process",
      "title": "Process Title",
      "steps": [{"label": "Step 1", "description": "Short desc"}, {"label": "Step 2", "description": "Short desc"}]
    },
    {
      "type": "infographic_comparison",
      "title": "Comparison Title",
      "left_label": "Option A",
      "left_points": ["Pro 1", "Pro 2"],
      "right_label": "Option B",
      "right_points": ["Pro 1", "Pro 2"]
    },
    {
      "type": "key_takeaways",
      "title": "Key Takeaways",
      "bullets": ["Takeaway 1", "Takeaway 2", "Takeaway 3", "Takeaway 4"]
    },
    {
      "type": "conclusion",
      "title": "Conclusion",
      "main_message": "One powerful concluding statement",
      "bullets": ["Point 1", "Point 2", "Point 3"]
    }
  ]
}

Use only the slide types shown above. Include a mix of types — do NOT use only content_bullets.
When helpful, visualize exact numeric values from the source using a data_chart slide.
Make the slide plan tell a coherent STORY, not just list sections.`;

  const response = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_completion_tokens: 4000,
  });

  const raw = response.choices[0]?.message?.content || "";

  // Parse JSON — strip any markdown fences if present
  const clean = raw
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  let slideStructure;
  try {
    slideStructure = JSON.parse(clean);
  } catch (e) {
    console.error("AI JSON parse failed, using fallback structure");
    slideStructure = buildFallbackStructure(parsed);
  }

  // Validate and cap slide count
  if (!Array.isArray(slideStructure?.slides) || !slideStructure.slides.length) {
    slideStructure = buildFallbackStructure(parsed);
  }

  if (options) {
    if (slideStructure.slides.length > options.count) {
      const slides = slideStructure.slides;
      const closing = slides.at(-1);
      slideStructure.slides = ["key_takeaways", "conclusion"].includes(closing?.type)
        ? [...slides.slice(0, options.count - 1), closing]
        : slides.slice(0, options.count);
    }
    return slideStructure;
  }

  if (slideStructure.slides.length > 15) {
    slideStructure.slides = slideStructure.slides.slice(0, 15);
  }

  if (slideStructure.slides.length < 10) {
    // Pad with content slides from parsed sections
    const extra = parsed.sections
      .slice(0, 15 - slideStructure.slides.length)
      .map((s) => ({
        type: "content_bullets",
        title: s.heading,
        bullets: (s.bullets.length > 0 ? s.bullets : s.body)
          .slice(0, 5)
          .map((b) => truncateText(b, 80)),
      }));

    // Insert before the last slide (conclusion/key_takeaways)
    const last = slideStructure.slides.pop();
    slideStructure.slides.push(...extra);
    slideStructure.slides.push(last);
  }

  return slideStructure;
}

function buildFallbackStructure(parsed) {
  const slides = [
    {
      type: "title",
      title: parsed.title || "Research Report",
      subtitle: parsed.subtitle || "",
    },
    {
      type: "executive_summary",
      title: "Executive Summary",
      bullets: parsed.sections
        .slice(0, 4)
        .map((s) => s.heading),
    },
  ];

  parsed.sections.slice(0, 10).forEach((section) => {
    slides.push({
      type: "content_bullets",
      title: section.heading,
      bullets: (section.bullets.length > 0 ? section.bullets : section.body)
        .slice(0, 5)
        .map((b) => truncateText(b, 80)),
    });
  });

  slides.push({
    type: "key_takeaways",
    title: "Key Takeaways",
    bullets: parsed.sections
      .slice(-3)
      .map((s) => s.heading),
  });

  return { title: parsed.title || "Report", subtitle: "", slides };
}

function truncateText(text, maxLen) {
  if (!text) return "";
  return text.length > maxLen ? text.substring(0, maxLen - 3) + "..." : text;
}

module.exports = { structureContent };
