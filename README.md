# Clear Writing

Use Clear Writing to edit a draft, document a project, compare options, or report completed work.
For a narrow edit, name what to change, such as spelling or punctuation.
For a new draft, say who will read it and what they need to know or decide.

- [Install](#install-from-a-marketplace)
- [Use Clear Writing](#use-clear-writing)
- [Example requests](#example-requests)
- [Adjust the result](#adjust-the-result)
- [Local packages](#local-packages)
- [Check packaging](#check-packaging)

## Install from a marketplace

Run the commands for your CLI in a terminal.
To try changes from a checkout, use [Local packages](#local-packages).

### Claude Code

```sh
claude plugin marketplace add ririnto/clear-writing
claude plugin install clear-writing@clear-writing
```

Start a new session with `claude`, then use `/clear-writing:clear-writing` in your prompt.

### GitHub Copilot CLI

```sh
copilot plugin marketplace add ririnto/clear-writing
copilot plugin install clear-writing@clear-writing
```

Start a new session with `copilot`, then use `/clear-writing` in your prompt.

### Codex CLI

```sh
codex plugin marketplace add ririnto/clear-writing
codex plugin add clear-writing@clear-writing
```

To install interactively, run only the first command, then open `/plugins` in Codex.
Select **Clear Writing** from the `clear-writing` marketplace.

After either installation, start a new `codex` session and use `$clear-writing` in your prompt.

### Cursor

1. Open **Customize** in Cursor's sidebar.
2. Select **From GitHub Repository** and enter `https://github.com/ririnto/clear-writing`.
3. Select **Clear Writing**, choose **Install**, and choose user or project scope.
4. In Agent chat, type `/` and select **clear-writing**.

### ChatGPT

1. If your account has access, open [Clear Writing for ChatGPT](https://chatgpt.com/plugins/plugins_6ae33d6bae648191912be7759cde15cc) or find it in **Plugins**.
2. Select the plus button to install it.
3. Start a new chat.
4. Type `@` and select **Clear Writing for ChatGPT** or its **clear-writing** skill.

## Use Clear Writing

Select the skill in your client and include your draft, notes, or source material with the request.

```text
Revise this draft for clarity and easy reading.
Keep its meaning, qualifications, values, and units.
Return the revised text in English.

<paste your draft>
```

> [!TIP]
>
> Specify the reader, language, length, and format when they affect the result.
>
> For example, ask for a two-sentence Korean notice for customers who missed the original announcement.

## Example requests

Replace the text in angle brackets with your own material.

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

## Adjust the result

To change the same draft, follow up with a specific edit.

- Shorten this to three paragraphs.
- Keep the technical detail and make it easier to scan.
- Put the alternatives in a table.
- Make the README focus on installation and everyday use.

For an explanation without a rewrite, ask about the wording.

> Why did you keep "may" in "The client may retry once"?

## Local packages

If you need a checkout, clone the repository and open its root directory.

```sh
git clone https://github.com/ririnto/clear-writing.git
cd clear-writing
```

### Try a checkout in Claude Code or Copilot CLI

Run the command for your client from the checkout root.

| Client | Start the session | Invoke the skill |
| --- | --- | --- |
| Claude Code | `claude --plugin-dir .` | `/clear-writing:clear-writing` |
| Copilot CLI | `copilot --plugin-dir .` | `/clear-writing` |

Copilot CLI caches a copy if you used the deprecated local install command.
To refresh that copy after an edit, run `copilot plugin install "$PWD"` and start a new `copilot` session.

### Install a checkout in Codex CLI

```sh
codex plugin marketplace add .
codex plugin add clear-writing@clear-writing
```

Start a new `codex` session and invoke `$clear-writing`.
After editing the checkout, repeat the second command to refresh the installed copy before starting another session.

### Load a checkout in Cursor

> [!IMPORTANT]
>
> Managed Cursor workspaces must allow local plugin imports.

1. Copy `.cursor-plugin/` and `skills/` into `~/.cursor/plugins/local/clear-writing/`.
2. Run **Developer: Reload Window**.
3. Type `/` in Agent chat and select **clear-writing**.

## Check packaging

Use the Node.js and pnpm versions in [package.json](package.json).
From the checkout root, run the same checks as the [packaging workflow](.github/workflows/packaging.yml).

```sh
pnpm install --frozen-lockfile
pnpm check
```

If a check fails, use `pnpm run` to find the script to rerun.
For example, run `pnpm check:markdownlint-cli2` to check Markdown alone.
To apply automatic fixes to TypeScript files, run `pnpm fix` and review the diff.

To update development dependencies, edit the [pnpm catalog](pnpm-workspace.yaml) and run `pnpm install` to refresh the lockfile.

### Check a package offline

With Node.js alone, check the manifests, marketplace entries, and shared skill, then run the packaging tests.

```sh
node scripts/check-packaging.ts
node --test test/check-packaging.test.ts
```

### Compare release versions

Use the same `yyyy.M.d-seq` version in every host manifest and marketplace entry.
Use a real date without leading zeros in the month, day, or sequence.
Start each day's sequence at `1` and increment it numerically, so `2026.12.1-10` follows `2026.12.1-9`.

To check that the package is newer, pass its directory and the previous version to the [packaging check](scripts/check-packaging.ts).
Replace the example version with the one you last released.

```sh
node scripts/check-packaging.ts . 2026.12.1-9
```

## Skill structure

The [Clear Writing skill](https://github.com/ririnto/clear-writing/blob/main/skills/clear-writing/SKILL.md) contains the core rules and links to task-specific examples in the same package.
