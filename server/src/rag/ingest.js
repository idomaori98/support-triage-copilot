import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const STATUSES = new Set(['current', 'archived']);

/** Splits one knowledge-base document into its `##` sections. Throws if the document is malformed. */
export function parseDocument(markdown) {
  const [header, ...blocks] = markdown.split(/^## /m);

  const docTitle = header.match(/^# (.+)$/m)?.[1].trim();
  const docId = header.match(/^Document ID:\s*(\S+)\s*$/m)?.[1];
  const status = header.match(/^Status:\s*(\S+)\s*$/m)?.[1];

  if (!docTitle) throw new Error('Missing "# Title" line');
  if (!docId) throw new Error('Missing "Document ID:" line');
  if (!STATUSES.has(status)) throw new Error(`${docId}: invalid status "${status}"`);
  if (blocks.length === 0) throw new Error(`${docId}: no "## " sections`);

  return blocks.map((block) => {
    const [heading, ...body] = block.split('\n');
    const [, sectionId, title] = heading.match(/^(\S+#\S+)\s+(.+)$/) ?? [];
    const content = body.join('\n').trim();

    if (!sectionId) throw new Error(`${docId}: heading has no section ID: "${heading}"`);
    if (!sectionId.startsWith(`${docId}#`)) throw new Error(`${docId}: section "${sectionId}" belongs to another document`);
    if (!content) throw new Error(`${sectionId}: section is empty`);

    return { sectionId, docId, docTitle, status, title: title.trim(), content };
  });
}

/** Loads the sections of every document in the knowledge base. */
export function loadSections(dir = config.paths.knowledgeBase) {
  const sections = readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .flatMap((file) => parseDocument(readFileSync(path.join(dir, file), 'utf8')));

  const seen = new Set();
  for (const { sectionId } of sections) {
    if (seen.has(sectionId)) throw new Error(`Duplicate section ID: ${sectionId}`);
    seen.add(sectionId);
  }
  return sections;
}
