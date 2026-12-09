/**
 * Rich, realistic demo data so every screen looks alive: 4 workspaces, ~28 notes spread across the
 * last 90 days, nested pages, wiki links, comments, version history, daily notes, a shared note and
 * a couple of items in the trash.
 */
import type { JSONContent } from '@tiptap/core';
import type { Comment, Note, NoteVersion, Profile, Tag, Workspace } from '@/lib/types';
import { b, callout, code, codeBlock, doc, h, hl, i, link, math, mathInline, mermaid, ol, p, quote, table, tag, tasks, toPlainText, toggle, ul, wiki, hr } from '@/lib/doc';
import { dayKey } from '@/lib/dates';

export const ME_ID = 'me';

export const DEMO_PROFILES = (myName: string): Profile[] => [
  { id: ME_ID, name: myName || 'You', avatar: '🌸', color: '#6366f1', isMe: true },
  { id: 'p-maya', name: 'Maya Chen', avatar: 'MC', color: '#0d9488' },
  { id: 'p-arjun', name: 'Arjun Patel', avatar: 'AP', color: '#d97706' },
  { id: 'p-sofia', name: 'Sofia Rossi', avatar: 'SR', color: '#e11d48' },
  { id: 'p-leo', name: 'Leo Park', avatar: 'LP', color: '#7c3aed' },
];

export const DEFAULT_WORKSPACES = (now: Date): Workspace[] => [
  { id: 'ws-personal', name: 'Personal', icon: 'P', color: 'indigo', order: 0, createdAt: ago(now, 90) },
  { id: 'ws-projects', name: 'Projects', icon: 'P', color: 'emerald', order: 1, createdAt: ago(now, 90) },
  { id: 'ws-study', name: 'Study', icon: 'S', color: 'amber', order: 2, createdAt: ago(now, 90) },
  { id: 'ws-ideas', name: 'Ideas', icon: 'I', color: 'violet', order: 3, createdAt: ago(now, 90) },
];

export const DEMO_TAGS: Tag[] = [
  { name: 'ideas', color: 'violet' },
  { name: 'fyp', color: 'indigo' },
  { name: 'study', color: 'amber' },
  { name: 'distributed-systems', color: 'blue' },
  { name: 'algorithms', color: 'teal' },
  { name: 'hci', color: 'pink' },
  { name: 'reading', color: 'orange' },
  { name: 'travel', color: 'green' },
  { name: 'recipe', color: 'red' },
  { name: 'meeting', color: 'gray' },
  { name: 'journal', color: 'violet' },
  { name: 'exam', color: 'red' },
];

function ago(now: Date, days: number, hours = 0, minutes = 0) {
  return new Date(now.getTime() - days * 86_400_000 - hours * 3_600_000 - minutes * 60_000).toISOString();
}

interface Draft {
  id: string;
  ws: string;
  title: string;
  icon: string;
  content: JSONContent;
  tags?: string[];
  created: number; // days ago
  updated: [number, number?, number?]; // days, hours, minutes ago
  parentId?: string;
  favorite?: boolean;
  pinned?: boolean;
  status?: Note['status'];
  priority?: Note['priority'];
  cover?: string;
  deleted?: number;
  shared?: string;
  daily?: string;
}

