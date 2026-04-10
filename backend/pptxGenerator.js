/**
 * pptxGenerator.js
 * Generates a .pptx file from the AI slide structure using pptxgenjs.
 * Implements the Code EZ Slide Master theme:
 *   - Dark navy background (#0A1628)
 *   - Accent gold (#D4A843)
 *   - Secondary teal (#1E8C8C)
 *   - White text
 *   - Max 2 fonts: Calibri (title), Calibri Light (body)
 */

const PptxGenJS = require("pptxgenjs");

// ── Theme ─────────────────────────────────────────────────────────────────────
const THEME = {
  bg: "0A1628",          // Dark navy
  bgAlt: "0D1F35",       // Slightly lighter navy for cards
  accent: "D4A843",      // Gold
  accent2: "1E8C8C",     // Teal
  white: "FFFFFF",
  lightGray: "C8D6E5",
  dimText: "8FA8C8",
  titleFont: "Calibri",
  bodyFont: "Calibri Light",
  // Slide dimensions (widescreen 16:9)
  W: 10,
  H: 5.625,
  // Margins
  marginX: 0.45,
  marginY: 0.45,
};

// ── Main export ───────────────────────────────────────────────────────────────
async function generatePPTX(slideStructure) {
  const pptx = new PptxGenJS();

  // Presentation metadata
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = slideStructure.title || "Presentation";
  pptx.author = "Code EZ AI";

  // Define master slide (Slide Master simulation via shared background approach)
  // pptxgenjs doesn't support true Slide Master manipulation, so we bake the design in

  for (const slide of slideStructure.slides) {
    await renderSlide(pptx, slide, slideStructure);
  }

  const buffer = await pptx.stream();
  return Buffer.from(buffer);
}

async function renderSlide(pptx, slideData, deck) {
  const slide = pptx.addSlide();

  // Shared background for every slide
  addBackground(slide);

  // Bottom bar (thin gold line)
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: THEME.H - 0.04,
    w: THEME.W,
    h: 0.04,
    fill: { color: THEME.accent },
    line: { type: "none" },
  });

  // Dispatch to type-specific renderer
  switch (slideData.type) {
    case "title":
      renderTitleSlide(pptx, slide, slideData, deck);
      break;
    case "agenda":
      renderAgendaSlide(pptx, slide, slideData);
      break;
    case "executive_summary":
      renderBulletsSlide(pptx, slide, slideData, true);
      break;
    case "section_intro":
      renderSectionIntroSlide(pptx, slide, slideData);
      break;
    case "content_bullets":
      renderBulletsSlide(pptx, slide, slideData, false);
      break;
    case "content_two_col":
      renderTwoColSlide(pptx, slide, slideData);
      break;
    case "data_chart":
      renderChartSlide(pptx, slide, slideData);
      break;
    case "data_table":
      renderTableSlide(pptx, slide, slideData);
      break;
    case "infographic_process":
      renderProcessSlide(pptx, slide, slideData);
      break;
    case "infographic_comparison":
      renderComparisonSlide(pptx, slide, slideData);
      break;
    case "key_takeaways":
      renderKeyTakeawaysSlide(pptx, slide, slideData);
      break;
    case "conclusion":
      renderConclusionSlide(pptx, slide, slideData);
      break;
    default:
      renderBulletsSlide(pptx, slide, slideData, false);
  }
}

// ── Background ────────────────────────────────────────────────────────────────
function addBackground(slide) {
  slide.background = { color: THEME.bg };
}

// ── Slide type renderers ──────────────────────────────────────────────────────

function renderTitleSlide(pptx, slide, data, deck) {
  // Large centered accent bar
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 2.0,
    w: 0.08,
    h: 1.5,
    fill: { color: THEME.accent },
    line: { type: "none" },
  });

  // Title
  slide.addText(data.title || deck.title || "Presentation", {
    x: 0.5,
    y: 1.6,
    w: 9.0,
    h: 1.2,
    fontSize: 40,
    bold: true,
    color: THEME.white,
    fontFace: THEME.titleFont,
    align: "left",
    valign: "middle",
  });

  // Subtitle
  if (data.subtitle) {
    slide.addText(data.subtitle, {
      x: 0.5,
      y: 2.85,
      w: 8.0,
      h: 0.6,
      fontSize: 18,
      color: THEME.accent,
      fontFace: THEME.bodyFont,
      align: "left",
    });
  }

  // Decorative right block
  slide.addShape(pptx.ShapeType.rect, {
    x: 8.5,
    y: 0,
    w: 1.5,
    h: THEME.H,
    fill: { color: THEME.accent2, transparency: 80 },
    line: { type: "none" },
  });
}

function renderAgendaSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title || "Agenda");

  const items = (data.items || []).slice(0, 7);
  const startY = 1.35;
  const itemH = (THEME.H - startY - 0.6) / Math.max(items.length, 1);

  items.forEach((item, i) => {
    // Number badge
    slide.addShape(pptx.ShapeType.ellipse, {
      x: THEME.marginX,
      y: startY + i * itemH + itemH * 0.1,
      w: 0.38,
      h: 0.38,
      fill: { color: THEME.accent },
      line: { type: "none" },
    });
    slide.addText(String(i + 1), {
      x: THEME.marginX,
      y: startY + i * itemH + itemH * 0.1,
      w: 0.38,
      h: 0.38,
      fontSize: 13,
      bold: true,
      color: THEME.bg,
      fontFace: THEME.titleFont,
      align: "center",
      valign: "middle",
    });

    // Item text
    slide.addText(item, {
      x: THEME.marginX + 0.5,
      y: startY + i * itemH,
      w: 8.5,
      h: itemH,
      fontSize: 16,
      color: THEME.white,
      fontFace: THEME.bodyFont,
      valign: "middle",
    });

    // Separator line
    if (i < items.length - 1) {
      slide.addShape(pptx.ShapeType.rect, {
        x: THEME.marginX,
        y: startY + (i + 1) * itemH - 0.02,
        w: 9.1,
        h: 0.02,
        fill: { color: THEME.dimText, transparency: 60 },
        line: { type: "none" },
      });
    }
  });
}

function renderBulletsSlide(pptx, slide, data, isExecSummary) {
  addSlideTitle(slide, data.title, data.subtitle);

  const bullets = (data.bullets || []).slice(0, 6);
  const startY = data.subtitle ? 1.55 : 1.35;
  const availH = THEME.H - startY - 0.5;
  const bulletH = Math.min(availH / Math.max(bullets.length, 1), 0.85);

  bullets.forEach((bullet, i) => {
    // Accent dot/bar
    slide.addShape(pptx.ShapeType.rect, {
      x: THEME.marginX,
      y: startY + i * bulletH + bulletH * 0.35,
      w: 0.22,
      h: 0.08,
      fill: { color: isExecSummary ? THEME.accent : THEME.accent2 },
      line: { type: "none" },
    });

    slide.addText(bullet, {
      x: THEME.marginX + 0.35,
      y: startY + i * bulletH,
      w: 8.8,
      h: bulletH,
      fontSize: bulletH > 0.7 ? 15 : 13,
      color: THEME.white,
      fontFace: THEME.bodyFont,
      valign: "middle",
      wrap: true,
    });
  });
}

function renderTwoColSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title);

  const startY = 1.35;
  const colW = 4.3;
  const colH = THEME.H - startY - 0.5;

  // Left column card
  slide.addShape(pptx.ShapeType.rect, {
    x: THEME.marginX,
    y: startY,
    w: colW,
    h: colH,
    fill: { color: THEME.bgAlt },
    line: { color: THEME.accent, pt: 1 },
  });

  // Right column card
  slide.addShape(pptx.ShapeType.rect, {
    x: THEME.marginX + colW + 0.2,
    y: startY,
    w: colW,
    h: colH,
    fill: { color: THEME.bgAlt },
    line: { color: THEME.accent2, pt: 1 },
  });

  // Left heading
  slide.addText(data.left_heading || "Column A", {
    x: THEME.marginX + 0.15,
    y: startY + 0.1,
    w: colW - 0.3,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: THEME.accent,
    fontFace: THEME.titleFont,
  });

  // Left bullets
  const lBullets = (data.left_bullets || []).slice(0, 5);
  lBullets.forEach((b, i) => {
    slide.addText(`• ${b}`, {
      x: THEME.marginX + 0.15,
      y: startY + 0.5 + i * 0.52,
      w: colW - 0.3,
      h: 0.5,
      fontSize: 12,
      color: THEME.lightGray,
      fontFace: THEME.bodyFont,
      wrap: true,
    });
  });

  // Right heading
  slide.addText(data.right_heading || "Column B", {
    x: THEME.marginX + colW + 0.35,
    y: startY + 0.1,
    w: colW - 0.3,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: THEME.accent2,
    fontFace: THEME.titleFont,
  });

  // Right bullets
  const rBullets = (data.right_bullets || []).slice(0, 5);
  rBullets.forEach((b, i) => {
    slide.addText(`• ${b}`, {
      x: THEME.marginX + colW + 0.35,
      y: startY + 0.5 + i * 0.52,
      w: colW - 0.3,
      h: 0.5,
      fontSize: 12,
      color: THEME.lightGray,
      fontFace: THEME.bodyFont,
      wrap: true,
    });
  });
}

function renderChartSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title);

  const categories = data.categories || ["Q1", "Q2", "Q3", "Q4"];
  const series = (data.series || [{ name: "Value", values: [10, 20, 30, 25] }]).slice(0, 3);

  const chartColors = [THEME.accent, THEME.accent2, "4A90D9"];

  const chartType =
    data.chart_type === "pie"
      ? pptx.ChartType.pie
      : data.chart_type === "line"
      ? pptx.ChartType.line
      : data.chart_type === "area"
      ? pptx.ChartType.area
      : pptx.ChartType.bar;

  const chartData = series.map((s, i) => ({
    name: s.name || `Series ${i + 1}`,
    labels: categories,
    values: s.values || [],
  }));

  slide.addChart(chartType, chartData, {
    x: THEME.marginX,
    y: 1.3,
    w: 9.1,
    h: 3.4,
    chartColors: chartColors,
    showLegend: series.length > 1,
    legendPos: "b",
    legendFontSize: 10,
    legendFontColor: THEME.lightGray,
    dataLabelFontSize: 10,
    dataLabelFontColor: THEME.white,
    catAxisLabelColor: THEME.lightGray,
    catAxisLabelFontSize: 10,
    valAxisLabelColor: THEME.lightGray,
    valAxisLabelFontSize: 10,
    plotAreaFill: { color: THEME.bgAlt },
    fill: THEME.bg,
    border: { pt: 0 },
    barGrouping: "clustered",
    chartTitleFontSize: 13,
    chartTitleFontColor: THEME.white,
  });

  // Insight bar at bottom
  if (data.insight) {
    slide.addShape(pptx.ShapeType.rect, {
      x: THEME.marginX,
      y: THEME.H - 0.42,
      w: 9.1,
      h: 0.32,
      fill: { color: THEME.accent, transparency: 20 },
      line: { type: "none" },
    });
    slide.addText(`💡 ${data.insight}`, {
      x: THEME.marginX + 0.1,
      y: THEME.H - 0.42,
      w: 8.9,
      h: 0.32,
      fontSize: 11,
      color: THEME.bg,
      bold: true,
      fontFace: THEME.bodyFont,
      valign: "middle",
    });
  }
}

function renderTableSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title);

  const headers = data.headers || [];
  const rows = (data.rows || []).slice(0, 8);

  if (headers.length === 0) return;

  const tableRows = [
    // Header row
    headers.map((h) => ({
      text: h,
      options: {
        bold: true,
        color: THEME.bg,
        fill: { color: THEME.accent },
        fontFace: THEME.titleFont,
        fontSize: 11,
        align: "center",
        valign: "middle",
      },
    })),
    // Data rows
    ...rows.map((row, ri) =>
      row.map((cell) => ({
        text: String(cell),
        options: {
          color: THEME.white,
          fill: { color: ri % 2 === 0 ? THEME.bg : THEME.bgAlt },
          fontFace: THEME.bodyFont,
          fontSize: 10,
          align: "center",
          valign: "middle",
        },
      }))
    ),
  ];

  const colW = Math.min(9.1 / headers.length, 2.5);
  const totalW = colW * headers.length;
  const startX = (THEME.W - totalW) / 2;

  slide.addTable(tableRows, {
    x: startX,
    y: 1.35,
    w: totalW,
    rowH: 0.38,
    border: { color: THEME.dimText, pt: 0.5 },
  });

  if (data.insight) {
    slide.addText(`💡 ${data.insight}`, {
      x: THEME.marginX,
      y: THEME.H - 0.42,
      w: 9.1,
      h: 0.32,
      fontSize: 11,
      color: THEME.accent,
      fontFace: THEME.bodyFont,
      italic: true,
    });
  }
}

function renderProcessSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title);

  const steps = (data.steps || []).slice(0, 5);
  const total = steps.length;
  const stepW = (THEME.W - THEME.marginX * 2 - 0.2) / total;
  const boxH = 2.0;
  const startY = 1.7;
  const startX = THEME.marginX;

  steps.forEach((step, i) => {
    const x = startX + i * stepW;

    // Arrow connector (except for last)
    if (i < total - 1) {
      slide.addShape(pptx.ShapeType.rect, {
        x: x + stepW - 0.08,
        y: startY + boxH / 2 - 0.04,
        w: 0.16,
        h: 0.08,
        fill: { color: THEME.accent },
        line: { type: "none" },
      });
    }

    // Step box
    slide.addShape(pptx.ShapeType.rect, {
      x: x + 0.05,
      y: startY,
      w: stepW - 0.2,
      h: boxH,
      fill: { color: THEME.bgAlt },
      line: { color: i % 2 === 0 ? THEME.accent : THEME.accent2, pt: 1.5 },
    });

    // Step number
    slide.addText(String(i + 1), {
      x: x + 0.05,
      y: startY + 0.12,
      w: stepW - 0.2,
      h: 0.4,
      fontSize: 22,
      bold: true,
      color: i % 2 === 0 ? THEME.accent : THEME.accent2,
      fontFace: THEME.titleFont,
      align: "center",
    });

    // Step label
    slide.addText(step.label || `Step ${i + 1}`, {
      x: x + 0.1,
      y: startY + 0.55,
      w: stepW - 0.3,
      h: 0.5,
      fontSize: 12,
      bold: true,
      color: THEME.white,
      fontFace: THEME.titleFont,
      align: "center",
      wrap: true,
    });

    // Step description
    if (step.description) {
      slide.addText(step.description, {
        x: x + 0.1,
        y: startY + 1.1,
        w: stepW - 0.3,
        h: 0.8,
        fontSize: 10,
        color: THEME.lightGray,
        fontFace: THEME.bodyFont,
        align: "center",
        wrap: true,
      });
    }
  });
}

function renderComparisonSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title);

  const startY = 1.35;
  const colH = THEME.H - startY - 0.5;
  const colW = 4.0;

  // VS divider
  slide.addText("VS", {
    x: (THEME.W - 0.6) / 2,
    y: startY + colH / 2 - 0.25,
    w: 0.6,
    h: 0.5,
    fontSize: 18,
    bold: true,
    color: THEME.accent,
    fontFace: THEME.titleFont,
    align: "center",
  });

  // Left panel
  slide.addShape(pptx.ShapeType.rect, {
    x: THEME.marginX,
    y: startY,
    w: colW,
    h: colH,
    fill: { color: THEME.bgAlt },
    line: { color: THEME.accent, pt: 2 },
  });

  slide.addText(data.left_label || "Option A", {
    x: THEME.marginX + 0.1,
    y: startY + 0.1,
    w: colW - 0.2,
    h: 0.4,
    fontSize: 15,
    bold: true,
    color: THEME.accent,
    fontFace: THEME.titleFont,
    align: "center",
  });

  const lPoints = (data.left_points || []).slice(0, 5);
  lPoints.forEach((p, i) => {
    slide.addText(`✓ ${p}`, {
      x: THEME.marginX + 0.15,
      y: startY + 0.58 + i * 0.52,
      w: colW - 0.3,
      h: 0.5,
      fontSize: 12,
      color: THEME.lightGray,
      fontFace: THEME.bodyFont,
      wrap: true,
    });
  });

  // Right panel
  slide.addShape(pptx.ShapeType.rect, {
    x: THEME.W - THEME.marginX - colW,
    y: startY,
    w: colW,
    h: colH,
    fill: { color: THEME.bgAlt },
    line: { color: THEME.accent2, pt: 2 },
  });

  slide.addText(data.right_label || "Option B", {
    x: THEME.W - THEME.marginX - colW + 0.1,
    y: startY + 0.1,
    w: colW - 0.2,
    h: 0.4,
    fontSize: 15,
    bold: true,
    color: THEME.accent2,
    fontFace: THEME.titleFont,
    align: "center",
  });

  const rPoints = (data.right_points || []).slice(0, 5);
  rPoints.forEach((p, i) => {
    slide.addText(`✓ ${p}`, {
      x: THEME.W - THEME.marginX - colW + 0.15,
      y: startY + 0.58 + i * 0.52,
      w: colW - 0.3,
      h: 0.5,
      fontSize: 12,
      color: THEME.lightGray,
      fontFace: THEME.bodyFont,
      wrap: true,
    });
  });
}

function renderKeyTakeawaysSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title || "Key Takeaways");

  const bullets = (data.bullets || []).slice(0, 5);
  const iconColors = [THEME.accent, THEME.accent2, THEME.accent, THEME.accent2, THEME.accent];
  const startY = 1.4;
  const itemH = (THEME.H - startY - 0.4) / Math.max(bullets.length, 1);

  bullets.forEach((b, i) => {
    // Numbered card
    slide.addShape(pptx.ShapeType.rect, {
      x: THEME.marginX,
      y: startY + i * itemH + 0.05,
      w: 9.1,
      h: itemH - 0.12,
      fill: { color: THEME.bgAlt },
      line: { color: iconColors[i % iconColors.length], pt: 0, type: "none" },
    });

    // Left accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: THEME.marginX,
      y: startY + i * itemH + 0.05,
      w: 0.08,
      h: itemH - 0.12,
      fill: { color: iconColors[i % iconColors.length] },
      line: { type: "none" },
    });

    slide.addText(b, {
      x: THEME.marginX + 0.2,
      y: startY + i * itemH + 0.05,
      w: 8.7,
      h: itemH - 0.12,
      fontSize: 14,
      color: THEME.white,
      fontFace: THEME.bodyFont,
      valign: "middle",
      wrap: true,
    });
  });
}

function renderSectionIntroSlide(pptx, slide, data) {
  // Minimal section divider slide
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 0.12,
    h: THEME.H,
    fill: { color: THEME.accent },
    line: { type: "none" },
  });

  slide.addText(data.title, {
    x: 0.5,
    y: 1.8,
    w: 9.0,
    h: 1.2,
    fontSize: 36,
    bold: true,
    color: THEME.white,
    fontFace: THEME.titleFont,
    valign: "middle",
  });

  if (data.subtitle) {
    slide.addText(data.subtitle, {
      x: 0.5,
      y: 3.1,
      w: 8.0,
      h: 0.5,
      fontSize: 16,
      color: THEME.accent,
      fontFace: THEME.bodyFont,
    });
  }
}

function renderConclusionSlide(pptx, slide, data) {
  addSlideTitle(slide, data.title || "Conclusion");

  if (data.main_message) {
    // Highlight box
    slide.addShape(pptx.ShapeType.rect, {
      x: THEME.marginX,
      y: 1.35,
      w: 9.1,
      h: 0.75,
      fill: { color: THEME.accent, transparency: 15 },
      line: { type: "none" },
    });
    slide.addText(data.main_message, {
      x: THEME.marginX + 0.15,
      y: 1.35,
      w: 8.8,
      h: 0.75,
      fontSize: 16,
      bold: true,
      color: THEME.bg,
      fontFace: THEME.titleFont,
      valign: "middle",
      wrap: true,
    });
  }

  const bullets = (data.bullets || []).slice(0, 4);
  const startY = data.main_message ? 2.3 : 1.4;
  bullets.forEach((b, i) => {
    slide.addShape(pptx.ShapeType.rect, {
      x: THEME.marginX,
      y: startY + i * 0.6 + 0.18,
      w: 0.18,
      h: 0.08,
      fill: { color: THEME.accent2 },
      line: { type: "none" },
    });
    slide.addText(b, {
      x: THEME.marginX + 0.3,
      y: startY + i * 0.6,
      w: 8.8,
      h: 0.55,
      fontSize: 14,
      color: THEME.lightGray,
      fontFace: THEME.bodyFont,
      valign: "middle",
      wrap: true,
    });
  });
}

// ── Shared helpers ─────────────────────────────────────────────────────────────
function addSlideTitle(slide, title, subtitle) {
  // Top gold accent bar
  slide.addShape(slide.pptx ? slide.pptx.ShapeType.rect : "rect", {
    x: 0,
    y: 0,
    w: THEME.W,
    h: 0.08,
    fill: { color: THEME.accent },
    line: { type: "none" },
  });

  slide.addText(title || "", {
    x: THEME.marginX,
    y: 0.12,
    w: 9.1,
    h: 0.75,
    fontSize: 24,
    bold: true,
    color: THEME.white,
    fontFace: THEME.titleFont,
    valign: "middle",
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: THEME.marginX,
      y: 0.9,
      w: 9.1,
      h: 0.38,
      fontSize: 13,
      color: THEME.accent,
      fontFace: THEME.bodyFont,
      italic: true,
    });
  }

  // Thin separator below title
  slide.addShape("rect", {
    x: THEME.marginX,
    y: subtitle ? 1.3 : 0.93,
    w: 9.1,
    h: 0.025,
    fill: { color: THEME.dimText, transparency: 50 },
    line: { type: "none" },
  });
}

module.exports = { generatePPTX };
