import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { parseDocument } from "yaml";

const name = "clear-writing";
const skill = "skills/clear-writing/SKILL.md";
const packages = [
  [".claude-plugin/marketplace.json", ".claude-plugin/plugin.json", "claude"],
  [".agents/plugins/marketplace.json", ".codex-plugin/plugin.json", "codex"],
  [".cursor-plugin/marketplace.json", ".cursor-plugin/plugin.json"],
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readJson = (file: string) => {
  try {
    const value: unknown = JSON.parse(fs.readFileSync(file, "utf-8"));
    return isRecord(value) ? value : null;
  } catch (error) {
    throw new Error(
      `${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
};

const isLocalPath = (value: unknown): value is string =>
  typeof value === "string" &&
  value.startsWith("./") &&
  !value.split("/").includes("..");

const findSkills = (directory: string): string[] =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith(".")) {
      return findSkills(file);
    }
    return entry.name === "SKILL.md" && entry.isFile() ? [file] : [];
  });

const validSkills = (value: unknown, root: string) => {
  if (value === undefined) {
    return true;
  }
  const paths: unknown[] = Array.isArray(value) ? value : [value];
  return (
    paths.length > 0 &&
    paths.every(
      (file) =>
        isLocalPath(file) &&
        path.resolve(root, file) === path.join(root, "skills")
    )
  );
};

const readEntry = (root: string, marketplaceFile: string, codex: boolean) => {
  const marketplace = readJson(path.join(root, marketplaceFile));
  assert.ok(
    marketplace?.name === name,
    `${marketplaceFile}: expected marketplace name ${name}.`
  );
  const plugins: unknown[] = Array.isArray(marketplace.plugins)
    ? marketplace.plugins
    : [];
  const entries = plugins.filter(
    (entry): entry is Record<string, unknown> =>
      isRecord(entry) && entry.name === name
  );
  assert.ok(
    entries.length === 1,
    `${marketplaceFile}: expected one ${name} entry.`
  );
  const [entry] = entries;
  const local = isRecord(entry.source) ? entry.source : null;
  const source = codex ? local?.path : entry.source;
  const prefix =
    !codex && isRecord(marketplace.metadata)
      ? (marketplace.metadata.pluginRoot ?? ".")
      : ".";
  assert.ok(
    isLocalPath(source) &&
      (!codex || local?.source === "local") &&
      typeof prefix === "string" &&
      !path.isAbsolute(prefix) &&
      !prefix.split("/").includes("..") &&
      path.resolve(root, prefix, source) === root,
    `${marketplaceFile}: ${name} must point to the repository root as a local plugin.`
  );
  return entry;
};

const checkFrontmatter = (expected: string) => {
  const frontmatter = /^---\n(?<frontmatter>[\s\S]*?\n)---(?:\n|$)/u.exec(
    fs.readFileSync(expected, "utf-8").replaceAll("\r\n", "\n")
  )?.groups?.frontmatter;
  assert.ok(frontmatter !== undefined, `${skill}: expected YAML frontmatter.`);
  let metadata: unknown;
  try {
    const document = parseDocument(frontmatter);
    const diagnostic = document.errors[0] ?? document.warnings[0];
    if (diagnostic !== undefined) {
      throw diagnostic;
    }
    metadata = document.toJS();
  } catch (error) {
    throw new Error(
      `${skill}: invalid YAML frontmatter. ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
  assert.ok(
    isRecord(metadata) && metadata.name === name,
    `${skill}: expected frontmatter name ${name}.`
  );
  const { description } = metadata;
  assert.ok(
    typeof description === "string" && description.trim().length > 0,
    `${skill}: expected a non-empty frontmatter description.`
  );
  assert.ok(
    description[Symbol.iterator]().toArray().length <= 1024,
    `${skill}: frontmatter description exceeds 1024 characters.`
  );
};

const parseRelease = (value: unknown, source: string) => {
  const version = typeof value === "string" ? value : "";
  const fields =
    /^(?<year>[1-9]\d{3})\.(?<month>[1-9]\d?)\.(?<day>[1-9]\d?)-(?<sequence>[1-9]\d*)$/u.exec(
      version
    )?.groups;
  assert.ok(
    fields,
    `${source}: expected version in yyyy.M.d-seq format, got ${String(value)}.`
  );
  const year = Number(fields.year);
  const month = Number(fields.month) - 1;
  const day = Number(fields.day);
  const date = new Date(Date.UTC(year, month, day));
  assert.ok(
    date.getUTCFullYear() === year &&
      date.getUTCMonth() === month &&
      date.getUTCDate() === day,
    `${source}: expected a real calendar date in version ${version}.`
  );
  return { version, day: date.getTime(), sequence: BigInt(fields.sequence) };
};

const checkPackaging = (
  directory = path.join(import.meta.dirname, "../.."),
  previousVersion?: string
): string => {
  const root = path.resolve(directory);
  for (const file of [
    "marketplace.json",
    ".plugin/plugin.json",
    ".plugin/marketplace.json",
    ".github/plugin/plugin.json",
    ".github/plugin/marketplace.json",
  ]) {
    assert.ok(
      !fs.lstatSync(path.join(root, file), { throwIfNoEntry: false }),
      `Remove ${file}. It can take precedence over the native package.`
    );
  }
  const skills = path.join(root, "skills");
  const versions = packages.map(([marketplaceFile, manifestFile, format]) => {
    const entry = readEntry(root, marketplaceFile, format === "codex");
    const manifest = readJson(path.join(root, manifestFile));
    assert.ok(
      manifest?.name === name,
      `${manifestFile}: expected plugin name ${name}.`
    );
    const release = parseRelease(manifest.version, manifestFile);
    const { version } = release;
    assert.ok(
      entry.version === version,
      `${marketplaceFile}: expected entry version ${version}, got ${String(entry.version)}.`
    );
    assert.ok(
      format !== "claude" ||
        entry.strict !== false ||
        entry.skills === undefined,
      `${marketplaceFile}: a skills override requires strict mode with the native Claude manifest.`
    );
    assert.ok(
      (format !== "codex" || typeof manifest.skills === "string") &&
        [manifest.skills, entry.skills].every((value) =>
          validSkills(value, root)
        ),
      `${manifestFile} and ${marketplaceFile}: skills must resolve to the shared skills directory.`
    );
    return { manifestFile, ...release };
  });
  const [{ version, day, sequence }] = versions;
  for (const manifest of versions.slice(1)) {
    assert.ok(
      manifest.version === version,
      `${manifest.manifestFile}: expected version ${version}, got ${manifest.version}.`
    );
  }
  const portable = readJson(path.join(root, "plugin.json"));
  assert.ok(
    portable?.name === name &&
      portable.$schema ===
        "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    "plugin.json: expected the supported portable Agent Plugins manifest."
  );
  const portableRelease = parseRelease(portable.version, "plugin.json");
  assert.ok(
    portableRelease.version === version,
    `plugin.json: expected version ${version}, got ${portableRelease.version}.`
  );
  if (previousVersion !== undefined) {
    const previous = parseRelease(previousVersion, "previous version");
    assert.ok(
      day > previous.day ||
        (day === previous.day && sequence > previous.sequence),
      `Expected ${version} to be newer than ${previousVersion}.`
    );
  }
  const discovered =
    fs.lstatSync(skills, { throwIfNoEntry: false })?.isDirectory() === true
      ? findSkills(skills)
      : [];
  const expected = path.join(root, skill);
  assert.ok(
    discovered.length === 1 && discovered[0] === expected,
    `Expected only ${skill}, found ${
      discovered
        .map((file) => path.relative(root, file))
        .toSorted()
        .join(", ") || "none"
    }.`
  );
  checkFrontmatter(expected);
  return version;
};

try {
  console.log(
    `Packaging check passed for ${name} ${checkPackaging(process.argv[2], process.argv[3])}.`
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
