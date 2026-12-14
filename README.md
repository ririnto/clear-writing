# Clear Writing

Use Clear Writing to edit a draft, document a project, compare options, or report completed work.
For a narrow edit, name what to change, such as spelling or punctuation.
For a new draft, say who will read it and what they need to know or decide.

- [Install](#install-from-a-marketplace)
- [Use Clear Writing](#use-clear-writing)
- [Example requests](#example-requests)
- [Local packages](#local-packages)
- [Adjust the result](#adjust-the-result)

## Install from a marketplace

This repository hosts the `clear-writing` marketplace for Claude Code, Copilot CLI, Codex CLI, and Cursor.
Choose your client below.

### Claude Code

Run these commands in a terminal:

```sh
claude plugin marketplace add ririnto/clear-writing
claude plugin install clear-writing@clear-writing
```

Start a new session with `claude`, then use `/clear-writing:clear-writing` in your prompt.

### GitHub Copilot CLI

Run these commands in a terminal:

```sh
copilot plugin marketplace add ririnto/clear-writing
copilot plugin install clear-writing@clear-writing
```

Start a new session with `copilot`, then use `/clear-writing` in your prompt.

### Codex CLI

Run these commands in a terminal:

```sh
codex plugin marketplace add ririnto/clear-writing
codex plugin add clear-writing@clear-writing
```

Start a new session with `codex`, then use `$clear-writing` in your prompt.

To install through the interactive browser, register the marketplace with the first command, open `/plugins` in Codex, and select Clear Writing from the `clear-writing` marketplace.
Start a new session after installation.

### Cursor

1. Open **Customize** in Cursor's sidebar.
2. Select **From GitHub Repository** and enter `https://github.com/ririnto/clear-writing`.
3. Select **Clear Writing**, choose **Install**, and choose user or project scope.
4. In Agent chat, type `/` and select **clear-writing**.

### ChatGPT

1. If the plugin is available to your account, open [Clear Writing for ChatGPT](https://chatgpt.com/plugins/plugins_6ae33d6bae648191912be7759cde15cc) or find it in **Plugins**, then select the plus button to install it.
2. Start a new chat.
3. Type `@` and select **Clear Writing for ChatGPT** or its **clear-writing** skill.

## Use Clear Writing

Select the skill using your client's invocation method above, then send a request with your draft, notes, or source material:

```text
Revise this draft for clarity and easy reading.
Keep its meaning, qualifications, values, and units.
Return the revised text in English.

<paste your draft>
```

> [!TIP]
>
> Include the intended reader and output format when they matter.
>
> For example, ask for a two-sentence Korean notice for customers who missed the original announcement.

## Example requests

Select the skill using your agent's invocation method, then adapt one of these requests.
Replace the bracketed material with your own input.

### Write a README

```text
Write a README for new users of this project.
Lead with a working quick start, then cover common tasks and configuration.
Use these project details and commands:

<purpose, prerequisites, installation command, minimal example, options>
```

### Compare options

```text
Recommend an option using the requirements and measurements below.
Return one table showing the measurements, units, and which options meet the requirements.

<options, measurements, units, measurement conditions, requirements>
```

### Explain dependencies

```text
Turn these work items into an implementation guide.
Show prerequisites in a Mermaid dependency graph.
Explain which tasks can run in parallel and what each task needs to begin.

<tasks and their prerequisites>
```

### Report completed work

```text
Turn these work notes into a short completion update for the team.
Lead with the delivered result and describe its effect on users.
Include the supporting check results and the next action that matters.

<changes, observed results, relevant next action>
```

### Prepare a handoff

```text
Write a handoff another agent can use to continue this task.
Include the current state, decisions, relevant files, and next action.
Write in English.

<task notes, decisions, paths, and next action>
```

## Local packages

To work from a local checkout, clone the repository:

```sh
git clone https://github.com/ririnto/clear-writing.git
```

Replace `/absolute/path/to/clear-writing` below with the checkout's absolute path.

- **Claude Code:** Run `claude --plugin-dir /absolute/path/to/clear-writing`, then invoke `/clear-writing:clear-writing`.
- **Copilot CLI:** Run `copilot plugin install /absolute/path/to/clear-writing`, start a new `copilot` session, then invoke `/clear-writing`.
  - Copilot CLI caches plugins installed from a local path.
  - After editing the checkout, rerun `copilot plugin install /absolute/path/to/clear-writing`.
  - Start a new `copilot` session to load your changes.
- **Codex CLI:** Run `codex plugin marketplace add /absolute/path/to/clear-writing`, then `codex plugin add clear-writing@clear-writing`.
  - Start a new `codex` session and invoke `$clear-writing`.
- **Cursor:** Copy `.cursor-plugin/` and `skills/` into `~/.cursor/plugins/local/clear-writing/`.
  - Run **Developer: Reload Window**, then type `/` in Agent chat and select **clear-writing**.

> [!IMPORTANT]
>
> Managed Cursor workspaces must allow local plugin imports.

## Check packaging

Use the same `yyyy.M.d-seq` version in every host manifest and marketplace entry.
Use a real calendar date and omit leading zeros from the month, day, and sequence number.
Start each day's sequence at `1` and increment it numerically, as in `2026.12.1-9` followed by `2026.12.1-10`.

Use the Node.js and pnpm versions specified in `package.json`.
Run `pnpm install --frozen-lockfile`, then `pnpm check` to check packaging, run the fixtures, enforce TypeScript script extensions, lint Markdown, and check TypeScript.
Run `pnpm check:typecheck` to check types without emitting files.
Run `pnpm check:lint` to check TypeScript formatting and lint rules with Ultracite.
Run `pnpm fix` to apply automatic fixes to TypeScript files.
Run `pnpm check:markdownlint-cli2` to lint Markdown alone.

The packaging commands also run offline with Node.js alone.
Run `node scripts/check-packaging.ts` to verify the native manifests, marketplace entries, and shared skill.
To check that a release is newer than the previous one, pass the package directory and the previous version, as in `node scripts/check-packaging.ts . 2026.12.1-9`.
Run `node --test test/check-packaging.test.ts` to test passing and failing packages.

Update development dependencies in the `pnpm-workspace.yaml` catalog and run `pnpm install` to refresh the lockfile.

## Adjust the result

Give a direct follow-up instruction to refine the same draft:

- Shorten this to three paragraphs.
- Keep the technical detail and make it easier to scan.
- Put the alternatives in a table.
- Make the README focus on installation and everyday use.

Name the target audience, language, and length whenever they affect the result.
Read [Clear Writing](https://github.com/ririnto/clear-writing/blob/main/skills/clear-writing/SKILL.md) for the core rules and links to task-specific examples.

## Skill structure

`skills/clear-writing/SKILL.md` contains the core rules and states when to read each optional file under `references/`.
The package works without another writing skill or external reading.
