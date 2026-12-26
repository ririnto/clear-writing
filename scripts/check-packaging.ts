import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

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

const blockText = (groups: Record<string, string>) => {
  const { style, indicators, body } = groups;
  const indent = Number(
    /(?<width>[1-9])/u.exec(indicators)?.groups?.width ??
      /^(?<spaces> +)(?=[^ \n])/mu.exec(body)?.groups?.spaces.length ??
      1
  );
  let content = body
    .replace(new RegExp(`^ {0,${indent - 1}}[^ \n][\\s\\S]*`, "mu"), "")
    .replaceAll(new RegExp(`^ {1,${indent}}`, "gmu"), "");
  if (!indicators.includes("+")) {
    content = content.replace(/\n+$/u, indicators.includes("-") ? "" : "\n");
  }
  if (style === ">") {
    content = content.replaceAll(
      /^(?<line>[^ \t\n][^\n]*)\n(?=\n+[^ \t\n])/gmu,
      "$<line>"
    );
  }
  return content;
};

const flowText = (value: string) => {
  const flow = value.replaceAll(/^[ \t\n]+|[ \t\n]+$/gu, "");
  const quoted =
    /^(?:'(?<single>(?:[^']|'')*)'|"(?<double>(?:[^"\\]|\\[\s\S])*)")(?=[ \t\n]*(?:#|$))/u.exec(
      flow
    );
  assert.ok(
    quoted !== null || !/^['"]/u.test(flow),
    `${skill}: invalid quoted frontmatter description.`
  );
  const content =
    quoted?.groups?.double === undefined
      ? (quoted?.groups?.single?.replaceAll("''", "'") ??
        flow.replaceAll(/(?:^|[ \t]+)#.*$/gmu, "").replace(/[ \t\n]+$/u, ""))
      : quoted.groups.double
          .replaceAll(
            /\\(?:U[\da-fA-F]{8}|u[\da-fA-F]{4}|x[\da-fA-F]{2}|[^\n])/gu,
            "."
          )
          .replaceAll(
            /\\\n(?<blankLines>(?:[ \t]*\n)*)[ \t]*/gu,
            (
              _,
              _blankLines,
              _offset,
              _input,
              { blankLines }: { blankLines: string }
            ) => ".".repeat(blankLines.split("\n").length - 1)
          );
  assert.ok(
    quoted !== null ||
      !/^[ \t\n]*(?:&[^ \t\n]+[ \t\n]+)?(?:true|True|TRUE|false|False|FALSE|[+-]?[0-9]+)$/u.test(
        content
      ),
    `${skill}: expected frontmatter description text, got a YAML boolean or decimal integer.`
  );
  assert.ok(
    quoted !== null ||
      !/^[ \t\n]*(?:&[^ \t\n]+[ \t\n]+)?(?:[+-]?(?:(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][+-]?[0-9]+)?|\.(?:inf|Inf|INF))|\.(?:nan|NaN|NAN))$/u.test(
        content
      ),
    `${skill}: expected frontmatter description text, got a YAML float.`
  );
  return content
    .replaceAll(/[ \t]*\n[ \t]*/gu, "\n")
    .replaceAll(/(?<!\n)\n(?=\n)/gu, "");
};

const checkDescriptionShape = (frontmatter: string) => {
  const firstLine =
    /^description[ \t]*:(?:[ \t\n]|#[^\n]*\n)*(?:[!&][^ \t\n]*[ \t\n](?:[ \t\n]|#[^\n]*\n)*){0,2}(?:(?<!\n)|(?=-[ \t\n]))(?<firstLine>[^ \t\n#][^\n]*)/mu.exec(
      frontmatter
    )?.groups?.firstLine ?? "";
  const marker = /^(?<marker>\[|\{|[?-](?=[ \t]|$))/u.exec(firstLine)?.groups
    ?.marker;
  assert.ok(
    marker === undefined &&
      !/^(?:(?:"(?:[^"\\]|\\[^\n])*"|'(?:[^']|'')*')[ \t]*|(?!["'|>])(?:(?![ \t]#)[^\n])*?):(?=[ \t]|$)/u.test(
        firstLine
      ),
    `${skill}: expected frontmatter description text, got a YAML ${marker === "[" || marker === "{" ? "flow" : "block"} ${marker === "[" || marker === "-" ? "sequence" : "mapping"}.`
  );
};

const checkFrontmatter = (expected: string) => {
  const frontmatter =
    /^---\n(?<frontmatter>[\s\S]*?\n)---(?:\n|$)/u.exec(
      fs.readFileSync(expected, "utf-8").replaceAll("\r\n", "\n")
    )?.groups?.frontmatter ?? "";
  const names = frontmatter.match(/^name[ \t]*:.*$/gmu) ?? [];
  assert.ok(
    names.length === 1 &&
      /^name[ \t]*:[ \t]+(?:clear-writing|"clear-writing"|'clear-writing')[ \t]*(?:[ \t]+#.*)?$/u.test(
        names[0]
      ),
    `${skill}: expected frontmatter name ${name}.`
  );
  const descriptions = [
    ...frontmatter.matchAll(
      /^description[ \t]*:[ \t]*(?<inline>[^\n]*)\n(?<continuation>(?:(?:[ \t]+[^\n]*)?\n)*)/gmu
    ),
  ];
  const { inline = "", continuation = "" } = descriptions.at(0)?.groups ?? {};
  checkDescriptionShape(frontmatter);
  const description = inline.trim() || continuation.trim();
  assert.ok(
    descriptions.length === 1 &&
      description &&
      !/^(?:null|~|''|"")(?:[ \t]+#.*)?$/iu.test(description) &&
      !description.startsWith("#") &&
      (!/^[|>]/u.test(inline.trim()) || continuation.trim()),
    `${skill}: expected a non-empty frontmatter description.`
  );
  const value = `${inline}\n${continuation}`;
  const block =
    /^(?:[ \t]*\n)* *(?<style>[|>])(?<indicators>[1-9+-]{0,2})(?:[ \t]+#.*)?[ \t]*\n(?<body>[\s\S]*)$/u.exec(
      value
    );
  const content = block?.groups ? blockText(block.groups) : flowText(value);
  assert.ok(
    content[Symbol.iterator]().toArray().length <= 1024,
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
  directory = path.join(import.meta.dirname, ".."),
  previousVersion?: string
): string => {
  const root = path.resolve(directory);
  for (const file of [
    "plugin.json",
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
  if (previousVersion !== undefined) {
    const previous = parseRelease(previousVersion, "previous version");
    assert.ok(
      day > previous.day ||
        (day === previous.day && sequence > previous.sequence),
      `Expected ${version} to be newer than ${previousVersion}.`
    );
  }
  const discovered = fs.existsSync(skills) ? findSkills(skills) : [];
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
