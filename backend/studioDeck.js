const { slideLabels } = require("../frontend/public/deck-kit");

function cleanText(value, limit = 240) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function take(value, limit) {
  return Array.isArray(value) ? value.slice(0, limit) : [];
}

function cleanList(value, limit = 6) {
  return take(value, limit).map((item) => cleanText(item)).filter(Boolean);
}

function cleanCell(value) {
  return typeof value === "number" ? String(value) : cleanText(value);
}

function normalizeSlide(slide) {
  if (!slide || !Object.hasOwn(slideLabels, slide.type)) return null;

  const normalized = {
    type: slide.type,
    title: cleanText(slide.title, 160) || "Untitled slide",
    subtitle: cleanText(slide.subtitle),
    notes: cleanText(slide.notes, 4000),
  };

  switch (slide.type) {
    case "agenda":
      return { ...normalized, items: cleanList(slide.items) };
    case "content_two_col":
      return {
        ...normalized,
        left_heading: cleanText(slide.left_heading),
        right_heading: cleanText(slide.right_heading),
        left_bullets: cleanList(slide.left_bullets, 4),
        right_bullets: cleanList(slide.right_bullets, 4),
      };
    case "infographic_comparison":
      return {
        ...normalized,
        left_label: cleanText(slide.left_label),
        right_label: cleanText(slide.right_label),
        left_points: cleanList(slide.left_points, 4),
        right_points: cleanList(slide.right_points, 4),
      };
    case "infographic_process":
      return {
        ...normalized,
        steps: take(slide.steps, 5).map((step) => ({
          label: cleanText(step?.label, 100),
          description: cleanText(step?.description),
        })),
      };
    case "data_table":
      return {
        ...normalized,
        headers: take(slide.headers, 6).map(cleanCell),
        rows: take(slide.rows, 7).map((row) => take(row, 6).map(cleanCell)),
        insight: cleanText(slide.insight),
      };
    case "data_chart": {
      const categories = take(slide.categories, 12).map(cleanCell);
      const series = take(slide.series, 4).map((entry) => ({
        name: cleanText(entry?.name, 64) || "Series",
        values: take(entry?.values, categories.length).map((value) => {
          if (typeof value === "string" && value.trim()) return Number(value);
          return value;
        }),
      })).filter((entry) => entry.values.length === categories.length && entry.values.every(Number.isFinite));
      return { ...normalized, categories, series, insight: cleanText(slide.insight) };
    }
    default:
      return {
        ...normalized,
        bullets: cleanList(slide.bullets),
        main_message: cleanText(slide.main_message),
      };
  }
}

function normalizeDeck(deck) {
  const slides = take(deck?.slides, 30).map(normalizeSlide).filter(Boolean);
  if (!slides.length) return null;
  return {
    title: cleanText(deck.title, 160) || slides[0].title,
    subtitle: cleanText(deck.subtitle),
    slides,
  };
}

module.exports = { normalizeDeck };
