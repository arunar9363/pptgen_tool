/**
 * pptxGenerator.js  v5
 * Colors EXACTLY match the provided Template PPTX files:
 *   - Accenture Tech Acquisition Analysis Template
 *   - UAE 2050 Solar Energy Template
 * Theme: Office theme with dk2=#0E2841, accent1=#156082, accent2=#E97132
 * Slide background: WHITE (#FFFFFF) — not dark
 * Left panels / headers: dark navy overlay shapes
 * PNG images embedded via base64
 */

const PptxGenJS = require("pptxgenjs");

// ── Try loading assets (PNG images) ──────────────────────────────────────────
let ASSETS = {};
try {
  ASSETS = require("./slideAssets");
} catch(e) {
  console.warn("slideAssets.js not found - running without background images");
}

const W = 13.333;
const H = 7.5;

// ── EXACT template colors ──────────────────────────────────────────────────────
const C = {
  // Slide background
  slideBg:  "FFFFFF",   // white - matches template bg1

  // Dark navy - dk2 from template  
  navy:     "0E2841",
  navyMid:  "0A1C2E",   // slightly darker
  navyDark: "071525",   // darkest

  // Accents from template theme
  teal:     "156082",   // accent1
  orange:   "E97132",   // accent2
  green:    "196B24",   // accent3
  blue:     "0F9ED5",   // accent4

  // Text colors
  white:    "FFFFFF",
  light:    "E8E8E8",
  textDark: "0E2841",   // dark text on white bg
  dim:      "5E7A8A",

  // Fonts (matching template)
  ft: "Calibri",
  fb: "Calibri",   // same font, different weight

  mL: 0.38,
};

// Accent rotation
const ACC = [C.teal, C.orange, C.green, C.blue, "A02B93", "156082"];

// ── MAIN EXPORT ───────────────────────────────────────────────────────────────
async function generatePPTX(deck) {
  const pptx   = new PptxGenJS();
  pptx.layout  = "LAYOUT_WIDE";
  pptx.title   = deck.title || "Presentation";
  pptx.author  = "PPT-Gen tool";

  for (const sd of deck.slides) await addSlide(pptx, sd, deck);
  return Buffer.from(await pptx.stream());
}

