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

## Use by the agent

The catalog is added to the agent's system prompt, and `load_skill` returns one skill's instructions (`server/src/triage/agent.js`, `tools.js`). The baseline and RAG variants do not use skills, so the recorded evaluation is unchanged.

Tests: `server/test/agent.test.js`, `server/test/tools.test.js` (scripted model).

## Status

One live run (2026-12-20, case D1): the model loaded `exports` and no other skill, in the first step. A single run does not show that it always chooses well.
