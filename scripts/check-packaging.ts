import fs from "node:fs";
import path from "node:path";

const name = "clear-writing";
const skill = "skills/clear-writing/SKILL.md";
const packages = [
  [".claude-plugin/marketplace.json", ".claude-plugin/plugin.json", "claude"],
  [".agents/plugins/marketplace.json", ".codex-plugin/plugin.json", "codex"],
  [".cursor-plugin/marketplace.json", ".cursor-plugin/plugin.json"],
] as const;

function readJson(file: string) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function requireCondition(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function isLocalPath(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("./") && !value.split("/").includes("..");
}

function findSkills(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory() && !entry.name.startsWith(".")) return findSkills(file);
    return entry.name === "SKILL.md" && entry.isFile() ? [file] : [];
  });
}

function checkPackaging(root: string): string {
  const shadowingPaths = [
    "plugin.json",
    "marketplace.json",
    ".plugin/plugin.json",
    ".plugin/marketplace.json",
    ".github/plugin/plugin.json",
    ".github/plugin/marketplace.json",
  ];
  for (const file of shadowingPaths) {
    requireCondition(
      !fs.lstatSync(path.join(root, file), { throwIfNoEntry: false }),
      `Remove ${file}. It can take precedence over the native package.`,
    );
  }

  const versions = packages.map(([marketplaceFile, manifestFile, format]) => {
    const marketplace = readJson(path.join(root, marketplaceFile));
    requireCondition(marketplace?.name === name, `${marketplaceFile}: expected marketplace name ${name}.`);
    const entries = Array.isArray(marketplace.plugins)
      ? marketplace.plugins.filter((entry: { name?: unknown }) => entry?.name === name)
      : [];
    requireCondition(entries.length === 1, `${marketplaceFile}: expected one ${name} entry.`);
    const [entry] = entries;
    const codex = format === "codex";
    const source = codex ? entry.source?.path : entry.source;
    const prefix = codex ? "." : marketplace.metadata?.pluginRoot ?? ".";
    requireCondition(
      isLocalPath(source) && (!codex || entry.source?.source === "local") &&
        typeof prefix === "string" && !path.isAbsolute(prefix) &&
        !prefix.split("/").includes("..") && path.resolve(root, prefix, source) === root,
      `${marketplaceFile}: ${name} must point to the repository root as a local plugin.`,
    );

    const pluginRoot = path.resolve(root, prefix, source);
    const manifest = readJson(path.join(pluginRoot, manifestFile));
    requireCondition(manifest?.name === name, `${manifestFile}: expected plugin name ${name}.`);
    requireCondition(
      typeof manifest.version === "string" &&
        /^[0-9]{4}\.(?:0[1-9]|1[0-2])\.(?:0[1-9]|[12][0-9]|3[01])-[1-9][0-9]*$/.test(manifest.version),
      `${manifestFile}: expected version in yyyy.MM.dd-seq format, got ${manifest.version}.`,
    );
    const dateTime = `${manifest.version.slice(0, 10).replaceAll(".", "-")}T00:00:00.000Z`;
    requireCondition(
      new Date(dateTime).toJSON() === dateTime,
      `${manifestFile}: expected a real calendar date in version ${manifest.version}.`,
    );
    requireCondition(
      entry.version === manifest.version,
      `${marketplaceFile}: expected entry version ${manifest.version}, got ${entry.version}.`,
    );

    requireCondition(
      format !== "claude" || entry.strict !== false || entry.skills === undefined,
      `${marketplaceFile}: a skills override requires strict mode with the native Claude manifest.`,
    );
    const skillPaths = [manifest.skills, entry.skills].filter((value) => value !== undefined).flat();
    requireCondition(
      (!codex || typeof manifest.skills === "string") && skillPaths.every(
        (value) => isLocalPath(value) && path.resolve(pluginRoot, value) === path.join(pluginRoot, "skills"),
      ) && manifest.skills?.length !== 0 && entry.skills?.length !== 0,
      `${manifestFile} and ${marketplaceFile}: skills must resolve to the shared skills directory.`,
    );
    return { manifestFile, version: manifest.version };
  });

  const [{ version }] = versions;
  for (const manifest of versions.slice(1)) {
    requireCondition(
      manifest.version === version,
      `${manifest.manifestFile}: expected version ${version}, got ${manifest.version}.`,
    );
  }

  const skills = path.join(root, "skills");
  const discovered = fs.existsSync(skills) ? findSkills(skills) : [];
  const expected = path.join(root, skill);
  requireCondition(
    discovered.length === 1 && discovered[0] === expected,
    `Expected only ${skill}, found ${discovered.map((file) => path.relative(root, file)).sort().join(", ") || "none"}.`,
  );

  const frontmatter = fs.readFileSync(expected, "utf8").replaceAll("\r\n", "\n")
    .match(/^---\n(?<frontmatter>[\s\S]*?\n)---(?:\n|$)/)?.groups?.frontmatter;
  const names = frontmatter?.match(/^name[ \t]*:.*$/gm) ?? [];
  requireCondition(
    names.length === 1 && /^name[ \t]*:[ \t]+(?:clear-writing|"clear-writing"|'clear-writing')[ \t]*(?:[ \t]+#.*)?$/.test(names[0]),
    `${skill}: expected frontmatter name ${name}.`,
  );

  const descriptions = [...(frontmatter ?? "").matchAll(
    /^description[ \t]*:[ \t]*(?<inline>[^\n]*)\n(?<continuation>(?:(?:[ \t]+[^\n]*)?\n)*)/gm,
  )];
  const { inline, continuation } = descriptions[0]?.groups ?? {};
  const firstLine = frontmatter?.match(
    /^description[ \t]*:(?:[ \t\n]|#[^\n]*\n)*(?:[!&][^ \t\n]*[ \t\n](?:[ \t\n]|#[^\n]*\n)*){0,2}(?:(?<!\n)|(?=-[ \t\n]))(?<firstLine>[^ \t\n#][^\n]*)/m,
  )?.groups?.firstLine ?? "";
  const marker = firstLine.match(/^(?<marker>\[|\{|[?-](?=[ \t]|$))/)?.groups?.marker;
  requireCondition(
    !marker && !/^(?:(?:"(?:[^"\\]|\\[^\n])*"|'(?:[^']|'')*')[ \t]*|(?!["'|>])(?:(?![ \t]#)[^\n])*?):(?=[ \t]|$)/
      .test(firstLine),
    `${skill}: expected frontmatter description text, got a YAML ${marker === "[" || marker === "{" ? "flow" : "block"} ${marker === "[" || marker === "-" ? "sequence" : "mapping"}.`,
  );
  const description = inline?.trim() || continuation?.trim();
  requireCondition(
    descriptions.length === 1 && description &&
      !/^(?:null|~|''|"")(?:[ \t]+#.*)?$/i.test(description) && !description.startsWith("#") &&
      (!/^[|>]/.test(inline.trim()) || continuation.trim()),
    `${skill}: expected a non-empty frontmatter description.`,
  );

  const value = `${inline}\n${continuation}`;
  const block = value.match(
    /^(?:[ \t]*\n)* *(?<style>[|>])(?<indicators>[1-9+-]{0,2})(?:[ \t]+#.*)?[ \t]*\n(?<body>[\s\S]*)$/,
  );
  let content;
  if (block?.groups) {
    const { style, indicators, body } = block.groups;
    const indent = Number(indicators.match(/(?<width>[1-9])/)?.groups?.width ??
      body.match(/^(?<spaces> +)(?=[^ \n])/m)?.groups?.spaces.length ?? 1);
    content = body.replace(new RegExp(`^ {0,${indent - 1}}[^ \n][\\s\\S]*`, "m"), "")
      .replace(new RegExp(`^ {1,${indent}}`, "gm"), "");
    if (!indicators.includes("+")) {
      content = content.replace(/\n+$/, indicators.includes("-") ? "" : "\n");
    }
    if (style === ">") {
      content = content.replace(/^(?<line>[^ \t\n][^\n]*)\n(?=\n+[^ \t\n])/gm, "$<line>");
    }
  } else {
    const flow = value.replace(/^[ \t\n]+|[ \t\n]+$/g, "");
    const quoted = flow.match(/^(?:'(?<single>(?:[^']|'')*)'|"(?<double>(?:[^"\\]|\\[\s\S])*)")(?=[ \t\n]*(?:#|$))/);
    if (quoted?.groups?.double !== undefined) {
      content = quoted.groups.double
        .replace(/\\(?:U[\da-fA-F]{8}|u[\da-fA-F]{4}|x[\da-fA-F]{2}|[^\n])/g, ".")
        .replace(/\\\n(?<blankLines>(?:[ \t]*\n)*)[ \t]*/g,
          (_, _blankLines, _offset, _input, { blankLines }) => ".".repeat(blankLines.split("\n").length - 1));
    } else {
      content = quoted?.groups?.single?.replaceAll("''", "'") ??
        flow.replace(/(?:^|[ \t]+)#.*$/gm, "").replace(/[ \t\n]+$/, "");
    }
    requireCondition(
      quoted || !/^[ \t\n]*(?:&[^ \t\n]+[ \t\n]+)?(?:true|True|TRUE|false|False|FALSE|[+-]?[0-9]+)$/.test(content),
      `${skill}: expected frontmatter description text, got a YAML boolean or decimal integer.`,
    );
    requireCondition(
      quoted || !/^[ \t\n]*(?:&[^ \t\n]+[ \t\n]+)?(?:[+-]?(?:(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][+-]?[0-9]+)?|\.(?:inf|Inf|INF))|\.(?:nan|NaN|NAN))$/.test(content),
      `${skill}: expected frontmatter description text, got a YAML float.`,
    );
    content = content.replace(/[ \t]*\n[ \t]*/g, "\n").replace(/(?<!\n)\n(?=\n)/g, "");
  }
  requireCondition([...content].length <= 1024, `${skill}: frontmatter description exceeds 1024 characters.`);

  return version;
}

try {
  const root = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, ".."));
  const version = checkPackaging(root);
  console.log(`Packaging check passed for ${name} ${version}.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