async function addSlide(pptx, sd, deck) {
  const s = pptx.addSlide();
  // WHITE slide background — matches template
  s.background = { color: C.slideBg };

  switch(sd.type) {
    case "title":             doTitle(s, sd, deck);    break;
    case "agenda":            doAgenda(s, sd);          break;
    case "executive_summary": doExecSummary(s, sd);     break;
    case "section_intro":     doSection(s, sd);         break;
    case "content_bullets":   doContent(s, sd);         break;
    case "content_two_col":   doTwoCol(s, sd);          break;
    case "data_chart":        doChart(s, sd);           break;
    case "data_table":        doTable(s, sd);           break;
    case "infographic_process":    doProcess(s, sd);    break;
    case "infographic_comparison": doComparison(s, sd); break;
    case "key_takeaways":     doTakeaways(s, sd);       break;
    case "conclusion":        doConclusion(s, sd);      break;
    default:                  doContent(s, sd);
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SLIDE RENDERERS - matching Accenture/UAE sample visual style
// ══════════════════════════════════════════════════════════════════════════════

// TITLE SLIDE
// Left ~55%: dark navy panel with white title text
// Right ~45%: white with decorative element
function doTitle(s, sd, deck) {
  // Left dark panel (navy)
  if (ASSETS.title_bg) {
    s.addImage({ data: ASSETS.title_bg, x:0, y:0, w:7.8, h:H,
      sizing:{type:"cover",w:7.8,h:H} });
    // dark overlay on image for readability
    box(s, 0, 0, 7.8, H, C.navy, 30);
  } else {
    box(s, 0, 0, 7.8, H, C.navy);
  }

  // Orange left accent bar
  box(s, 0, 0, 0.1, H, C.orange);
  // Orange horizontal rule
  box(s, C.mL, 2.95, 7.3, 0.06, C.orange);

  // Title text (large, white on dark)
  s.addText(sd.title || deck.title || "Presentation", {
    x: C.mL, y: 1.1, w: 9.5, h: 2.0,
    fontSize: 40, bold: true,
    color: C.white, fontFace: C.ft,
    valign: "bottom", wrap: true,
  });

  // Subtitle
  if (sd.subtitle || deck.subtitle) {
    s.addText(sd.subtitle || deck.subtitle, {
      x: C.mL, y: 3.18, w: 9.0, h: 1.0,
      fontSize: 17, color: C.light,
      fontFace: C.fb, wrap: true,
    });
  }

  // Right white area — teal decorative circles
  decoCircles(s, 11.2, 3.5, C.teal);

  // Bottom bar
  box(s, 0, H-0.6, W, 0.6, C.navy);
  box(s, 0, H-0.6, W, 0.06, C.orange);
  s.addText("PPT-Gen tool  ·  AI-Generated Research Presentation", {
    x: C.mL, y: H-0.48, w: 9, h: 0.35,
    fontSize: 10, color: C.light, fontFace: C.fb,
  });
}

// AGENDA SLIDE
// Left: dark navy image panel with number
// Right: white area with numbered items
function doAgenda(s, sd) {
  if (ASSETS.left_panel) {
    s.addImage({ data: ASSETS.left_panel, x:0, y:0, w:3.5, h:H,
      sizing:{type:"cover",w:3.5,h:H} });
    box(s, 0, 0, 3.5, H, C.navy, 25);
  } else {
    box(s, 0, 0, 3.5, H, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);

  // Big number
  s.addText("01", {
    x: 0.25, y: 0.4, w: 2.9, h: 2.3,
    fontSize: 100, bold: true, color: C.navyDark,
    fontFace: C.ft, transparency: 20,
  });
  s.addText("AGENDA", {
    x: 0.2, y: 5.9, w: 3.0, h: 0.5,
    fontSize: 11, bold: true, color: C.dim,
    fontFace: C.ft, align: "center", charSpacing: 4,
  });

  // Right content area
  s.addText(sd.title || "Agenda", {
    x: 3.72, y: 0.3, w: 9.3, h: 0.85,
    fontSize: 28, bold: true,
    color: C.navy, fontFace: C.ft, valign: "middle",
  });
  // Orange underline
  box(s, 3.72, 1.2, 9.3, 0.05, C.orange);

  const items  = (sd.items || []).slice(0, 8);
  const startY = 1.4;
  const bH     = (H - startY - 0.25) / Math.max(items.length, 1);

  items.forEach((item, i) => {
    const y   = startY + i * bH;
    const clr = ACC[i % ACC.length];
    // Number circle
    s.addShape("ellipse", {
      x: 3.72, y: y + (bH-0.5)/2, w: 0.5, h: 0.5,
      fill:{color: clr}, line:{type:"none"},
    });
    s.addText(String(i+1), {
      x: 3.72, y: y + (bH-0.5)/2, w: 0.5, h: 0.5,
      fontSize: 14, bold: true, color: C.white,
      fontFace: C.ft, align: "center", valign: "middle",
    });
    s.addText(item, {
      x: 4.35, y: y, w: 8.65, h: bH,
      fontSize: 15, color: C.navy,
      fontFace: C.fb, valign: "middle",
    });
    if (i < items.length-1)
      box(s, 3.72, y+bH-0.02, 9.3, 0.02, C.light);
  });
  pgFooter(s);
}

// EXECUTIVE SUMMARY
// Top dark header band with title
// Body: numbered bullet cards
function doExecSummary(s, sd) {
  // Top dark header
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.45,
      sizing:{type:"cover",w:W,h:1.45} });
    box(s, 0, 0, W, 1.45, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.45, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.45, W, 0.05, C.orange);

  s.addText(sd.title || "Executive Summary", {
    x: C.mL, y: 0.22, w: 11.5, h: 1.05,
    fontSize: 30, bold: true,
    color: C.white, fontFace: C.ft, valign: "middle",
  });

  const bullets = (sd.bullets || []).slice(0, 5);
  const startY  = 1.65;
  const bH      = (H - startY - 0.38) / Math.max(bullets.length, 1);

  bullets.forEach((b, i) => {
    const y   = startY + i * bH;
    const clr = ACC[i % ACC.length];
    const bgc = i % 2 === 0 ? "F5F8FA" : "EEF3F7";
    // Card bg
    box(s, C.mL, y+0.06, W-C.mL-0.25, bH-0.13, bgc);
    // Colored left strip
    box(s, C.mL, y+0.06, 0.08, bH-0.13, clr);
    // Number
    s.addText(String(i+1).padStart(2,"0"), {
      x: C.mL+0.18, y: y+0.06, w: 0.75, h: bH-0.13,
      fontSize: 18, bold: true, color: clr,
      fontFace: C.ft, valign: "middle",
    });
    // Text
    s.addText(b, {
      x: C.mL+1.0, y: y+0.06, w: W-C.mL-1.3, h: bH-0.13,
      fontSize: bH > 1.1 ? 14 : 12, color: C.navy,
      fontFace: C.fb, valign: "middle", wrap: true,
    });
  });
  pgFooter(s);
}

// SECTION INTRO
// Full-bleed dark panel with big section title
function doSection(s, sd) {
  if (ASSETS.section_bg) {
    s.addImage({ data: ASSETS.section_bg, x:0, y:0, w:W, h:H,
      sizing:{type:"cover",w:W,h:H} });
    box(s, 0, 0, W, H, C.navy, 35);
  } else {
    box(s, 0, 0, W, H, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);

  s.addText(sd.title, {
    x: C.mL, y: 2.2, w: 10.0, h: 2.2,
    fontSize: 40, bold: true,
    color: C.white, fontFace: C.ft, wrap: true,
  });
  if (sd.subtitle) {
    box(s, C.mL, 4.6, 5.5, 0.06, C.white);
    s.addText(sd.subtitle, {
      x: C.mL, y: 4.8, w: 8.5, h: 0.75,
      fontSize: 17, color: C.light, fontFace: C.fb,
    });
  }
  pgFooter(s);
}

// CONTENT BULLETS
// Left: dark navy panel (image + overlay), 3.5in wide
// Right: white content area with title + bullets
function doContent(s, sd) {
  if (ASSETS.left_panel) {
    s.addImage({ data: ASSETS.left_panel, x:0, y:0, w:3.5, h:H,
      sizing:{type:"cover",w:3.5,h:H} });
    box(s, 0, 0, 3.5, H, C.navy, 25);
  } else {
    box(s, 0, 0, 3.5, H, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);

  // Decorative text on left panel
  s.addText(sd.title ? sd.title.slice(0,3).toUpperCase() : "—", {
    x: 0.25, y: H-2.3, w: 2.9, h: 1.6,
    fontSize: 55, bold: true, color: C.navyDark,
    fontFace: C.ft, transparency: 25,
  });
  box(s, 0.35, H-1.68, 2.6, 0.06, C.orange);

  // Right content area - navy header bar
  box(s, 3.55, 0, W-3.55, 1.35, C.navy);
  s.addText(sd.title || "", {
    x: 3.8, y: 0.15, w: W-3.8-0.25, h: 1.05,
    fontSize: 24, bold: true,
    color: C.white, fontFace: C.ft, valign: "middle", wrap: true,
  });
  box(s, 3.8, 1.32, W-3.8-0.25, 0.05, C.orange);

  const bullets = (sd.bullets || []).slice(0, 6);
  const startY  = 1.52;
  const bH      = Math.min((H-startY-0.38)/Math.max(bullets.length,1), 1.0);

  bullets.forEach((b, i) => {
    const y   = startY + i*bH;
    const clr = ACC[i % ACC.length];
    box(s, 3.8, y+bH*0.43, 0.25, 0.08, clr);
    s.addText(b, {
      x: 4.18, y: y, w: W-4.18-0.25, h: bH,
      fontSize: bH > 0.85 ? 14 : 12, color: C.navy,
      fontFace: C.fb, valign: "middle", wrap: true,
    });
    if (i < bullets.length-1)
      box(s, 3.8, y+bH-0.02, W-3.8-0.25, 0.02, C.light);
  });
  pgFooter(s);
}

// TWO COLUMN
function doTwoCol(s, sd) {
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.3,
      sizing:{type:"cover",w:W,h:1.3} });
    box(s, 0, 0, W, 1.3, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.3, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.3, W, 0.05, C.orange);

  s.addText(sd.title || "", {
    x: C.mL, y: 0.2, w: W-0.5, h: 0.9,
    fontSize: 24, bold: true,
    color: C.white, fontFace: C.ft, valign: "middle",
  });

  const cW   = (W - C.mL - 0.52) / 2;
  const sY   = 1.5;
  const cH   = H - sY - 0.38;

  [[C.mL, sd.left_heading, sd.left_bullets, C.teal],
   [C.mL+cW+0.26, sd.right_heading, sd.right_bullets, C.orange]
  ].forEach(([x, h, bul, clr]) => {
    box(s, x, sY, cW, cH, "F5F8FA");
    box(s, x, sY, 0.08, cH, clr);
    s.addText(h || "", {
      x: x+0.2, y: sY+0.12, w: cW-0.28, h: 0.5,
      fontSize: 15, bold: true, color: clr, fontFace: C.ft,
    });
    box(s, x+0.2, sY+0.68, cW-0.4, 0.03, C.light);
    (bul || []).slice(0, 5).forEach((b, i) => {
      s.addText(`•  ${b}`, {
        x: x+0.2, y: sY+0.82+i*0.66, w: cW-0.28, h: 0.63,
        fontSize: 12, color: C.navy, fontFace: C.fb, wrap: true,
      });
    });
  });
  pgFooter(s);
}

// CHART SLIDE
function doChart(s, sd) {
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.22,
      sizing:{type:"cover",w:W,h:1.22} });
    box(s, 0, 0, W, 1.22, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.22, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.22, W, 0.05, C.orange);

  s.addText(sd.title || "Data Analysis", {
    x: C.mL, y: 0.18, w: W-0.5, h: 0.85,
    fontSize: 22, bold: true, color: C.white,
    fontFace: C.ft, valign: "middle",
  });

  const categories = sd.categories || ["Q1","Q2","Q3","Q4"];
  const series     = (sd.series || [{name:"Value",values:[10,20,30,25]}]).slice(0,4);
  const cType      = sd.chart_type==="pie"?"pie":sd.chart_type==="line"?"line":
                     sd.chart_type==="area"?"area":"bar";

  const chartData = series.map((sr,i) => ({
    name: sr.name||`Series ${i+1}`,
    labels: categories,
    values: (sr.values||[]).map(v=>Number(v)||0),
  }));

  const insH = sd.insight ? 0.52 : 0;
  s.addChart(cType, chartData, {
    x: C.mL, y: 1.38,
    w: W-C.mL-0.22,
    h: H - 1.38 - 0.25 - insH,
    chartColors: [C.teal, C.orange, C.green, C.blue, "A02B93", "156082"],
    showLegend: series.length > 1,
    legendPos: "b", legendFontSize: 10, legendFontColor: C.navy,
    dataLabelFontSize: 9,
    catAxisLabelColor: C.navy, catAxisLabelFontSize: 10,
    valAxisLabelColor: C.navy, valAxisLabelFontSize: 10,
    plotAreaFill: { color: "F8FAFB" },
    barGrouping: "clustered",
  });

  if (sd.insight) {
    box(s, C.mL, H-insH-0.05, W-C.mL-0.22, insH, "EEF3F7");
    box(s, C.mL, H-insH-0.05, 0.06, insH, C.teal);
    s.addText(`💡  ${sd.insight}`, {
      x: C.mL+0.18, y: H-insH-0.05, w: W-0.6, h: insH,
      fontSize: 11, bold: true, color: C.navy,
      fontFace: C.fb, valign: "middle",
    });
  }
}

