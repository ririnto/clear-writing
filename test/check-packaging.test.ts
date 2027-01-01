import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const plugin = { name: "clear-writing", version: "2026.11.27-1" };
const marketplace = {
  name: "clear-writing",
  plugins: [{ ...plugin, source: "./" }],
};

type PackagingCase = [
  label: string,
  changes: Record<string, object | string | null>,
  status: 0 | 1,
  output: RegExp | undefined,
  version?: string,
  previousVersion?: string,
];

const cases: PackagingCase[] = [
  [
    "rejects a manifest containing null",
    { ".cursor-plugin/plugin.json": "null" },
    1,
    /\.cursor-plugin\/plugin\.json.*expected plugin name/u,
  ],
  [
    "rejects an empty list of skill paths",
    { ".claude-plugin/plugin.json": { ...plugin, skills: [] } },
    1,
    /shared skills directory/u,
  ],
  ["accepts aligned versions and one skill", {}, 0, /2026\.11\.27-1\./u],
  ["accepts a multi-digit sequence", {}, 0, undefined, "2026.11.27-12"],
  ["accepts a valid leap day", {}, 0, undefined, "2024.2.29-1"],
  ["accepts the last day of April", {}, 0, undefined, "2026.4.30-12"],
  ["accepts a leap century", {}, 0, undefined, "2000.2.29-1"],
  ["accepts a single-digit month", {}, 0, undefined, "2026.1.12-12"],
  ...[
    "2026.2.29-1",
    "2100.2.29-1",
    "2026.4.31-1",
    "2026.13.1-1",
    "2026.12.32-1",
  ].map<PackagingCase>((version) => [
    `rejects nonexistent calendar date in ${version} even when versions match`,
    {},
    1,
    /\.claude-plugin\/plugin\.json.*expected a real calendar date/u,
    version,
  ]),
  ["accepts a single-digit month and day", {}, 0, undefined, "2026.1.2-1"],
  ["accepts a single-digit day", {}, 0, undefined, "2026.12.1-1"],
  [
    "accepts sequence 10 after 9",
    {},
    0,
    undefined,
    "2026.12.1-10",
    "2026.12.1-9",
  ],
  [
    "accepts a sequence reset in October",
    {},
    0,
    undefined,
    "2026.10.1-1",
    "2026.9.30-10",
  ],
  [
    "rejects sequence 9 after 10",
    {},
    1,
    /newer than/u,
    "2026.12.1-9",
    "2026.12.1-10",
  ],
  [
    "rejects a repeated release",
    {},
    1,
    /newer than/u,
    "2026.12.1-10",
    "2026.12.1-10",
  ],
  [
    "rejects an earlier date despite a higher sequence",
    {},
    1,
    /newer than/u,
    "2026.9.30-10",
    "2026.10.1-1",
  ],
  [
    "rejects a padded previous version",
    {},
    1,
    /previous version.*expected version/u,
    "2026.12.1-10",
    "2026.12.01-9",
  ],
  ...[
    "0026.1.2-1",
    "2026.01.2-1",
    "2026.12.01-1",
    "2026.01.02-1",
    "2026.0.1-1",
    "2026.1.0-1",
    "2026.11.27.01",
    "2026.11.27",
    "2026.11.27-01",
    "2026.11.27-1.2",
    "2026.11.27-0",
    "2026.11.27-1+build",
    "2026.11.27-1-preview",
    "2026.11.27-1\n",
  ].map<PackagingCase>((version) => [
    `rejects version ${version} even when versions match`,
    {},
    1,
    /\.claude-plugin\/plugin\.json.*expected version in yyyy\.M\.d-seq format/u,
    version,
  ]),
  [
    "rejects a version mismatch",
    {
      ".codex-plugin/plugin.json": {
        ...plugin,
        version: "2026.11.27-2",
        skills: "./skills/",
      },
      ".agents/plugins/marketplace.json": {
        ...marketplace,
        plugins: [
          {
            ...plugin,
            version: "2026.11.27-2",
            source: { source: "local", path: "./" },
          },
        ],
      },
    },
    1,
    /\.codex-plugin\/plugin\.json.*expected version 2026\.11\.27-1/u,
  ],
  [
    "rejects a different plugin name",
    {
      ".cursor-plugin/plugin.json": { ...plugin, name: "other" },
    },
    1,
    /\.cursor-plugin\/plugin\.json.*expected plugin name/u,
  ],
  [
    "rejects a root manifest without a recognized portable schema",
    { "plugin.json": plugin },
    1,
    /plugin\.json.*supported portable Agent Plugins manifest/u,
  ],
  [
    "rejects a higher-priority Copilot manifest",
    {
      ".plugin/plugin.json": { ...plugin, name: "other" },
    },
    1,
    /Remove \.plugin\/plugin\.json/u,
  ],
  [
    "rejects a higher-priority Copilot marketplace",
    {
      ".github/plugin/marketplace.json": { name: "other", plugins: [] },
    },
    1,
    /Remove \.github\/plugin\/marketplace\.json/u,
  ],
  [
    "rejects a marketplace that points away from the plugin",
    {
      ".claude-plugin/marketplace.json": {
        ...marketplace,
        plugins: [{ name: "clear-writing", source: "./missing" }],
      },
    },
    1,
    /\.claude-plugin\/marketplace\.json.*repository root/u,
  ],
  [
    "rejects a conflicting Claude marketplace skills override",
    {
      ".claude-plugin/marketplace.json": {
        ...marketplace,
        plugins: [
          { ...marketplace.plugins[0], strict: false, skills: "./skills" },
        ],
      },
    },
    1,
    /\.claude-plugin\/marketplace\.json.*skills override requires strict mode/u,
  ],
  [
    "rejects a Cursor prefix that moves the package",
    {
      ".cursor-plugin/marketplace.json": {
        ...marketplace,
        metadata: { pluginRoot: "./missing" },
      },
    },
    1,
    /\.cursor-plugin\/marketplace\.json.*repository root/u,
  ],
  [
    "rejects a non-local Codex marketplace source",
    {
      ".agents/plugins/marketplace.json": {
        ...marketplace,
        plugins: [
          { name: "clear-writing", source: { source: "git", path: "./" } },
        ],
      },
    },
    1,
    /\.agents\/plugins\/marketplace\.json.*local plugin/u,
  ],
  [
    "rejects a stale marketplace entry version",
    {
      ".cursor-plugin/marketplace.json": {
        ...marketplace,
        plugins: [{ ...marketplace.plugins[0], version: "2026.11.26-1" }],
      },
    },
    1,
    /\.cursor-plugin\/marketplace\.json.*expected entry version 2026\.11\.27-1/u,
  ],
  [
    "rejects a marketplace entry without a version",
    {
      ".cursor-plugin/marketplace.json": {
        ...marketplace,
        plugins: [{ name: "clear-writing", source: "./" }],
      },
    },
    1,
    /\.cursor-plugin\/marketplace\.json.*expected entry version 2026\.11\.27-1/u,
  ],
  [
    "rejects a Codex skills path that hides the packaged skill",
    {
      ".codex-plugin/plugin.json": { ...plugin, skills: "./missing" },
    },
    1,
    /\.codex-plugin\/plugin\.json.*shared skills directory/u,
  ],
  [
    "rejects a missing skill",
    { "skills/clear-writing/SKILL.md": null },
    1,
    /Expected only skills\/clear-writing/u,
  ],
  [
    "rejects a second discoverable skill",
    {
      "skills/extra/nested/SKILL.md":
        "---\nname: nested\ndescription: Another fixture.\n---\n",
    },
    1,
    /skills[\\/]extra[\\/]nested[\\/]SKILL\.md/u,
  ],
  [
    "rejects missing skill discovery metadata",
    {
      "skills/clear-writing/SKILL.md": "---\nname: clear-writing\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a blank skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: '' # Empty\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects an empty flow sequence as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: []\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects an indented flow sequence as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription:\n  [Draft, revise]\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a tagged and anchored flow sequence as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: !!seq &fixture\n# Writing tasks\n  [Draft]\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects an indented block sequence as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription:\n  - Draft\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a tagged and anchored indentless block sequence as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: !!seq &fixture\n# Writing tasks\n- Draft\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "accepts a quoted skill description that looks like a flow sequence",
    {
      "skills/clear-writing/SKILL.md":
        '---\nname: clear-writing\ndescription: "[]"\n---\n',
    },
    0,
    undefined,
  ],
  [
    "rejects a flow mapping as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: {task: draft}\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a tagged and anchored flow mapping as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: !!map &fixture\n  {}\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a block mapping as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription:\n  task: draft\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a block mapping with a quoted key as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        '---\nname: clear-writing\ndescription:\n  "task: name": draft\n---\n',
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "rejects a block mapping with an explicit key as a skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription:\n  ? task\n  : draft\n---\n",
    },
    1,
    /expected a non-empty frontmatter description/u,
  ],
  [
    "accepts a quoted skill description that looks like a flow mapping",
    {
      "skills/clear-writing/SKILL.md":
        '---\nname: clear-writing\ndescription: "{task: draft}"\n---\n',
    },
    0,
    undefined,
  ],
  ...['"Draft and revise', "\n  'Draft and revise"].map<PackagingCase>(
    (value) => [
      `rejects an unterminated quoted skill description ${JSON.stringify(value)}`,
      {
        "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${value}\n---\n`,
      },
      1,
      /invalid YAML frontmatter/u,
    ]
  ),
  ...["*missing", '"Draft \\q revise"'].map<PackagingCase>((value) => [
    `rejects invalid YAML frontmatter ${JSON.stringify(value)}`,
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${value}\n---\n`,
    },
    1,
    /invalid YAML frontmatter/u,
  ]),
  [
    "accepts a quoted skill description spanning lines",
    {
      "skills/clear-writing/SKILL.md":
        '---\nname: clear-writing\ndescription: "Draft prose\n  and revise it."\n---\n',
    },
    0,
    undefined,
  ],
  [
    "accepts a folded skill description that looks like a block mapping",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: >-\n  task: draft\n---\n",
    },
    0,
    undefined,
  ],
  [
    "accepts a plain skill description with colons in a URL and a comment",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: See https://example.com # task: draft\n---\n",
    },
    0,
    undefined,
  ],
  ...[
    "true",
    "42",
    "true # Comment",
    "42 # Comment",
    "\n  -042",
    "&fixture FALSE",
  ].map<PackagingCase>((value) => [
    `rejects non-string scalar description ${JSON.stringify(value)}`,
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${value}\n---\n`,
    },
    1,
    /expected a non-empty frontmatter description/u,
  ]),
  ...[
    '"true"',
    "'42'",
    "true is a boolean.",
    "true\n  is a boolean.",
    ">-\n  true",
    "|-\n  42",
    "TrUe",
    "42#draft",
    "!!str true",
  ].map<PackagingCase>((value) => [
    `accepts scalar description text ${JSON.stringify(value)}`,
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${value}\n---\n`,
    },
    0,
    undefined,
  ]),
  ...[
    "1.5",
    "+.5",
    "-1.",
    "1e+3",
    "-2.5E-4 # Comment",
    "\n  1.5",
    ".inf",
    "&fixture\n  -.Inf",
    "+.INF",
    ".nan",
    ".NaN",
    ".NAN",
  ].map<PackagingCase>((value) => [
    `rejects floating-point description ${JSON.stringify(value)}`,
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${value}\n---\n`,
    },
    1,
    /expected a non-empty frontmatter description/u,
  ]),
  ...[
    '"1.5"',
    "'1.5'",
    "Use version 1.5.",
    "1.5 is supported.",
    "1.5#draft",
    ".iNF",
    "+.nan",
    "!!str 1.5",
    ">-\n  1.5",
  ].map<PackagingCase>((value) => [
    `accepts floating-point description text ${JSON.stringify(value)}`,
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${value}\n---\n`,
    },
    0,
    undefined,
  ]),
  [
    "accepts a plain skill description of 1024 characters",
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${"a".repeat(1024)}\n---\n`,
    },
    0,
    undefined,
  ],
  [
    "rejects a plain skill description of 1025 characters",
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: ${"a".repeat(1025)}\n---\n`,
    },
    1,
    /frontmatter description exceeds 1024 characters/u,
  ],
  [
    "accepts a quoted skill description at the limit",
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: "${"🌱".repeat(1023)}\\x23" # Comment\n---\n`,
    },
    0,
    undefined,
  ],
  [
    "accepts an indented skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription:\n  A fixture.\n---\n",
    },
    0,
    undefined,
  ],
  [
    "accepts a folded skill description",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: >-\n  [Draft, revise]\n---\n",
    },
    0,
    undefined,
  ],
  [
    "accepts a folded skill description containing a sequence marker",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription: >-\n  - Draft\n---\n",
    },
    0,
    undefined,
  ],
  [
    "accepts a plain skill description starting with a dash and no space",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: clear-writing\ndescription:\n  -draft is an option.\n---\n",
    },
    0,
    undefined,
  ],
  [
    "accepts a folded skill description at the limit",
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: >-\n  ${"a".repeat(511)}\n  ${"b".repeat(512)}\n---\n`,
    },
    0,
    undefined,
  ],
  [
    "rejects a folded skill description over the limit",
    {
      "skills/clear-writing/SKILL.md": `---\nname: clear-writing\ndescription: >\n  ${"a".repeat(511)}\n  ${"b".repeat(512)}\n---\n`,
    },
    1,
    /frontmatter description exceeds 1024 characters/u,
  ],
  [
    "rejects a renamed skill",
    {
      "skills/clear-writing/SKILL.md":
        "---\nname: other\ndescription: A fixture.\n---\n",
    },
    1,
    /expected frontmatter name/u,
  ],
];

await Promise.all(
  cases.map(
    async ([
      label,
      changes,
      status,
      output,
      version = plugin.version,
      previousVersion,
    ]) => {
      await test(label, (context) => {
        const manifest = { ...plugin, version };
        const catalog = {
          ...marketplace,
          plugins: [{ ...manifest, source: "./" }],
        };
        const fixture = {
          "plugin.json": {
            ...manifest,
            $schema:
              "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
          },
          ".claude-plugin/plugin.json": manifest,
          ".claude-plugin/marketplace.json": catalog,
          ".codex-plugin/plugin.json": { ...manifest, skills: "./skills/" },
          ".agents/plugins/marketplace.json": {
            ...catalog,
            plugins: [{ ...manifest, source: { source: "local", path: "./" } }],
          },
          ".cursor-plugin/plugin.json": manifest,
          ".cursor-plugin/marketplace.json": catalog,
          "skills/clear-writing/SKILL.md":
            "---\r\nname: 'clear-writing'\r\ndescription: A fixture.\r\n---\r\n",
        };
        const root = fs.mkdtempSync(
          path.join(os.tmpdir(), "clear-writing-packaging-")
        );
        context.after(() => {
          fs.rmSync(root, { recursive: true, force: true });
        });
        for (const [relativePath, data] of Object.entries({
          ...fixture,
          ...changes,
        })) {
          if (data !== null) {
            const file = path.join(root, relativePath);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(
              file,
              typeof data === "string" ? data : JSON.stringify(data)
            );
          }
        }
        const result = spawnSync(
          process.execPath,
          [
            path.join(import.meta.dirname, "checks/check-packaging.ts"),
            root,
            ...(previousVersion === undefined ? [] : [previousVersion]),
          ],
          {
            encoding: "utf-8",
          }
        );
        assert.ifError(result.error);
        assert.equal(result.status, status, result.stderr);
        if (output !== undefined) {
          assert.match(status === 0 ? result.stdout : result.stderr, output);
        }
      });
    }
  )
);

await test("rejects a skills directory outside the package", (context) => {
  const fixture = fs.mkdtempSync(
    path.join(os.tmpdir(), "clear-writing-packaging-")
  );
  context.after(() => {
    fs.rmSync(fixture, { recursive: true, force: true });
  });
  const root = path.join(fixture, "package");
  const external = path.join(fixture, "external-skills");
  const repository = path.join(import.meta.dirname, "..");
  fs.mkdirSync(root);
  for (const directory of [
    ".claude-plugin",
    ".codex-plugin",
    ".agents",
    ".cursor-plugin",
  ]) {
    fs.cpSync(path.join(repository, directory), path.join(root, directory), {
      recursive: true,
    });
  }
  fs.copyFileSync(
    path.join(repository, "plugin.json"),
    path.join(root, "plugin.json")
  );
  fs.cpSync(path.join(repository, "skills"), external, { recursive: true });
  fs.symlinkSync(external, path.join(root, "skills"), "dir");
  const result = spawnSync(
    process.execPath,
    [path.join(repository, "test/checks/check-packaging.ts"), root],
    { encoding: "utf-8" }
  );
  assert.ifError(result.error);
  assert.equal(result.status, 1, result.stdout);
});
