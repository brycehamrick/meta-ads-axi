import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { COMMAND_NAMES } from "../dist/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const name = pkg.name;
const target = join(root, "skills", name, "SKILL.md");

if (existsSync(join(root, "SKILL.md"))) {
  console.error("Root SKILL.md found — remove it so it does not shadow skills/" + name + "/SKILL.md");
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(target, "utf8");
} catch {
  console.error(`skills/${name}/SKILL.md is missing.`);
  process.exit(1);
}

const problems = [];
const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
if (!fmMatch) {
  problems.push("SKILL.md must start with YAML frontmatter (--- ... ---)");
} else {
  let fm;
  try {
    fm = parse(fmMatch[1]);
  } catch (err) {
    problems.push(`frontmatter YAML failed to parse: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (fm) {
    if (fm.name !== name) problems.push(`frontmatter name is "${fm.name}", expected "${name}"`);
    if (typeof fm.description !== "string" || fm.description.length < 40) {
      problems.push("frontmatter description is missing or too short");
    } else if (/[\r\n]/.test(fm.description) || fm.description.length > 1024) {
      problems.push("frontmatter description must be a single line <= 1024 chars");
    }
  }
}

const body = raw.replace(/^---\r?\n[\s\S]*?---\r?\n/, "");
const mentioned = new Set(
  [...body.matchAll(/meta-ads-axi ([a-z][a-z0-9-]*)/g)].map((m) => m[1]),
);
for (const cmd of COMMAND_NAMES) {
  if (!mentioned.has(cmd)) problems.push(`SKILL.md does not mention "meta-ads-axi ${cmd}"`);
}
for (const cmd of mentioned) {
  if (!COMMAND_NAMES.includes(cmd)) problems.push(`SKILL.md mentions unknown command "meta-ads-axi ${cmd}"`);
}

const skillDirs = readdirSync(join(root, "skills"), { withFileTypes: true })
  .filter((e) => e.isDirectory() && existsSync(join(root, "skills", e.name, "SKILL.md")))
  .map((e) => e.name);
if (skillDirs.length !== 1 || skillDirs[0] !== name) {
  problems.push(`expected exactly one skill directory ["${name}"], found ${JSON.stringify(skillDirs)}`);
}

for (const envVar of [
  "META_ADS_ACCESS_TOKEN",
  "META_ADS_APP_SECRET",
  "META_ADS_APP_ID",
  "META_ADS_AD_ACCOUNT_ID",
  "META_ADS_BUSINESS_ID",
]) {
  if (!raw.includes(envVar)) problems.push(`SKILL.md does not document ${envVar}`);
}

if (problems.length > 0) {
  console.error(`skills/${name}/SKILL.md validation failed:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`skills/${name}/SKILL.md is valid (${COMMAND_NAMES.length} commands covered).`);
