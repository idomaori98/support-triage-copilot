# Skills

A skill is `skills/<name>/SKILL.md`: a frontmatter (`name`, `description`) and instructions for triaging one kind of ticket.

## Progressive disclosure

Only the catalog (one line per skill: name and description) is meant to sit in the model's context. The instructions of a skill are loaded when the ticket needs them.

## Skills are not the knowledge base

| | Skill | Knowledge base |
| --- | --- | --- |
| Holds | How to work: what to check, what to ask | Facts: policies, limits, error codes |
| Reaches the model | By name | By search |
| Can be cited | No | Yes |

A fact placed in a skill would reach the answer without a citation, so a test keeps time limits and section IDs out.

## Code

`server/src/skills/loader.js`: `loadSkills()` reads every folder and fails on a broken file; `skillCatalog()` builds the catalog.

Tests: `server/test/skills.test.js`.

## Status

Not connected to the agent yet. The baseline and RAG variants do not use skills.
