import { describe, expect, it } from 'vitest';
import { loadSkills, parseSkill, skillCatalog } from '../src/skills/loader.js';

describe('skills', () => {
  const skills = loadSkills();

  it('loads every skill folder', () => {
    expect(skills.map((s) => s.name)).toEqual(['auth', 'billing', 'escalation', 'exports', 'imports']);
  });

  it('lists only names and descriptions in the catalog', () => {
    const catalog = skillCatalog(skills);
    expect(catalog).toContain('- billing: Invoices');
    for (const { body } of skills) expect(catalog).not.toContain(body);
  });

  // Facts such as time limits must come from the knowledge base, where they are cited.
  it('keeps policy numbers and section IDs out of the instructions', () => {
    for (const { body } of skills) {
      expect(body).not.toMatch(/[A-Z]+-\d+#/);
      expect(body).not.toMatch(/\b\d+[ -](minute|hour|day)s?\b/i);
    }
  });

  it('rejects a file without the required fields', () => {
    expect(() => parseSkill('no frontmatter')).toThrow('missing frontmatter');
    expect(() => parseSkill('---\nname: x\n---\nbody')).toThrow('description');
  });
});
