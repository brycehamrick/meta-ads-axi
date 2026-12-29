import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { COMMAND_NAMES } from "../src/index.js";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = join(repoRoot, "skills", "meta-ads-axi");
const skillPath = join(skillDir, "SKILL.md");
const raw = readFileSync(skillPath, "utf8");
const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")) as {
  name: string;
  files?: string[];
};

function frontmatter(): Record<string, unknown> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  if (!match) throw new Error("skills/meta-ads-axi/SKILL.md has no YAML frontmatter");
  return parse(match[1]!) as Record<string, unknown>;
}

const body = raw.replace(/^---\r?\n[\s\S]*?---\r?\n/, "");

function commandsMentioned(): string[] {
  return [...body.matchAll(/meta-ads-axi ([a-z][a-z0-9-]*)/g)].map((match) => match[1]!);
}

describe("skills/meta-ads-axi/SKILL.md", () => {
  it("has frontmatter that parses, with a name and single-line description <= 1024 chars", () => {
    let data: Record<string, unknown> | undefined;
    expect(() => {
      data = frontmatter();
    }).not.toThrow();
    expect(data!["name"]).toBe("meta-ads-axi");
    expect(typeof data!["description"]).toBe("string");
    const description = String(data!["description"]);
    expect(description).not.toMatch(/[\r\n]/);
    expect(description.length).toBeLessThanOrEqual(1024);
  });

  it("matches package name and directory name", () => {
    const name = frontmatter()["name"];
    expect(name).toBe(pkg.name);
    expect(name).toBe(basename(skillDir));
  });

  it("ships in the npm package and has no root SKILL.md shadowing it", () => {
    const shipped = (pkg.files ?? []).some(
      (entry) => entry === "skills" || skillPath.startsWith(join(repoRoot, entry)),
    );
    expect(shipped).toBe(true);
    expect(existsSync(join(repoRoot, "SKILL.md"))).toBe(false);
    const skills = readdirSync(join(rootDir(), "skills"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .filter((entry) => existsSync(join(rootDir(), "skills", entry.name, "SKILL.md")))
      .map((entry) => entry.name);
    expect(skills).toEqual(["meta-ads-axi"]);
  });

  it("mentions every registered command and no stale commands", () => {
    const mentioned = new Set(commandsMentioned());
    expect(COMMAND_NAMES.filter((cmd) => !mentioned.has(cmd))).toEqual([]);
    expect([...mentioned].filter((cmd) => !COMMAND_NAMES.includes(cmd))).toEqual([]);
  });

  it("documents every META_ADS_* env variable", () => {
    for (const envVar of [
      "META_ADS_ACCESS_TOKEN",
      "META_ADS_APP_SECRET",
      "META_ADS_APP_ID",
      "META_ADS_AD_ACCOUNT_ID",
      "META_ADS_BUSINESS_ID",
    ]) {
      expect(raw).toContain(envVar);
    }
  });
});

function rootDir(): string {
  return repoRoot;
}
