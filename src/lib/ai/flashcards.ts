import type { JSONContent } from '@tiptap/core';
import { inlineText } from '../doc';
import { hashString } from '../utils';
import type { Flashcard } from '../types';

/**
 * Build flashcards from a note:
 *  1. `term :: definition` lines anywhere in the text
 *  2. headings (H2/H3) followed by a bullet list → front: heading, back: bullets
 *  3. `**Bold term** — explanation` / `Term: definition` list items
 */
export function flashcardsFromDoc(noteId: string, doc: JSONContent | undefined): Flashcard[] {
  const cards: Flashcard[] = [];
  const push = (front: string, back: string) => {
    front = front.trim();
    back = back.trim();
    if (!front || !back || front.length > 200) return;
    const id = `fc_${hashString(noteId + '|' + front).toString(36)}`;
    if (!cards.some((c) => c.id === id)) cards.push({ id, noteId, front, back });
  };
  const blocks = doc?.content ?? [];
  const lineCards = (text: string) => {
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*(.+?)\s*::\s*(.+)$/);
      if (m) push(m[1]!, m[2]!);
    }
  };
  for (let k = 0; k < blocks.length; k++) {
    const node = blocks[k]!;
    if (node.type === 'paragraph') lineCards(inlineText(node));
    if (node.type === 'bulletList' || node.type === 'orderedList') {
      for (const item of node.content ?? []) {
        const text = (item.content ?? []).map(inlineText).join(' ');
        if (text.includes('::')) lineCards(text);
        else {
          const m = text.match(/^(.{2,60}?)\s+[—–-]\s+(.{4,})$/) ?? text.match(/^([A-Z][^:]{1,50}):\s+(.{4,})$/);
          const first = item.content?.[0]?.content?.[0];
          if (m && first?.marks?.some((mk) => mk.type === 'bold')) push(m[1]!, m[2]!);
        }
      }
    }
    if (node.type === 'heading' && (node.attrs?.level ?? 1) >= 2) {
      const next = blocks[k + 1];
      if (next && (next.type === 'bulletList' || next.type === 'orderedList')) {
        const bullets = (next.content ?? []).map((it) => '• ' + (it.content ?? []).map(inlineText).join(' ').trim());
        if (bullets.length && bullets.length <= 8) push(inlineText(node).replace(/^\d+[.)]\s*/, ''), bullets.join('\n'));
      }
    }
  }
  return cards;
}