// TABLE SLIDE
function doTable(s, sd) {
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.22,
      sizing:{type:"cover",w:W,h:1.22} });
    box(s, 0, 0, W, 1.22, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.22, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.22, W, 0.05, C.orange);

  s.addText(sd.title || "Data Table", {
    x: C.mL, y: 0.2, w: W-0.5, h: 0.82,
    fontSize: 22, bold: true, color: C.white,
    fontFace: C.ft, valign: "middle",
  });

  const headers = sd.headers || [];
  const rows    = (sd.rows || []).slice(0,10);
  if (!headers.length) { pgFooter(s); return; }

  const sY  = 1.38;
  const nC  = headers.length;
  const cW  = (W-C.mL-0.22) / nC;
  const rH  = Math.min((H-sY-0.35)/(rows.length+1), 0.56);

  // Header row
  headers.forEach((h, ci) => {
    box(s, C.mL+ci*cW, sY, cW, rH, C.navy);
    box(s, C.mL+ci*cW, sY, 0.03, rH, C.teal);
    s.addText(String(h), {
      x: C.mL+ci*cW+0.07, y: sY, w: cW-0.1, h: rH,
      fontSize: 11, bold: true, color: C.white,
      fontFace: C.ft, align: "center", valign: "middle",
    });
  });

  // Data rows
  rows.forEach((row, ri) => {
    const ry  = sY + (ri+1)*rH;
    const bgc = ri%2===0 ? "F5F8FA" : "EEF3F7";
    headers.forEach((_, ci) => {
      box(s, C.mL+ci*cW, ry, cW, rH, bgc);
      box(s, C.mL+ci*cW, ry, 0.03, rH, C.light);
      box(s, C.mL+ci*cW, ry+rH-0.02, cW, 0.02, C.light);
      s.addText(String(row[ci]!==undefined?row[ci]:""), {
        x: C.mL+ci*cW+0.07, y: ry, w: cW-0.1, h: rH,
        fontSize: 10, color: C.navy,
        fontFace: C.fb, align: "center", valign: "middle", wrap: true,
      });
    });
  });

  if (sd.insight) {
    s.addText(`💡  ${sd.insight}`, {
      x: C.mL, y: H-0.42, w: W-0.5, h: 0.35,
      fontSize: 11, color: C.teal, fontFace: C.fb, italic: true,
    });
  }
  pgFooter(s);
}