export function buildDemoData(myName = 'Keisha', now = new Date()) {
  const L = (title: string, id: string) => wiki(title, id);

  const drafts: Draft[] = [
    {
      id: 'n-ideas', ws: 'ws-ideas', title: 'Project Ideas', icon: '💡', favorite: true, pinned: true, created: 21, updated: [0, 0, 2], status: 'in-progress', tags: ['ideas', 'fyp'], cover: 'dawn',
      content: doc(
        p('A running list of app ideas worth exploring this semester. Each one gets a priority so I know where to put my energy — the top pick becomes my ', L('Final Year Project — Folia', 'n-fyp'), '.'),
        h(2, '1. AI Study Buddy ', tag('High', 'high')),
        ul('Turns lecture notes into flashcards automatically', 'Spaced-repetition reminders based on forgetting curves', 'Works offline so it’s usable on the train'),
        h(2, '2. Habit Tracker with Insights ', tag('Medium', 'medium')),
        ul('Streaks, but forgiving — one missed day shouldn’t reset everything', 'Weekly insight cards: “You read more on weekends”', 'Share progress with an accountability buddy'),
        h(2, '3. Campus Marketplace ', tag('Low', 'low')),
        ul('Buy & sell textbooks between students', 'Verified with student email', 'Needs moderation — maybe later'),
        callout('info', '🧭', 'Next step: validate idea #1 with 5 classmates before ', b('Friday'), '.'),
        tasks(['Interview 5 classmates about how they revise', true], ['Sketch the flashcard review flow'], ['Write the project brief']),
      ),
    },
    {
      id: 'n-fyp', ws: 'ws-projects', title: 'Final Year Project — Folia', icon: '🚀', favorite: true, created: 60, updated: [0, 3], status: 'in-progress', priority: 'high', tags: ['fyp'], cover: 'lagoon',
      content: doc(
        callout('success', '🎯', b('Goal: '), 'a local-first notes app with offline AI helpers that feels calm and fast.'),
        h(2, 'Problem'),
        p('Students juggle notes across five apps. Most “smart” features need accounts and cloud AI, which is slow on campus Wi-Fi and raises privacy concerns.'),
        h(2, 'Milestones'),
        table([['Milestone', 'Owner', 'Date', 'Status'], ['Literature review', myName, 'Oct 15', '✅'], ['Prototype editor', myName, 'Nov 20', '✅'], ['Usability testing', 'Maya', 'Dec 18', '🚧'], ['Final report', myName, 'Jan 30', '⏳']]),
        h(2, 'Architecture'),
        mermaid('flowchart LR\n  UI[React UI] --> Store[(Zustand store)]\n  Store --> IDB[(IndexedDB)]\n  UI --> Editor[TipTap editor]\n  Store --> AI[Offline AI engine]\n  AI --> Search[TF-IDF index]'),
        h(2, 'Related'),
        ul([L('Usability test plan', 'n-usability')], [L('Sprint board', 'n-board')], [L('PRD: Smart flashcards', 'n-prd')]),
        tasks(['Book the usability lab for Dec 18'], ['Send consent forms to participants', true], ['Draft chapter 3: implementation']),
      ),
    },
    {
      id: 'n-usability', ws: 'ws-projects', parentId: 'n-fyp', title: 'Usability test plan', icon: '🧪', created: 12, updated: [1, 2], status: 'review', tags: ['fyp', 'hci'],
      content: doc(
        p('Five participants, 30 minutes each. Think-aloud protocol, then a SUS questionnaire.'),
        h(2, 'Tasks for participants'), ol('Create a note from a template', 'Find last week’s lecture with search', 'Share a note with a friend', 'Review 10 flashcards'),
        h(2, 'Metrics'), ul('Task success rate', 'Time on task', 'SUS score (target ≥ 75)'),
        quote('“Watch what people do, not what they say.” — every HCI lecturer ever'),
        p('Heuristics to watch for are in ', L('Lecture: HCI — Nielsen’s heuristics', 'n-hci'), '.'),
      ),
    },
    {
      id: 'n-bug', ws: 'ws-projects', parentId: 'n-fyp', title: 'Bug: editor loses focus after slash menu', icon: '🐛', created: 6, updated: [5], status: 'done', priority: 'medium', tags: ['fyp'],
      content: doc(
        p(b('Severity: '), tag('Medium', 'medium'), '  ', b('Status: '), tag('Fixed', 'high')),
        h(2, 'Steps to reproduce'), ol('Type / in an empty paragraph', 'Pick “Heading 2” with the mouse', 'Start typing'),
        h(2, 'Expected'), p('Focus returns to the editor.'), h(2, 'Actual'), p('Keystrokes go nowhere until you click again.'),
        h(2, 'Fix'), codeBlock("editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run();", 'typescript'),
      ),
    },
    {
      id: 'n-board', ws: 'ws-projects', title: 'Sprint board', icon: '🗂️', created: 14, updated: [0, 5], tags: ['fyp'], cover: 'citrus',
      content: doc(
        callout('info', '🗂️', 'Switch to ', b('Board'), ' view to drag cards between columns.'),
        h(2, 'Backlog'), tasks(['Dark mode polish'], ['Export workspace as zip'], ['Keyboard shortcuts cheat-sheet']),
        h(2, 'In progress'), tasks(['Version history diff view'], ['Graph view colours']),
        h(2, 'Review'), tasks(['Comments panel']),
        h(2, 'Done'), tasks(['Slash command menu', true], ['Wiki links + backlinks', true], ['Daily notes', true]),
      ),
    },
    {
      id: 'n-prd', ws: 'ws-projects', title: 'PRD: Smart flashcards', icon: '📐', created: 18, updated: [3], status: 'draft', tags: ['fyp'],
      content: doc(
        h(2, 'Context'), p('Students already write definitions in their notes. We can turn ', code('term :: definition'), ' lines into cards automatically and schedule reviews with SM-2.'),
        h(2, 'User stories'), ul('As a student, I want cards generated from my notes so I don’t retype them.', 'As a student, I want reviews scheduled so I study what I’m about to forget.'),
        h(2, 'Requirements'), table([['#', 'Requirement', 'Priority'], ['1', 'Generate cards from :: lines', 'Must'], ['2', 'Generate cards from heading + bullets', 'Should'], ['3', 'SM-2 scheduling', 'Must']]),
        h(2, 'Success metrics'), ul('60% of active users review at least once a week'),
      ),
    },
    {
      id: 'n-retro', ws: 'ws-projects', title: 'Sprint 4 retro', icon: '🔁', created: 9, updated: [9], tags: ['meeting'],
      content: doc(
        h(2, '😊 Went well'), ul('Shipped the slash menu early', 'Pairing with Arjun on tests'),
        h(2, '😕 Could be better'), ul('Too many context switches', 'Underestimated the table extension'),
        h(2, '✅ Actions'), tasks(['Timebox spikes to half a day'], ['Write tests before refactors', true]),
      ),
    },
    {
      id: 'n-meeting', ws: 'ws-projects', title: 'Supervisor meeting — week 11', icon: '🗓️', created: 3, updated: [3, 1], tags: ['meeting', 'fyp'],
      content: doc(
        callout('info', '📍', b('Who: '), 'Dr. Lim, ', myName),
        h(2, 'Notes'), ul('Evaluation chapter needs a clearer research question', 'Compare against two existing apps', 'Usability testing looks solid'),
        h(2, 'Action items'), tasks(['Send revised chapter outline by Monday'], ['Add comparison table vs. Notion and Obsidian'], ['Schedule next meeting for week 13', true]),
        p('Follow up on ', L('Usability test plan', 'n-usability'), '.'),
      ),
    },
    {
      id: 'n-cap', ws: 'ws-study', title: 'Lecture: Distributed Systems — CAP theorem', icon: '🎓', created: 30, updated: [1, 4], tags: ['study', 'distributed-systems'], favorite: true, cover: 'sorbet',
      content: doc(
        callout('info', '🎓', b('Course: '), 'CS4103 Distributed Systems · ', b('Lecture: '), '7'),
        p('The CAP theorem says a distributed data store can only guarantee two of three properties at the same time when a network partition happens.'),
        h(2, 'Key terms'),
        p('Consistency :: every read receives the most recent write or an error'),
        p('Availability :: every request receives a non-error response, without the guarantee it is the latest write'),
        p('Partition tolerance :: the system keeps working even if messages between nodes are dropped'),
        h(2, 'Examples'), ul([b('CP'), ' — HBase, MongoDB (default config)'], [b('AP'), ' — Cassandra, DynamoDB'], [b('CA'), ' — only possible without partitions, i.e. a single node']),
        h(2, 'Quorums'), p('With N replicas, read quorum R and write quorum W, we get strong consistency when ', mathInline('R + W > N'), '.'),
        math('R + W > N \\Rightarrow \\text{reads see the latest write}'),
        toggle('Exam tip', p('Always mention PACELC: even without partitions you trade latency for consistency.')),
        p('See also ', L('Reading: Designing Data-Intensive Applications', 'n-ddia'), '.'),
      ),
    },
    {
      id: 'n-dp', ws: 'ws-study', title: 'Algorithms — Dynamic programming', icon: '🧠', created: 40, updated: [2, 6], tags: ['study', 'algorithms'],
      content: doc(
        p('Dynamic programming solves problems by combining solutions to overlapping subproblems. Write the recurrence first, then decide top-down (memo) or bottom-up (table).'),
        h(2, 'Recipe'), ol('Define the state', 'Write the recurrence', 'Identify base cases', 'Choose the iteration order', 'Optimise memory if possible'),
        h(2, 'Classic problems'),
        ul([b('Fibonacci'), ' — the hello world of memoisation'], [b('Knapsack'), ' — choose items under a weight limit'], [b('Edit distance'), ' — the minimum number of edits to transform one string into another']),
        codeBlock('function fib(n: number, memo = new Map<number, number>()): number {\n  if (n < 2) return n;\n  if (memo.has(n)) return memo.get(n)!;\n  const v = fib(n - 1, memo) + fib(n - 2, memo);\n  memo.set(n, v);\n  return v;\n}', 'typescript'),
        p('Memoisation :: caching the results of expensive calls so each subproblem is solved once'),
        p('Optimal substructure :: an optimal solution can be built from optimal solutions of subproblems'),
      ),
    },
    {
      id: 'n-ddia', ws: 'ws-study', title: 'Reading: Designing Data-Intensive Applications', icon: '📖', created: 55, updated: [6], tags: ['reading', 'distributed-systems'], status: 'in-progress',
      content: doc(
        table([['Author', 'Started', 'Rating'], ['Martin Kleppmann', 'September', '⭐⭐⭐⭐⭐']]),
        h(2, 'Big ideas'), ul('Reliability, scalability and maintainability are the three pillars', 'Replication and partitioning are separate concerns', 'Log-structured storage is everywhere'),
        h(2, 'Favourite quote'), quote('“Data outlives code.”'),
        p('Connects to ', L('Lecture: Distributed Systems — CAP theorem', 'n-cap'), '.'),
      ),
    },
    {
      id: 'n-hci', ws: 'ws-study', title: 'Lecture: HCI — Nielsen’s heuristics', icon: '🎓', created: 25, updated: [4], tags: ['study', 'hci'],
      content: doc(
        p('Ten usability heuristics for evaluating interfaces. Useful for the FYP evaluation chapter.'),
        h(2, 'The heuristics'),
        ol('Visibility of system status', 'Match between system and the real world', 'User control and freedom', 'Consistency and standards', 'Error prevention', 'Recognition rather than recall', 'Flexibility and efficiency of use', 'Aesthetic and minimalist design', 'Help users recognise, diagnose and recover from errors', 'Help and documentation'),
        p('Heuristic evaluation :: an inspection method where experts judge an interface against recognised usability principles'),
        p('Severity rating :: a 0–4 score combining frequency, impact and persistence of a usability problem'),
      ),
    },
    {
      id: 'n-exam', ws: 'ws-study', title: 'Exam study plan', icon: '📚', created: 10, updated: [0, 7], tags: ['study', 'exam'], pinned: true, priority: 'high',
      content: doc(
        h(2, 'Exams'), table([['Module', 'Date', 'Confidence'], ['Distributed Systems', 'Jan 12', '🟡'], ['Algorithms', 'Jan 15', '🟢'], ['HCI', 'Jan 19', '🟢']]),
        h(2, 'Revision schedule'), tasks(['Re-read CAP lecture notes', true], ['Do 2 DP past papers'], ['Flashcards every morning (10 min)'], ['Group revision with Maya & Arjun on Saturday']),
        callout('warn', '⏰', 'Start past papers ', b('two weeks'), ' before each exam — not the night before!'),
      ),
    },
    {
      id: 'n-bio', ws: 'ws-study', title: 'Biology elective — Photosynthesis', icon: '🌿', created: 45, updated: [12], tags: ['study'],
      content: doc(
        p('Photosynthesis is the process plants use to turn light into chemical energy. It happens inside the chloroplasts of plant cells. Chlorophyll absorbs mostly blue and red light, which is why leaves look green.'),
        p('The light reactions split water and release oxygen. The Calvin cycle then uses carbon dioxide to build sugars.'),
        math('6CO_2 + 6H_2O \\xrightarrow{light} C_6H_{12}O_6 + 6O_2'),
        p('Chloroplast :: the organelle where photosynthesis takes place'),
        p('Calvin cycle :: light-independent reactions that fix carbon dioxide into sugar'),
      ),
    },
    {
      id: 'n-kyoto', ws: 'ws-personal', title: 'Trip to Kyoto', icon: '✈️', created: 35, updated: [2], tags: ['travel'], cover: 'meadow', favorite: true,
      content: doc(
        table([['Day', 'Plan', 'Booked?'], ['Day 1', 'Arrive, Nishiki market, Gion at night', '✅'], ['Day 2', 'Fushimi Inari at sunrise, tea ceremony', '✅'], ['Day 3', 'Arashiyama bamboo grove, Tenryū-ji', '']]),
        h(2, 'Packing list'), tasks(['Passport', true], ['IC card (ICOCA)'], ['Comfortable walking shoes', true], ['Portable charger']),
        h(2, 'Food to try'), ul('Matcha everything', 'Yudofu in Arashiyama', 'Kaiseki dinner (book ahead!)'),
        toggle('Useful phrases', p('Arigatō gozaimasu — thank you'), p('Sumimasen — excuse me')),
      ),
    },
    {
      id: 'n-ramen', ws: 'ws-personal', title: 'Recipe: Miso ramen', icon: '🍜', created: 50, updated: [20], tags: ['recipe'],
      content: doc(
        p(b('Serves: '), '2  ', b('Prep: '), '15 min  ', b('Cook: '), '25 min'),
        h(2, 'Ingredients'), tasks(['2 portions fresh ramen noodles'], ['2 tbsp white miso'], ['800 ml chicken or veg stock'], ['Soft-boiled eggs, spring onion, corn, nori']),
        h(2, 'Method'), ol('Sauté garlic and ginger in sesame oil', 'Whisk miso into warm stock — don’t boil it', 'Cook noodles separately', 'Assemble and top generously'),
        callout('success', '👩‍🍳', 'A spoon of chilli crisp makes it 10× better.'),
      ),
    },
    {
      id: 'n-books', ws: 'ws-personal', title: 'Books to read in 2027', icon: '📚', created: 70, updated: [15], tags: ['reading'],
      content: doc(
        tasks(['Atomic Habits — James Clear', true], ['The Design of Everyday Things — Don Norman', true], ['Deep Work — Cal Newport'], ['Klara and the Sun — Kazuo Ishiguro'], ['Thinking, Fast and Slow — Daniel Kahneman']),
        p(i('Goal: one book a month. Audiobooks count!')),
      ),
    },
    {
      id: 'n-run', ws: 'ws-personal', title: 'Running plan: 5K → 10K', icon: '🏃', created: 80, updated: [8], tags: [],
      content: doc(
        table([['Week', 'Mon', 'Wed', 'Sat'], ['1', '3 km easy', 'Intervals 6×400m', '5 km'], ['2', '4 km easy', 'Tempo 3 km', '6 km'], ['3', '4 km easy', 'Intervals 8×400m', '7 km']]),
        p('Remember: ', hl('easy runs should feel easy'), '. Most of the gains come from consistency.'),
      ),
    },
    {
      id: 'n-names', ws: 'ws-ideas', title: 'App name brainstorm', icon: '🌈', created: 58, updated: [30], tags: ['ideas'],
      content: doc(
        p('Names for the FYP app. Criteria: short, meaningful, easy to say, not taken.'),
        ul([b('Folia'), ' — leaves/pages that grow ⭐'], 'Quire', 'Inkling', 'Margin', 'Loomnote'),
        p('Decision: ', b('Folia'), '. See ', L('Final Year Project — Folia', 'n-fyp'), '.'),
      ),
    },
    {
      id: 'n-inspo', ws: 'ws-ideas', title: 'Design inspiration', icon: '🎨', created: 27, updated: [11], tags: ['ideas'],
      content: doc(
        p('Things I love in other apps:'),
        ul(['Linear — keyboard-first everything, crisp ', link('changelog', 'https://linear.app/changelog')], 'Apple Notes — zero friction capture', 'Things 3 — delightful checkmark animation', 'Arc — playful colour and motion'),
        quote('Calm technology engages both the center and the periphery of our attention.'),
      ),
    },
    {
      id: 'n-side', ws: 'ws-ideas', title: 'Side project: plant-watering bot', icon: '🪴', created: 66, updated: [40], status: 'idea', tags: ['ideas'],
      content: doc(p('ESP32 + soil moisture sensor + a tiny pump. Sends a Telegram message when the monstera is thirsty.'), tasks(['Order sensor'], ['Find a waterproof box'])),
    },
    // Shared with me
    {
      id: 'n-shared', ws: 'ws-projects', title: 'Group project roles', icon: '🤝', created: 4, updated: [4], tags: ['meeting'], shared: 'Maya Chen',
      content: doc(p('Hi team! Here’s the split we agreed on:'), table([['Person', 'Role'], ['Maya', 'Research & user interviews'], ['Arjun', 'Backend & testing'], [myName, 'Frontend & design']]), p('Ping me if anything changes 🙌')),
    },
    // Trash
    { id: 'n-old1', ws: 'ws-personal', title: 'Old grocery list', icon: '🛒', created: 20, updated: [20], deleted: 3, content: doc(tasks(['Milk'], ['Eggs'], ['Bread'])) },
    { id: 'n-old2', ws: 'ws-ideas', title: 'Abandoned blog draft', icon: '✏️', created: 33, updated: [33], deleted: 12, content: doc(p('Why I switched to a mechanical keyboard…')) },
  ];

  // Daily notes for the past week (not today — today's note is created on demand)
  const dailyLogs = [
    ['Reviewed CAP theorem flashcards (12/15 correct)', 'Fixed the slash menu focus bug', 'Coffee with Maya about the usability study'],
    ['Wrote 600 words of chapter 3', 'Gym — legs'],
    ['Supervisor meeting, see notes', 'Booked flights to Kyoto ✈️'],
    ['Lazy Sunday, read 50 pages of DDIA'],
    ['Group revision session', 'Planned sprint 5'],
  ];
  dailyLogs.forEach((items, k) => {
    const d = new Date(now.getTime() - (k + 1) * 86_400_000);
    drafts.push({
      id: `n-daily-${k + 1}`, ws: 'ws-personal', title: new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(d), icon: '📅', created: k + 1, updated: [k + 1, -10],
      tags: ['journal'], daily: dayKey(d),
      content: doc(h(2, '🎯 Focus'), tasks([items[0]!, true], ...(items.slice(1, 2).map((x) => [x, k % 2 === 0] as [string, boolean]))), h(2, '📝 Log'), ul(...items), hr(), p(i('Tomorrow, start with: '), k === 0 ? 'the usability consent forms' : 'a 10 minute review')),
    });
  });

  const notes: Note[] = drafts.map((d, idx) => {
    const updatedAt = ago(now, d.updated[0], d.updated[1] ?? 0, d.updated[2] ?? 0);
    return {
      id: d.id,
      workspaceId: d.ws,
      parentId: d.parentId ?? null,
      title: d.title,
      icon: d.icon,
      cover: d.cover ? { kind: 'gradient', value: d.cover } : null,
      content: d.content,
      plainText: toPlainText(d.content),
      tags: d.tags ?? [],
      status: d.status ?? null,
      priority: d.priority ?? null,
      favorite: !!d.favorite,
      pinned: !!d.pinned,
      locked: false,
      isTemplate: false,
      isDaily: !!d.daily,
      dailyDate: d.daily,
      createdAt: ago(now, d.created),
      updatedAt: updatedAt < ago(now, d.created) ? ago(now, d.created) : updatedAt,
      deletedAt: d.deleted ? ago(now, d.deleted) : null,
      sharedFrom: d.shared ? { sharedAt: ago(now, d.created), author: d.shared } : null,
      reminder: d.id === 'n-exam' ? { at: new Date(now.getTime() + 2 * 86_400_000).toISOString(), fired: false } : null,
      order: idx,
    };
  });

  const comments: Comment[] = [
    { id: 'c1', noteId: 'n-ideas', anchor: { quote: 'AI Study Buddy' }, authorId: 'p-maya', body: 'Love this one! The offline angle is a real differentiator for campus.', resolved: false, createdAt: ago(now, 0, 1, 10) },
    { id: 'c2', noteId: 'n-ideas', parentId: 'c1', authorId: ME_ID, body: 'Thanks! I’ll interview a few people from our cohort this week.', resolved: false, createdAt: ago(now, 0, 0, 50) },
    { id: 'c3', noteId: 'n-ideas', anchor: { quote: 'Campus Marketplace' }, authorId: 'p-arjun', body: 'Moderation could be a big time sink — agree it’s low priority.', resolved: false, createdAt: ago(now, 0, 3) },
    { id: 'c4', noteId: 'n-ideas', anchor: { quote: 'forgiving' }, authorId: 'p-sofia', body: 'Duolingo’s streak freeze is a good reference here.', resolved: true, createdAt: ago(now, 2) },
    { id: 'c5', noteId: 'n-fyp', anchor: { quote: 'Usability testing' }, authorId: 'p-maya', body: '@Keisha I can run two of the sessions if that helps.', resolved: false, createdAt: ago(now, 1, 2) },
    { id: 'c6', noteId: 'n-usability', anchor: { quote: 'SUS score' }, authorId: 'p-leo', body: 'Consider adding a short interview after SUS too.', resolved: false, createdAt: ago(now, 1, 5) },
  ];

  const versions: NoteVersion[] = [];
  const mkVersion = (noteId: string, days: number, content: JSONContent, title: string, reason: NoteVersion['reason'] = 'auto') =>
    versions.push({ id: `v-${noteId}-${days}`, noteId, title, content, plainText: toPlainText(content), createdAt: ago(now, days), reason });
  const ideas = notes.find((n) => n.id === 'n-ideas')!;
  mkVersion('n-ideas', 21, doc(p('A list of app ideas.'), h(2, '1. Study Buddy'), ul('Flashcards from notes')), 'Project ideas');
  mkVersion('n-ideas', 10, doc(p('A running list of app ideas worth exploring this semester.'), h(2, '1. AI Study Buddy ', tag('High', 'high')), ul('Turns lecture notes into flashcards automatically', 'Spaced-repetition reminders'), h(2, '2. Habit Tracker ', tag('Medium', 'medium')), ul('Streaks')), 'Project Ideas');
  mkVersion('n-ideas', 1, ideas.content, ideas.title, 'manual');
  const fyp = notes.find((n) => n.id === 'n-fyp')!;
  mkVersion('n-fyp', 30, doc(h(2, 'Problem'), p('Students juggle notes across many apps.')), 'FYP');
  mkVersion('n-fyp', 2, fyp.content, fyp.title);

  return { workspaces: DEFAULT_WORKSPACES(now), notes, comments, versions, profiles: DEMO_PROFILES(myName), tags: DEMO_TAGS };
}

