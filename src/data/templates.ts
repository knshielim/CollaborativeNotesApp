import type { JSONContent } from '@tiptap/core';
import { b, callout, codeBlock, doc, h, hr, i, math, mermaid, ol, p, quote, table, tag, tasks, toggle, ul } from '@/lib/doc';

export interface Template {
  id: string;
  name: string;
  description: string;
  category: 'Work' | 'Study' | 'Personal' | 'Planning' | 'Product';
  icon: string;
  cover?: string;
  tags: string[];
  title: string;
  content: () => JSONContent;
}

export const TEMPLATES: Template[] = [
  {
    id: 'tpl-meeting', name: 'Meeting notes', category: 'Work', icon: '🗓️', cover: 'lagoon', tags: ['meeting'],
    description: 'Agenda, decisions and action items — ready for your next sync.', title: 'Meeting — ',
    content: () => doc(
      callout('info', '📍', b('When: '), 'Today · ', b('Who: '), '@ you, …'),
      h(2, 'Agenda'), ol('Updates since last time', 'Open questions', 'Next steps'),
      h(2, 'Notes'), ul(''),
      h(2, 'Decisions'), ul(''),
      h(2, 'Action items'), tasks(['Owner — task — due date']),
    ),
  },
  {
    id: 'tpl-brief', name: 'Project brief', category: 'Product', icon: '🚀', cover: 'dawn', tags: ['project'],
    description: 'Align on the why, what and when before you build.', title: 'Project brief: ',
    content: () => doc(
      h(2, 'Problem'), p('What problem are we solving, and for whom?'),
      h(2, 'Goals'), ul(['Goal one ', tag('High', 'high')], ['Goal two ', tag('Medium', 'medium')]),
      h(2, 'Non-goals'), ul('Out of scope…'),
      h(2, 'Milestones'), table([['Milestone', 'Owner', 'Date'], ['Kick-off', '', ''], ['Beta', '', ''], ['Launch', '', '']]),
      h(2, 'Risks'), callout('warn', '⚠️', 'What could go wrong, and how will we know early?'),
    ),
  },
  {
    id: 'tpl-cornell', name: 'Lecture notes (Cornell)', category: 'Study', icon: '🎓', cover: 'sorbet', tags: ['lecture'],
    description: 'Cues, notes and a summary — the Cornell method for better recall.', title: 'Lecture: ',
    content: () => doc(
      callout('info', '🎓', b('Course: '), '…  ', b('Lecture #: '), '…  ', b('Date: '), '…'),
      table([['Cues / questions', 'Notes'], ['Key question?', 'Main idea, examples, diagrams…'], ['Term', 'Definition…'], ['', '']]),
      h(2, 'Summary'), p(i('Write 3–4 sentences in your own words after class.')),
      h(2, 'Flashcards'), p('Term :: Definition'), p('Another term :: Its meaning'),
    ),
  },
  {
    id: 'tpl-weekly', name: 'Weekly plan', category: 'Planning', icon: '🗺️', cover: 'meadow', tags: ['planning'],
    description: 'Big three, day-by-day focus and a Friday reflection.', title: 'Week of ',
    content: () => doc(
      h(2, '🎯 Big three'), tasks(['…'], ['…'], ['…']),
      h(2, 'Monday'), tasks(['']), h(2, 'Tuesday'), tasks(['']), h(2, 'Wednesday'), tasks(['']), h(2, 'Thursday'), tasks(['']), h(2, 'Friday'), tasks(['']),
      h(2, 'Reflection'), p('What went well? What will I change next week?'),
    ),
  },
  {
    id: 'tpl-journal', name: 'Daily journal', category: 'Personal', icon: '🌙', cover: 'dusk', tags: ['journal'],
    description: 'Gratitude, intentions and a gentle end-of-day check-in.', title: 'Journal — ',
    content: () => doc(
      h(2, '☀️ Morning'), p(b('I am grateful for… ')), ul('', '', ''), p(b('Today I will focus on… ')),
      h(2, '🌙 Evening'), p(b('Highlights: ')), p(b('What did I learn? ')), p(b('Mood: '), '😊 😐 😔'),
    ),
  },
  {
    id: 'tpl-bug', name: 'Bug report', category: 'Work', icon: '🐛', tags: ['bug'],
    description: 'Clear repro steps, expected vs actual, environment and logs.', title: 'Bug: ',
    content: () => doc(
      p(b('Severity: '), tag('High', 'high'), '  ', b('Status: '), tag('Open')),
      h(2, 'Steps to reproduce'), ol('Go to …', 'Click …', 'See error'),
      h(2, 'Expected'), p(''), h(2, 'Actual'), p(''),
      h(2, 'Environment'), ul('Browser:', 'OS:', 'Version:'),
      h(2, 'Logs'), codeBlock('// paste stack trace here', 'bash'),
    ),
  },
  {
    id: 'tpl-reading', name: 'Reading notes', category: 'Study', icon: '📖', cover: 'paper', tags: ['reading'],
    description: 'Capture quotes, ideas and how a book changed your thinking.', title: 'Reading: ',
    content: () => doc(
      table([['Author', 'Started', 'Finished', 'Rating'], ['', '', '', '⭐⭐⭐⭐⭐']]),
      h(2, 'Big ideas'), ul(''), h(2, 'Favourite quotes'), quote('…'), h(2, 'How it changes my thinking'), p(''),
    ),
  },
  {
    id: 'tpl-trip', name: 'Trip plan', category: 'Personal', icon: '✈️', cover: 'lagoon', tags: ['travel'],
    description: 'Itinerary, packing list and budget in one place.', title: 'Trip to ',
    content: () => doc(
      table([['Day', 'Plan', 'Booked?'], ['Day 1', 'Arrive, check in, explore', '✅'], ['Day 2', '', ''], ['Day 3', '', '']]),
      h(2, 'Packing list'), tasks(['Passport'], ['Chargers & adapter'], ['Toiletries'], ['Comfortable shoes']),
      h(2, 'Budget'), table([['Item', 'Estimate'], ['Flights', ''], ['Stay', ''], ['Food', '']]),
      toggle('Useful phrases', p('Hello · Thank you · Where is…?')),
    ),
  },
  {
    id: 'tpl-kanban', name: 'Kanban board', category: 'Planning', icon: '🗂️', cover: 'citrus', tags: ['board'],
    description: 'Each heading becomes a column — switch to Board view to drag cards.', title: 'Board: ',
    content: () => doc(
      callout('info', '🗂️', 'Tip: open the ', b('Board'), ' view from the toolbar to drag cards between columns.'),
      h(2, 'Backlog'), tasks(['Write the first idea'], ['Collect references']),
      h(2, 'In progress'), tasks(['Draft outline']),
      h(2, 'Done'), tasks(['Create this board', true]),
    ),
  },
  {
    id: 'tpl-okrs', name: 'OKRs', category: 'Planning', icon: '🎯', tags: ['goals'],
    description: 'Ambitious objectives with measurable key results.', title: 'OKRs — Q',
    content: () => doc(
      h(2, 'Objective 1: …'), tasks(['KR1: … (0 → 100)'], ['KR2: …'], ['KR3: …']),
      h(2, 'Objective 2: …'), tasks(['KR1: …'], ['KR2: …']),
      callout('success', '📈', 'Score each KR from 0.0 to 1.0 at the end of the quarter. 0.7 is a great result!'),
    ),
  },
  {
    id: 'tpl-recipe', name: 'Recipe', category: 'Personal', icon: '🍳', cover: 'citrus', tags: ['recipe'],
    description: 'Ingredients checklist, steps and notes for next time.', title: '',
    content: () => doc(
      p(b('Serves: '), '2  ', b('Prep: '), '10 min  ', b('Cook: '), '20 min'),
      h(2, 'Ingredients'), tasks(['…'], ['…']),
      h(2, 'Method'), ol('…', '…'),
      h(2, 'Notes for next time'), p(''),
    ),
  },
  {
    id: 'tpl-study', name: 'Study plan', category: 'Study', icon: '🧠', cover: 'sorbet', tags: ['study'],
    description: 'Topics, spaced revision schedule and self-test checklist.', title: 'Study plan: ',
    content: () => doc(
      h(2, 'Exam'), p(b('Date: '), '…  ', b('Format: '), '…'),
      h(2, 'Topics'), table([['Topic', 'Confidence', 'Revised'], ['', '', ''], ['', '', '']]),
      h(2, 'Revision schedule'), tasks(['Day 1 — first pass'], ['Day 3 — active recall'], ['Day 7 — practice paper'], ['Day 14 — final review']),
      h(2, 'Formulae'), math('\\int_a^b f(x)\\,dx = F(b) - F(a)'),
    ),
  },
  {
    id: 'tpl-retro', name: 'Retrospective', category: 'Work', icon: '🔁', tags: ['retro'],
    description: 'What went well, what didn’t, and what we’ll try next.', title: 'Retro — ',
    content: () => doc(
      h(2, '😊 Went well'), ul(''), h(2, '😕 Could be better'), ul(''), h(2, '💡 Ideas'), ul(''), h(2, '✅ Actions'), tasks(['']),
    ),
  },
  {
    id: 'tpl-prd', name: 'Product requirements (PRD)', category: 'Product', icon: '📐', cover: 'ink', tags: ['prd', 'product'],
    description: 'Context, user stories, requirements and success metrics.', title: 'PRD: ',
    content: () => doc(
      h(2, 'Context'), p(''), h(2, 'User stories'), ul('As a …, I want …, so that …'),
      h(2, 'Requirements'), table([['#', 'Requirement', 'Priority'], ['1', '', 'Must'], ['2', '', 'Should']]),
      h(2, 'User flow'), mermaid('flowchart LR\n  A[Open app] --> B{Signed in?}\n  B -- yes --> C[Dashboard]\n  B -- no --> D[Onboarding]'),
      h(2, 'Success metrics'), ul(''), h(2, 'Open questions'), ul(''),
    ),
  },
  {
    id: 'tpl-habits', name: 'Habit log', category: 'Personal', icon: '🌱', cover: 'meadow', tags: ['habits'],
    description: 'A simple weekly grid to track the habits you care about.', title: 'Habits — week ',
    content: () => doc(
      table([['Habit', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], ['💧 Water', '', '', '', '', '', '', ''], ['📖 Read 20 min', '', '', '', '', '', '', ''], ['🏃 Move', '', '', '', '', '', '', '']]),
      h(2, 'Reflection'), p(''),
    ),
  },
  {
    id: 'tpl-daily', name: 'Daily note', category: 'Planning', icon: '📅', tags: ['daily'],
    description: 'Today’s focus, a quick log and tomorrow’s first step.', title: '',
    content: () => doc(
      h(2, '🎯 Focus'), tasks(['']),
      h(2, '📝 Log'), ul(''),
      hr(),
      p(i('Tomorrow, start with: '), ''),
    ),
  },
];

export const DEFAULT_DAILY_TEMPLATE_ID = 'tpl-daily';

export function getTemplate(id: string) {
  return TEMPLATES.find((t) => t.id === id);
}