// PROCESS / INFOGRAPHIC
function doProcess(s, sd) {
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.28,
      sizing:{type:"cover",w:W,h:1.28} });
    box(s, 0, 0, W, 1.28, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.28, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.28, W, 0.05, C.orange);

  s.addText(sd.title || "Process", {
    x: C.mL, y: 0.2, w: W-0.5, h: 0.88,
    fontSize: 24, bold: true, color: C.white,
    fontFace: C.ft, valign: "middle",
  });

  const steps  = (sd.steps || []).slice(0, 5);
  const n      = steps.length;
  const sw     = (W - C.mL - 0.22) / n;
  const boxH   = H - 1.48 - 0.35;
  const sY     = 1.46;

  steps.forEach((step, i) => {
    const x   = C.mL + i*sw;
    const clr = ACC[i % ACC.length];

    box(s, x+0.07, sY, sw-0.15, boxH, "F5F8FA");
    box(s, x+0.07, sY, sw-0.15, 0.1, clr);

    s.addText(String(i+1).padStart(2,"0"), {
      x: x+0.07, y: sY+0.12, w: sw-0.15, h: 1.0,
      fontSize: 48, bold: true, color: clr,
      fontFace: C.ft, align: "center",
    });
    s.addText(step.label || `Step ${i+1}`, {
      x: x+0.14, y: sY+1.15, w: sw-0.3, h: 0.6,
      fontSize: 13, bold: true, color: C.navy,
      fontFace: C.ft, align: "center", wrap: true,
    });
    box(s, x+0.35, sY+1.8, sw-0.72, 0.03, C.light);
    if (step.description) {
      s.addText(step.description, {
        x: x+0.14, y: sY+1.92, w: sw-0.3, h: boxH-2.02,
        fontSize: 10.5, color: C.dim,
        fontFace: C.fb, align: "center", valign: "top", wrap: true,
      });
    }
    // Arrow connector
    if (i < n-1) {
      box(s, x+sw-0.08, sY+boxH/2-0.06, 0.16, 0.12, clr);
    }
  });
  pgFooter(s);
}

