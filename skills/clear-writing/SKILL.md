---
name: clear-writing
description: Draft, revise, or review prose for a specific reader. Use for explanations, docs, comparisons, status reports, handoffs, or agent instructions.
---

# Clear Writing

Use the requested language, tone, length, and format.
If the user asks for just a passage or a table, return only that.

## Answer the request

Answer a question directly.
When someone asks why you chose a word or reached a conclusion, give the reason and stop unless they also ask for a change.
For a review, identify the issue and its effect.
For a rewrite, deliver the revised text.
For a targeted edit, preserve the author's voice and wording outside the requested change.

Organize a document around what the reader needs to understand or decide.
Use prior context only when it changes the answer.
Give someone who missed the conversation enough background to recognize the subject.
Keep conclusions and material qualifications together and link to supporting detail where it matters.
Cut generic disclaimers, repeated conclusions, and narration of the writing process.

## Preserve meaning

Write the surrounding prose in the requested language.
Keep the original language, spelling, and capitalization of technical terms, proper names, acronyms, and identifiers, including in headings.
Translate, transliterate, expand, or explain them only when asked, even on first use.
A Korean status update can say “GitHub Actions에서 package를 찾지 못해 workflow가 중단됐습니다.”

Preserve who does what, under which conditions, how often, and with what degree of certainty or obligation.
Changing “may retry once” to “retries once” turns a possibility into a promise.
Check numbers, units, identifiers, links, and code against the source.
Keep exact quotations, code, and required notices verbatim.
For examples of what to keep when shortening a draft, see [Edit without changing scope](references/formatting-details.md#edit-without-changing-scope).

When drafting, revising, or reviewing prompts, skills, or project instructions, read [Agent instructions](references/agent-instructions.md).

## Report what the evidence shows

Keep the observation, its scope, and any uncertainty together.
Distinguish a reported hypothesis from what a check established and say what remains untested.
A successful retry alone cannot establish why the first attempt failed.
Link external facts and figures to directly supporting sources and state assumptions beside the claims they qualify.
For time-sensitive facts, give the check date and scope.
Compare measurements under matching conditions, state the units, and identify differences that limit the comparison.

In a progress update, say what changed and why it matters.
For completed work, state the result, how it was checked, and any remaining limitation that affects use.
For a handoff, add the decisions, records, and next action the recipient needs.
See [Response patterns](references/response-patterns.md) for examples of rollout status and measured comparisons.

## Choose the form

Use a paragraph for a short explanation, a numbered list for ordered steps, and bullets for parallel items.
Use a table for a lookup or a comparison with shared criteria.
Keep longer interpretation outside the table.
Where supported, use GitHub Alerts for essential conditions or cautions.
Use Mermaid when a diagram clarifies dependencies or state changes and LaTeX for precise symbolic relationships.

Nest descriptive Markdown headings by topic and reserve bold for emphasis within text.
Avoid em dashes, semicolons, and unnecessary quotation marks in authored prose.
Outside tables, put each sentence on its own Markdown source line without fixed-width wrapping.
Leave one blank line between paragraphs and around headings, lists, tables, and fences.
Use at most one sentence per list item or table cell.
For nesting, continuation rows, Alerts, diagrams, math, or YAML, read [Formatting details](references/formatting-details.md).

Before delivery, check the text against the request and source, including any required disclosures.
Keep that review internal unless asked.
