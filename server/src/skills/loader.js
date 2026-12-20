import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

// A skill is a folder with a SKILL.md: a short frontmatter, then the instructions.
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

export function parseSkill(text, source = 'SKILL.md') {
  const match = FRONTMATTER.exec(text);
  if (!match) throw new Error(`${source}: missing frontmatter`);
  const [, header, body] = match;

  // Only "key: value" lines, which is all these files use.
  const fields = Object.fromEntries(
    header
      .split(/\r?\n/)
      .filter((line) => line.includes(':'))
      .map((line) => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]),
  );
  for (const key of ['name', 'description']) {
    if (!fields[key]) throw new Error(`${source}: missing "${key}"`);
  }
  return { name: fields.name, description: fields.description, body: body.trim() };
}

/** All skills, sorted by name. A broken file is an error, so it is noticed at once. */
export function loadSkills(dir = config.paths.skills) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const file = path.join(dir, entry.name, 'SKILL.md');
      const skill = parseSkill(readFileSync(file, 'utf8'), file);
      if (skill.name !== entry.name) throw new Error(`${file}: name must be "${entry.name}"`);
      return skill;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The part that is always in the model's context: one line per skill, without the instructions. */
export const skillCatalog = (skills) => skills.map((s) => `- ${s.name}: ${s.description}`).join('\n');