// COMPARISON
function doComparison(s, sd) {
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.28,
      sizing:{type:"cover",w:W,h:1.28} });
    box(s, 0, 0, W, 1.28, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.28, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.28, W, 0.05, C.orange);

  s.addText(sd.title || "Comparison", {
    x: C.mL, y: 0.2, w: W-0.5, h: 0.88,
    fontSize: 24, bold: true, color: C.white,
    fontFace: C.ft, valign: "middle",
  });

  const cW  = (W - C.mL - 0.22 - 1.0) / 2;
  const sY  = 1.46;
  const cH  = H - sY - 0.35;

  s.addShape("ellipse", {
    x: (W-0.95)/2, y: sY+cH/2-0.48, w: 0.95, h: 0.95,
    fill:{color:C.navy}, line:{type:"none"},
  });
  s.addText("VS", {
    x: (W-0.95)/2, y: sY+cH/2-0.48, w: 0.95, h: 0.95,
    fontSize: 15, bold: true, color: C.white,
    fontFace: C.ft, align: "center", valign: "middle",
  });

  [[C.mL, sd.left_label, sd.left_points, C.teal],
   [C.mL+cW+1.0, sd.right_label, sd.right_points, C.orange]
  ].forEach(([x, h, pts, clr]) => {
    box(s, x, sY, cW, cH, "F5F8FA");
    box(s, x, sY, cW, 0.68, clr);
    s.addText(h || "", {
      x: x+0.15, y: sY+0.1, w: cW-0.3, h: 0.5,
      fontSize: 16, bold: true, color: C.white,
      fontFace: C.ft, align: "center",
    });
    (pts || []).slice(0, 5).forEach((p, i) => {
      s.addText(`✓  ${p}`, {
        x: x+0.2, y: sY+0.85+i*0.7, w: cW-0.4, h: 0.66,
        fontSize: 12, color: C.navy,
        fontFace: C.fb, wrap: true, valign: "middle",
      });
    });
  });
  pgFooter(s);
}

