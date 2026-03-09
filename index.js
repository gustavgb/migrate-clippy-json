import { readFileSync, mkdirSync, writeFileSync } from "fs";
import { join, resolve } from "path";

const [, , inputPath, outputPath] = process.argv;

if (!inputPath || !outputPath) {
  console.error("Usage: node index.js <input.json> <output-dir>");
  process.exit(1);
}

// --- Read & parse input ---------------------------------------------------

const raw = readFileSync(resolve(inputPath), "utf8");

/** @type {{ idCounter: number, bookmarks: { id: number, title: string, tags: string, note: string, aiSummary: string, url: string }[] }} */
const data = JSON.parse(raw);

if (typeof data.idCounter !== "number" || !Array.isArray(data.bookmarks)) {
  console.error("Invalid input: expected { idCounter, bookmarks[] }");
  process.exit(1);
}

// --- Prepare output directories -------------------------------------------

const outDir = resolve(outputPath);
const bookmarksDir = join(outDir, "bookmarks");

mkdirSync(bookmarksDir, { recursive: true });

// --- Write clippy.json ----------------------------------------------------

const clippyJson = JSON.stringify({ idCounter: data.idCounter }, null, 2);
writeFileSync(join(outDir, "clippy.json"), clippyJson, "utf8");
console.log(`Wrote clippy.json  (idCounter: ${data.idCounter})`);

// --- Write one markdown file per bookmark ---------------------------------

for (const bookmark of data.bookmarks) {
  const md = buildMarkdown(bookmark);
  const filePath = join(bookmarksDir, `${bookmark.id}.md`);
  writeFileSync(filePath, md, "utf8");
}

console.log(`Wrote ${data.bookmarks.length} bookmark(s) to ${bookmarksDir}`);

// --- Helpers --------------------------------------------------------------

/**
 * Builds the markdown content for a single bookmark.
 *
 * @param {{ id: number, title: string, tags: string[], note: string, aiSummary: string, url: string }} bookmark
 * @returns {string}
 */
function buildMarkdown({ id, title, url, tags, note, summary }) {
  const lines = [
    "---",
    `id: ${id}`,
    `title: ${title}`,
    `url: ${url}`,
    `tags: ${tags.join(", ")}`,
    "---",
    "",
  ];

  if (note) {
    lines.push("# Note", "", note, "");
  }

  if (summary) {
    lines.push("# AI Summary", "", summary);
  }

  return lines.join("\n");
}
