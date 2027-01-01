# Repository guidance

Test observable behavior through actual consumers, commands, or rendered interfaces.
Remove tests that merely compare fixed source or configuration strings or restate declared inputs.
Document workflows, reasons, and non-obvious contracts instead of duplicating values discoverable in code, configuration, or CLI help.
Keep code self-explanatory and omit redundant comments.
Preserve mandatory notices, non-obvious safety constraints, and actual security or output contracts.

Use the standalone portable root manifest for supported clients.
Add native configuration only when actual host behavior requires it.
Keep release identities synchronized and verify skill discovery in isolated installed packages.
Keep the skill independent of all other plugins.
