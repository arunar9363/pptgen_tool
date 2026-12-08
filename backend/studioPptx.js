const PptxGenJS = require("pptxgenjs");
const { accentInk, contentGroups, fitSlideText, slideLabels, slideTextStyles, slideWidth, slideMargin } = require("../frontend/public/deck-kit");

const WIDTH = slideWidth;
const HEIGHT = 7.5;
const MARGIN = slideMargin;
const BODY_WIDTH = WIDTH - 2 * MARGIN;

function text(slide, value, x, y, w, h, options = {}) {
  if (!value) return;
  slide.addText(value, {
    x, y, w, h, margin: 0, fontFace: "Aptos", fontSize: 16,
    valign: "mid", fit: "shrink", breakLine: false, ...options,
  });
}

function rect(slide, x, y, w, h, color) {
  slide.addShape("rect", { x, y, w, h, fill: { color }, line: { color, transparency: 100 } });
}

function fittedText(slide, value, y, style, options) {
  if (!value) return;
  const fitted = fitSlideText(value, style);
  text(slide, fitted.text, MARGIN, y, style.width, style.height, {
    fit: "none", wrap: false, fontSize: fitted.fontSize, lineSpacing: fitted.lineSpacing, ...options,
  });
}

function cover(slide, item, theme) {
  rect(slide, 8.66, 0, WIDTH - 8.66, HEIGHT, theme.accent);
  [4.13, 3.49, 2.85, 2.21, 1.57, 0.93].forEach((size) => {
    slide.addShape("ellipse", {
      x: 10.99 - size / 2, y: 3.75 - size / 2, w: size, h: size,
      line: { color: accentInk, transparency: 40, width: 0.7 },
      fill: { color: theme.accent, transparency: 100 },
    });
  });
  fittedText(slide, item.title, 1.35, slideTextStyles.coverTitle, {
    color: theme.ink, fontFace: theme.font, valign: "bottom",
  });
  fittedText(slide, item.subtitle, 5.12, slideTextStyles.coverSubtitle, { color: theme.muted, valign: "top" });
}

function groupContent(slide, item, theme) {
  const groups = contentGroups(item);
  const single = groups.length === 1;
  const groupWidth = single ? BODY_WIDTH : (BODY_WIDTH - (groups.length - 1) * 0.24) / Math.max(1, groups.length);
  groups.forEach(([heading, values], index) => {
    const x = MARGIN + index * (groupWidth + 0.24);
    let y = 2.32;
    if (heading) {
      text(slide, heading, x, y, groupWidth, 0.53, { bold: true, color: theme.ink });
      y += 0.72;
    }
    const items = values || [];
    const step = Math.min(0.83, (6.96 - y) / Math.max(1, items.length));
    items.forEach((value, row) => {
      const lineY = y + step * row;
      rect(slide, x, lineY + 0.12, 0.1, 0.1, theme.muted);
      text(slide, value, x + 0.24, lineY, groupWidth - 0.27, step - 0.04, {
        color: theme.ink, fontSize: single ? 22 : 16, valign: "top",
      });
    });
  });
}

function addChart(slide, item, theme) {
  if (!item.categories.length || !item.series.length) return;
  slide.addChart("bar", item.series.map((series) => ({ ...series, labels: item.categories })), {
    x: MARGIN, y: 2.22, w: BODY_WIDTH, h: item.insight ? 4.0 : 4.55,
    barDir: "col", barGrouping: "clustered",
    chartColors: [theme.accent, theme.muted, "758866", "A05F4E"],
    chartArea: { fill: { color: theme.paper } },
    showLegend: item.series.length > 1,
    legendColor: theme.ink,
    catAxisLabelColor: theme.ink, valAxisLabelColor: theme.ink,
    valGridLine: { color: theme.muted, transparency: 70, width: 0.4 },
  });
  text(slide, item.insight, MARGIN, 6.38, BODY_WIDTH, 0.42, { color: theme.muted, fontSize: 12 });
}

function addTable(slide, item, theme) {
  if (!item.headers.length) return;
  const heading = item.headers.map((cell) => ({
    text: cell, options: { bold: true, fill: { color: theme.accent }, color: accentInk },
  }));
  const rows = item.rows.map((row) => item.headers.map((_, index) => row[index] || ""));
  slide.addTable([heading, ...rows], {
    x: MARGIN, y: 2.29, w: BODY_WIDTH, colW: BODY_WIDTH / heading.length,
    margin: 5, autoPage: false, fontFace: "Aptos", fontSize: 12, color: theme.ink,
    fill: { color: theme.paper },
    border: { type: "solid", color: theme.muted, pt: 0.35 },
  });
  text(slide, item.insight, MARGIN, 6.48, BODY_WIDTH, 0.34, { color: theme.muted, fontSize: 12 });
}

async function generateStudioPPTX(deck, theme) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = deck.title;
  pptx.author = "PPT-Gen tool";
  deck.slides.forEach((item, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: theme.paper };
    if (item.type === "title" || item.type === "section_intro") {
      cover(slide, item, theme);
    } else {
      fittedText(slide, item.title, 0.86, slideTextStyles.heading, {
        color: theme.ink, fontFace: theme.font,
      });
      rect(slide, MARGIN, 2.1, BODY_WIDTH, 0.02, theme.muted);
      if (item.type === "data_chart") addChart(slide, item, theme);
      else if (item.type === "data_table") addTable(slide, item, theme);
      else groupContent(slide, item, theme);
    }
    text(slide, slideLabels[item.type].toUpperCase(), MARGIN, 0.39, 6.3, 0.24, {
      fontSize: 10, color: theme.muted, charSpacing: 2,
    });
    text(slide, `${String(index + 1).padStart(2, "0")} / ${String(deck.slides.length).padStart(2, "0")}`,
      MARGIN, 7.02, 2, 0.2, { fontSize: 9, color: theme.muted });
    if (item.notes) slide.addNotes(item.notes);
  });
  return Buffer.from(await pptx.stream());
}

module.exports = { generateStudioPPTX };
