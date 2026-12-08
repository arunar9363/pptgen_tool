(function (root) {
  const themes = {
    editorial: { label: "Editorial", paper: "F4F0E6", ink: "20332C", accent: "CDE747", muted: "59655C", font: "Georgia" },
    ledger: { label: "Ledger", paper: "ECF1F7", ink: "1C3152", accent: "9BC9F5", muted: "465B76", font: "Aptos Display" },
    afterhours: { label: "After hours", paper: "231F2B", ink: "F7EBDF", accent: "F7AB87", muted: "C0B4C7", font: "Aptos Display" },
  };
  const accentInk = "263327";
  const slideWidth = 13.3333;
  const slideMargin = 0.64;
  const slideTextStyles = {
    coverTitle: { width: 7.3, height: 3.62, maxFontSize: 74 },
    coverSubtitle: { width: 7.25, height: 1.02, maxFontSize: 17 },
    heading: { width: slideWidth - 2 * slideMargin, height: 1.12, maxFontSize: 37 },
  };

  const slideLabels = {
    title: "Cover",
    agenda: "Agenda",
    executive_summary: "Executive summary",
    section_intro: "Section opener",
    content_bullets: "Key points",
    content_two_col: "Two columns",
    data_chart: "Chart",
    data_table: "Table",
    infographic_process: "Process",
    infographic_comparison: "Comparison",
    key_takeaways: "Takeaways",
    conclusion: "Conclusion",
  };

  const audiences = {
    general: "a general audience",
    executive: "executives who need decisions, outcomes and tradeoffs",
    technical: "a technical audience that values evidence, methods and constraints",
    classroom: "learners who benefit from definitions and concrete examples",
  };

  function listField(slide) {
    return slide.type === "agenda" ? "items" : "bullets";
  }

  function contentGroups(slide) {
    switch (slide.type) {
      case "content_two_col":
        return [[slide.left_heading, slide.left_bullets], [slide.right_heading, slide.right_bullets]];
      case "infographic_comparison":
        return [[slide.left_label, slide.left_points], [slide.right_label, slide.right_points]];
      case "infographic_process":
        return (slide.steps || []).map(({ label, description }) => [label, [description]]);
      default:
        return [[slide.main_message || "", slide[listField(slide)]]];
    }
  }

  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

  function estimatedWidth(glyph) {
    if (/[ilI.,':;!|]/.test(glyph[0])) return 0.4;
    if (/[WwMm@%&]/.test(glyph[0])) return 1.05;
    if (/[A-Z0-9]/.test(glyph[0])) return 0.8;
    if (/^[\x20-\x7e]$/.test(glyph)) return 0.64;
    return 1.1;
  }

  function wrapParagraph(words, maxWidth) {
    const lines = [];
    let line = "";
    let width = 0;
    for (const word of words) {
      if (line && width + 0.36 + word.width > maxWidth) {
        lines.push(line);
        line = "";
        width = 0;
      }
      if (line) {
        line += " ";
        width += 0.36;
      }
      for (const { glyph, size } of word.parts) {
        if (line && width + size > maxWidth) {
          lines.push(line);
          line = "";
          width = 0;
        }
        line += glyph;
        width += size;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitSlideText(value, style) {
    const paragraphs = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) =>
      line.split(/\s+/).map((word) => {
        const parts = Array.from(segmenter.segment(word), ({ segment }) => ({ glyph: segment, size: estimatedWidth(segment) }));
        return { parts, width: parts.reduce((total, part) => total + part.size, 0) };
      })
    );
    // PowerPoint recalculates shrink-to-fit after editing. Size and wrap the text before exporting.
    for (let fontSize = style.maxFontSize; fontSize > 0; fontSize -= 1) {
      const lines = paragraphs.flatMap((words) => wrapParagraph(words, style.width * 72 * 0.94 / fontSize));
      const lineSpacing = fontSize * 1.2;
      if (lines.length * lineSpacing <= style.height * 72 - 5 || fontSize === 1) {
        return { text: lines.join("\n"), fontSize, lineSpacing };
      }
    }
  }

  const kit = {
    themes, accentInk, slideLabels, audiences, slideCounts: [6, 10, 14],
    slideWidth, slideMargin, slideTextStyles, fitSlideText, listField, contentGroups,
  };
  if (typeof module === "object" && module.exports) module.exports = kit;
  else root.DeckKit = kit;
})(globalThis);
