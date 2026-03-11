import { readdirSync, statSync, readFileSync, writeFileSync } from "fs";
import { join, resolve, extname } from "path";

const [, , inputDir] = process.argv;

if (!inputDir) {
  console.error("Usage: node index.js <markdown-dir>");
  process.exit(1);
}

const dir = resolve(inputDir);
const files = readdirSync(dir).filter((f) => extname(f) === ".md");

if (files.length === 0) {
  console.log("No markdown files found.");
  process.exit(0);
}

let updated = 0;

for (const file of files) {
  const filePath = join(dir, file);
  const { birthtime } = statSync(filePath);
  const isoDate = birthtime.toISOString();

  const content = readFileSync(filePath, "utf8");
  const result = injectDate(content, isoDate);

  if (result === null) {
    console.warn(`Skipped ${file}: no frontmatter block found.`);
    continue;
  }

  if (result === content) {
    console.log(`Skipped ${file}: date already present.`);
    continue;
  }

  writeFileSync(filePath, result, "utf8");
  console.log(`Updated ${file}  (date: ${isoDate})`);
  updated++;
}

console.log(`\nDone. ${updated} file(s) updated.`);

// ---------------------------------------------------------------------------

/**
 * Injects a `date:` key into the YAML frontmatter of a markdown string.
 * Returns the modified string, the original string if `date` already exists,
 * or null if no frontmatter block is found.
 *
 * @param {string} content
 * @param {string} isoDate
 * @returns {string | null}
 */
function injectDate(content, isoDate) {
  // Frontmatter must start at the very beginning of the file.
  if (!content.startsWith("---")) {
    return null;
  }

  const closingIndex = content.indexOf("---", 3);
  if (closingIndex === -1) {
    return null;
  }

  const frontmatter = content.slice(3, closingIndex);

  // Don't overwrite an existing date field.
  if (/^date:/m.test(frontmatter)) {
    return content;
  }

  const updatedFrontmatter = frontmatter.trimEnd() + `\ndate: ${isoDate}\n`;
  return "---" + updatedFrontmatter + content.slice(closingIndex);
}
