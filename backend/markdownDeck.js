const { lexer } = require("marked");

const MIN_POINTS = { general: 3, executive: 2, technical: 4, classroom: 2 };
const MAX_SLIDES = 30;
const MAX_POINT_LENGTH = 160;

function plainText(token) {
  if (token.type === "html") return "";
  if (token.type === "br" || token.type === "space") return " ";
  if (token.tokens) return token.tokens.map(plainText).join("");
  return token.text || "";
}

function splitText(text) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const points = [];
  let line = "";
  for (const word of words) {
    const combined = line ? line + " " + word : word;
    if (line && combined.length > MAX_POINT_LENGTH) {
      points.push(line);
      line = word;
    } else {
      line = combined;
    }
    while (line.length > MAX_POINT_LENGTH) {
      points.push(line.slice(0, MAX_POINT_LENGTH));
      line = line.slice(MAX_POINT_LENGTH);
    }
  }
  if (line) points.push(line);
  return points;
}

function readMarkdown(markdown) {
  let title = "";
  let section = "Overview";
  let points = [];
  const blocks = [];

  function flush() {
    if (points.length) blocks.push({ section, points });
    points = [];
  }

  for (const token of lexer(markdown)) {
    if (token.type === "heading") {
      flush();
      const heading = plainText(token).trim();
      if (!heading) continue;
      if (!title && !blocks.length && section === "Overview" && token.depth === 1) title = heading;
      else section = heading;
    } else if (token.type === "hr") {
      flush();
    } else if (token.type === "table") {
      flush();
      blocks.push({
        section,
        headers: token.header.map(plainText),
        rows: token.rows.map((row) => row.map(plainText)),
      });
    } else if (token.type === "list") {
      for (const point of listPoints(token)) points.push(point);
    } else {
      for (const point of splitText(plainText(token))) points.push(point);
    }
  }
  flush();
  return { title, blocks };
}

function* listPoints(list) {
  for (const item of list.items) {
    for (const token of item.tokens) {
      if (token.type === "list") yield* listPoints(token);
      else yield* splitText(plainText(token));
    }
  }
}

function createMarkdownDeck(markdown, filename, target, audience) {
  const { title, blocks } = readMarkdown(markdown);
  if (!title && !blocks.length) return null;

  const name = title || filename.replace(/\.(md|markdown|txt)$/i, "").trim() || "Presentation";
  const points = blocks.reduce((total, block) => total + (block.points?.length || 0), 0);
  const pointsPerSlide = Math.min(6, Math.max(MIN_POINTS[audience], Math.ceil(points / (target - 1))));
  const slides = [{ type: "title", title: name }];

  for (const block of blocks) {
    if (block.points) {
      for (let start = 0; start < block.points.length; start += pointsPerSlide) {
        slides.push({
          type: "content_bullets",
          title: start ? block.section + " (continued)" : block.section,
          bullets: block.points.slice(start, start + pointsPerSlide),
        });
        if (slides.length > MAX_SLIDES) return { tooLong: true };
      }
      continue;
    }
    for (let column = 0; column < block.headers.length; column += 6) {
      for (let row = 0; row < Math.max(1, block.rows.length); row += 7) {
        slides.push({
          type: "data_table",
          title: row || column ? block.section + " (continued)" : block.section,
          headers: block.headers.slice(column, column + 6),
          rows: block.rows.slice(row, row + 7).map((cells) => cells.slice(column, column + 6)),
        });
        if (slides.length > MAX_SLIDES) return { tooLong: true };
      }
    }
  }
  return { title: name, slides };
}

module.exports = { createMarkdownDeck };