// KEY TAKEAWAYS
function doTakeaways(s, sd) {
  if (ASSETS.header_band) {
    s.addImage({ data: ASSETS.header_band, x:0, y:0, w:W, h:1.28,
      sizing:{type:"cover",w:W,h:1.28} });
    box(s, 0, 0, W, 1.28, C.navy, 20);
  } else {
    box(s, 0, 0, W, 1.28, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);
  box(s, 0, 1.28, W, 0.05, C.orange);

  s.addText(sd.title || "Key Takeaways", {
    x: C.mL, y: 0.2, w: W-0.5, h: 0.88,
    fontSize: 26, bold: true, color: C.white,
    fontFace: C.ft, valign: "middle",
  });

  const bullets = (sd.bullets || []).slice(0, 5);
  const sY      = 1.46;
  const bH      = (H - sY - 0.32) / Math.max(bullets.length, 1);

  bullets.forEach((b, i) => {
    const y   = sY + i*bH;
    const clr = ACC[i % ACC.length];
    box(s, C.mL, y+0.06, W-C.mL-0.22, bH-0.14, i%2===0?"F5F8FA":"EEF3F7");
    box(s, C.mL, y+0.06, 0.1, bH-0.14, clr);
    s.addText(String(i+1).padStart(2,"0"), {
      x: C.mL+0.2, y: y+0.06, w: 0.75, h: bH-0.14,
      fontSize: 20, bold: true, color: clr,
      fontFace: C.ft, valign: "middle",
    });
    s.addText(b, {
      x: C.mL+1.05, y: y+0.06, w: W-C.mL-1.35, h: bH-0.14,
      fontSize: bH > 1.0 ? 14 : 12, color: C.navy,
      fontFace: C.fb, valign: "middle", wrap: true,
    });
  });
  pgFooter(s);
}

// CONCLUSION
function doConclusion(s, sd) {
  if (ASSETS.left_panel) {
    s.addImage({ data: ASSETS.left_panel, x:0, y:0, w:3.5, h:H,
      sizing:{type:"cover",w:3.5,h:H} });
    box(s, 0, 0, 3.5, H, C.navy, 25);
  } else {
    box(s, 0, 0, 3.5, H, C.navy);
  }
  box(s, 0, 0, 0.1, H, C.orange);

  s.addText("END", {
    x: 0.25, y: H-2.25, w: 2.9, h: 1.55,
    fontSize: 58, bold: true, color: C.navyDark,
    fontFace: C.ft, transparency: 25,
  });
  box(s, 0.35, H-1.65, 2.6, 0.06, C.orange);

  // Right content area
  box(s, 3.55, 0, W-3.55, 1.35, C.navy);
  s.addText(sd.title || "Conclusion", {
    x: 3.8, y: 0.15, w: W-3.8-0.25, h: 1.05,
    fontSize: 26, bold: true, color: C.white,
    fontFace: C.ft, valign: "middle",
  });
  box(s, 3.8, 1.32, W-3.8-0.25, 0.05, C.orange);

  if (sd.main_message) {
    box(s, 3.8, 1.52, W-3.8-0.25, 1.05, C.teal);
    s.addText(sd.main_message, {
      x: 4.05, y: 1.52, w: W-4.05-0.25, h: 1.05,
      fontSize: 18, bold: true, color: C.white,
      fontFace: C.ft, valign: "middle", wrap: true,
    });
  }

  const bullets = (sd.bullets || []).slice(0, 4);
  const sY      = sd.main_message ? 2.75 : 1.58;
  const bH      = (H - sY - 0.38) / Math.max(bullets.length, 1);

  bullets.forEach((b, i) => {
    const y   = sY + i*bH;
    const clr = ACC[(i+2) % ACC.length];
    box(s, 3.8, y+0.07, 0.08, bH-0.15, clr);
    s.addText(b, {
      x: 4.05, y: y, w: W-4.05-0.28, h: bH,
      fontSize: bH > 0.9 ? 14 : 12, color: C.navy,
      fontFace: C.fb, valign: "middle", wrap: true,
    });
  });
  pgFooter(s);
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
function box(s, x, y, w, h, color, transparency) {
  s.addShape("rect", {
    x, y, w, h,
    fill: { color, transparency: transparency || 0 },
    line: { type: "none" },
  });
}

function pgFooter(s) {
  // Light grey bottom strip with page indicator
  box(s, 0, H-0.22, W, 0.22, "F0F4F7");
  box(s, 0, H-0.22, W, 0.04, C.teal);
}

function decoCircles(s, cx, cy, color) {
  [2.2, 1.5, 0.9].forEach(r => {
    s.addShape("ellipse", {
      x: cx-r/2, y: cy-r/2, w: r, h: r,
      fill: { type: "none" },
      line: { color: color || C.teal, pt: 1 },
    });
  });
}

module.exports = { generatePPTX };
