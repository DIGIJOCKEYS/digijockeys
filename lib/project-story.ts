/**
 * Splits a project description from the admin so a page can show it in steps: the first sentence leads,
 * the rest explains, and a last paragraph starting with "Catatan:" or "Note:" goes beside the pictures.
 */
export function projectStory(description: string | null) {
  const parts = (description ?? '').split(/\n+/).map((part) => part.trim()).filter(Boolean);
  const isNote = (part: string) => /^(catatan|note)\s*:/i.test(part);
  const body = parts.filter((part) => !isNote(part)).join(' ');
  const [lead = '', ...rest] = body.split(/(?<=[.!?])\s+(?=[A-Z])/);
  return { lead, rest: rest.join(' '), note: parts.filter(isNote).join(' ') };
}
