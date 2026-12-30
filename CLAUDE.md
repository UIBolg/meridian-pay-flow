# Rules for this project

- Every time you create, redesign or enhance any UI, use the `ui-checklist` skill (`.claude/skills/ui-checklist/SKILL.md`) before you start and again before you say it is done. The user asked for this on every new UI.
- Follow the design rules in `DESIGN.md`. If they differ from the checklist, `DESIGN.md` wins.
- The public link and the private viewer copy must always be the same. Every change goes to both: push to `main` for the public link, then run `bun run build:viewer` and republish the files in `dist-viewer/` to the viewer copy (keep its `downloads` permission). The app is not updated until both are.

@AGENTS.md
