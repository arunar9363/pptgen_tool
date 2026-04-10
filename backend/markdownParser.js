/**
 * markdownParser.js
 * Parses raw markdown into structured sections, extracting:
 * - Title, subtitle
 * - Sections with headings + body text
 * - Tables (as structured data)
 * - Numerical/data blocks (for chart detection)
 */

function parseMarkdown(md) {
  const lines = md.split("\n");
  const result = {
    title: "",
    subtitle: "",
    sections: [],
    tables: [],
    numericBlocks: [],
    rawText: md,
  };

  let currentSection = null;
  let inTable = false;
  let tableRows = [];
  let tableHeader = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // H1 → title (first one wins)
    if (line.startsWith("# ") && !result.title) {
      result.title = line.replace(/^# /, "").trim();
      continue;
    }

    // H2/H3 following the title → subtitle
    if (
      (line.startsWith("### ") || line.startsWith("## ")) &&
      result.title &&
      !result.subtitle &&
      result.sections.length === 0
    ) {
      result.subtitle = line.replace(/^#{2,3} /, "").trim();
      continue;
    }

    // H2 → new top-level section
    if (line.startsWith("## ")) {
      if (currentSection) result.sections.push(currentSection);
      currentSection = {
        heading: line.replace(/^## /, "").trim(),
        level: 2,
        body: [],
        subsections: [],
        bullets: [],
        hasData: false,
      };
      inTable = false;
      continue;
    }

    // H3 → subsection inside current section
    if (line.startsWith("### ")) {
      const sub = {
        heading: line.replace(/^### /, "").trim(),
        level: 3,
        body: [],
        bullets: [],
      };
      if (currentSection) {
        currentSection.subsections.push(sub);
      } else {
        currentSection = {
          heading: line.replace(/^### /, "").trim(),
          level: 3,
          body: [],
          subsections: [],
          bullets: [],
          hasData: false,
        };
      }
      continue;
    }

    // Table detection (|---|)
    if (line.includes("|") && line.includes("---")) {
      inTable = true;
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line
        .split("|")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
      if (!inTable) {
        tableHeader = cells;
        inTable = true;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable && tableRows.length > 0) {
      // Table ended
      const table = { header: tableHeader, rows: tableRows };
      result.tables.push(table);
      if (currentSection) currentSection.hasData = true;
      tableHeader = [];
      tableRows = [];
      inTable = false;
    }

    // Bullet points
    if (line.startsWith("- ") || line.startsWith("* ") || line.match(/^\d+\. /)) {
      const bullet = line.replace(/^[-*] /, "").replace(/^\d+\. /, "").trim();
      if (currentSection) {
        if (currentSection.subsections.length > 0) {
          currentSection.subsections[currentSection.subsections.length - 1].bullets.push(bullet);
        } else {
          currentSection.bullets.push(bullet);
        }
      }
      continue;
    }

    // Regular paragraph text
    if (line && currentSection) {
      // Check if line has numerical data
      const hasNumbers = /\d+\.?\d*\s*(%|USD|EUR|billion|million|thousand|x|yr|yr|bps)/i.test(line);
      if (hasNumbers) currentSection.hasData = true;

      if (currentSection.subsections.length > 0) {
        currentSection.subsections[currentSection.subsections.length - 1].body.push(line);
      } else {
        currentSection.body.push(line);
      }
    }
  }

  // Push final section
  if (currentSection) result.sections.push(currentSection);

  // Extract numeric blocks for chart generation
  result.numericBlocks = extractNumericBlocks(md);

  return result;
}

function extractNumericBlocks(md) {
  const blocks = [];

  // Find markdown tables that look numeric
  const tableRegex = /\|(.+)\|\n\|[-| ]+\|\n((?:\|.+\|\n?)+)/g;
  let match;
  while ((match = tableRegex.exec(md)) !== null) {
    const headerRow = match[1]
      .split("|")
      .map((h) => h.trim())
      .filter(Boolean);
    const dataRows = match[2].trim().split("\n").map((row) =>
      row
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean)
    );

    // Check if any column looks numeric
    const hasNumeric = dataRows.some((row) =>
      row.some((cell) => /^[\d,.\-+%$€£]+$/.test(cell.replace(/\s/g, "")))
    );

    if (hasNumeric) {
      blocks.push({ header: headerRow, rows: dataRows });
    }
  }

  return blocks;
}

module.exports = { parseMarkdown };
