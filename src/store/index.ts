import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { JSONContent } from '@tiptap/core';
import type { Comment, ID, Note, NoteVersion, Profile, ReviewState, Settings, Tag, TagColor, VersionReason, Workspace, WorkspaceColor } from '@/lib/types';
import { nowISO, uid } from '@/lib/utils';
import { emptyDoc, renameWikiLinks, toPlainText } from '@/lib/doc';
import { descendantIds, partitionExpired, wouldCycle } from '@/lib/trash';
import { pruneVersions, shouldSnapshot } from '@/lib/versions';
import { CURRENT_SCHEMA_VERSION, migrate } from '@/lib/storage/migrations';
import { idbStorage } from '@/lib/storage/idb';
import { buildDemoData, DEFAULT_WORKSPACES, DEMO_PROFILES, ME_ID } from '@/data/seed';
import { DEFAULT_DAILY_TEMPLATE_ID, getTemplate } from '@/data/templates';
import { dailyTitle } from '@/lib/dates';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  theme: 'system',
  accent: 'indigo',
  editorFont: 'sans',
  editorWidth: 'narrow',
  spellcheck: true,
  defaultWorkspaceId: null,
  dailyTemplateId: DEFAULT_DAILY_TEMPLATE_ID,
  ai: { enabled: false, provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash' },
  reduceMotion: false,
  ambientSound: false,
  typewriter: false,
};

export interface DataState {
  schemaVersion: number;
  workspaces: Workspace[];
  notes: Record<ID, Note>;
  versions: NoteVersion[];
  comments: Comment[];
  profiles: Profile[];
  tags: Tag[];
  settings: Settings;
  reviews: Record<ID, ReviewState>;
  recentSearches: string[];
  recentNoteIds: ID[];
  userTemplates: ID[];
}

export interface NewNoteInput {
  workspaceId?: ID;
  parentId?: ID | null;
  title?: string;
  icon?: string;
  content?: JSONContent;
  tags?: string[];
  templateId?: string;
  sharedFrom?: Note['sharedFrom'];
  cover?: Note['cover'];
}

interface Actions {
  // notes
  createNote(input?: NewNoteInput): Note;
  updateNote(id: ID, patch: Partial<Omit<Note, 'id'>>): void;
  updateContent(id: ID, content: JSONContent): void;
  toggleFavorite(id: ID): void;
  togglePinned(id: ID): void;
  toggleLocked(id: ID): void;
  moveNote(id: ID, workspaceId: ID, parentId?: ID | null): boolean;
  duplicateNote(id: ID): Note | undefined;
  trashNote(id: ID): ID[];
  restoreNote(id: ID): void;
  deleteForever(id: ID): void;
  emptyTrash(): void;
  purgeExpired(): number;
  markVisited(id: ID): void;
  getOrCreateDaily(dayKey: string): Note;
  saveAsTemplate(id: ID): Note | undefined;
  // versions
  snapshot(id: ID, reason?: VersionReason): void;
  restoreVersion(versionId: ID): void;
  // workspaces
  createWorkspace(name: string, color?: WorkspaceColor, icon?: string): Workspace;
  updateWorkspace(id: ID, patch: Partial<Omit<Workspace, 'id'>>): void;
  deleteWorkspace(id: ID, moveTo: ID): void;
  reorderWorkspaces(ids: ID[]): void;
  // tags
  upsertTag(name: string, color?: TagColor): void;
  renameTag(from: string, to: string): void;
  deleteTag(name: string): void;
  // comments
  addComment(input: Omit<Comment, 'id' | 'createdAt' | 'resolved'> & { resolved?: boolean }): Comment;
  updateComment(id: ID, patch: Partial<Comment>): void;
  deleteComment(id: ID): void;
  // profiles
  updateProfile(id: ID, patch: Partial<Profile>): void;
  addProfile(name: string, color: string): Profile;
  // settings
  updateSettings(patch: Partial<Settings>): void;
  // reviews / misc
  setReview(state: ReviewState): void;
  pushRecentSearch(q: string): void;
  // data
  loadDemo(): void;
  startFresh(): void;
  clearAll(): void;
  replaceAll(data: Partial<DataState>): void;
}

export type Store = DataState & Actions & { hydrated: boolean; lastSavedAt: number };

const freshState = (): DataState => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  workspaces: [],
  notes: {},
  versions: [],
  comments: [],
  profiles: [],
  tags: [],
  settings: { ...DEFAULT_SETTINGS },
  reviews: {},
  recentSearches: [],
  recentNoteIds: [],
  userTemplates: [],
});

export const me = (s: Pick<DataState, 'profiles'>) => s.profiles.find((p) => p.isMe) ?? { id: ME_ID, name: 'You', avatar: '🌸', color: '#6366f1', isMe: true };

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const touch = (id: ID, patch: Partial<Note>) =>
        set((s) => {
          const n = s.notes[id];
          if (!n) return s;
          return { notes: { ...s.notes, [id]: { ...n, ...patch, updatedAt: nowISO() } }, lastSavedAt: Date.now() };
        });

      return {
        ...freshState(),
        hydrated: false,
        lastSavedAt: 0,

        createNote(input = {}) {
          const s = get();
          const tpl = input.templateId ? getTemplate(input.templateId) : undefined;
          const userTpl = input.templateId && !tpl ? s.notes[input.templateId] : undefined;
          const content = input.content ?? tpl?.content() ?? (userTpl ? structuredClone(userTpl.content) : emptyDoc());
          const workspaceId =
            input.workspaceId ?? (input.parentId ? s.notes[input.parentId]?.workspaceId : undefined) ?? s.settings.defaultWorkspaceId ?? s.workspaces[0]?.id ?? 'ws-personal';
          const ts = nowISO();
          const note: Note = {
            id: uid('n'),
            workspaceId,
            parentId: input.parentId ?? null,
            title: input.title ?? tpl?.title ?? (userTpl ? userTpl.title : ''),
            icon: input.icon ?? tpl?.icon ?? userTpl?.icon,
            cover: input.cover ?? (tpl?.cover ? { kind: 'gradient', value: tpl.cover } : (userTpl?.cover ?? null)),
            content,
            plainText: toPlainText(content),
            tags: input.tags ?? tpl?.tags ?? userTpl?.tags ?? [],
            status: null,
            priority: null,
            favorite: false,
            pinned: false,
            locked: false,
            isTemplate: false,
            createdAt: ts,
            updatedAt: ts,
            deletedAt: null,
            sharedFrom: input.sharedFrom ?? null,
          };
          if (!s.workspaces.some((w) => w.id === workspaceId)) {
            set({ workspaces: [...s.workspaces, ...DEFAULT_WORKSPACES(new Date()).filter((w) => w.id === workspaceId)] });
          }
          set((st) => ({ notes: { ...st.notes, [note.id]: note }, recentNoteIds: [note.id, ...st.recentNoteIds.filter((x) => x !== note.id)].slice(0, 20) }));
          for (const t of note.tags) get().upsertTag(t);
          return note;
        },

        updateNote(id, patch) {
          const before = get().notes[id];
          if (!before) return;
          touch(id, patch);
          if (patch.tags) for (const t of patch.tags) get().upsertTag(t);
          if (patch.title !== undefined && patch.title !== before.title) {
            // keep wiki link labels fresh across the workspace
            set((s) => {
              const notes = { ...s.notes };
              let changed = false;
              for (const n of Object.values(notes)) {
                if (n.id === id) continue;
                const r = renameWikiLinks(n.content, id, patch.title || 'Untitled');
                if (r.changed) {
                  notes[n.id] = { ...n, content: r.doc, plainText: toPlainText(r.doc) };
                  changed = true;
                }
              }
              return changed ? { notes } : s;
            });
          }
        },

        updateContent(id, content) {
          const n = get().notes[id];
          if (!n || n.locked) return;
          const plainText = toPlainText(content);
          touch(id, { content, plainText });
          const last = get()
            .versions.filter((v) => v.noteId === id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
          if (shouldSnapshot(last, plainText)) get().snapshot(id, 'auto');
        },

        toggleFavorite: (id) => touch(id, { favorite: !get().notes[id]?.favorite }),
        togglePinned: (id) => touch(id, { pinned: !get().notes[id]?.pinned }),
        toggleLocked: (id) => touch(id, { locked: !get().notes[id]?.locked }),

        moveNote(id, workspaceId, parentId = null) {
          const notes = Object.values(get().notes);
          if (wouldCycle(notes, id, parentId)) return false;
          const ids = [id, ...descendantIds(notes, id)];
          set((s) => {
            const next = { ...s.notes };
            for (const nid of ids) next[nid] = { ...next[nid]!, workspaceId, ...(nid === id ? { parentId } : {}), updatedAt: nowISO() };
            return { notes: next };
          });
          return true;
        },

        duplicateNote(id) {
          const n = get().notes[id];
          if (!n) return;
          const copy = get().createNote({ workspaceId: n.workspaceId, parentId: n.parentId, title: `${n.title || 'Untitled'} (copy)`, icon: n.icon, content: structuredClone(n.content), tags: [...n.tags], cover: n.cover });
          return copy;
        },

        trashNote(id) {
          const notes = Object.values(get().notes);
          const ids = [id, ...descendantIds(notes, id).filter((d) => !get().notes[d]?.deletedAt)];
          const ts = nowISO();
          set((s) => {
            const next = { ...s.notes };
            for (const nid of ids) next[nid] = { ...next[nid]!, deletedAt: ts, pinned: false };
            return { notes: next, recentNoteIds: s.recentNoteIds.filter((x) => !ids.includes(x)) };
          });
          return ids;
        },

        restoreNote(id) {
          const s = get();
          const n = s.notes[id];
          if (!n) return;
          const ts = n.deletedAt;
          const ids = [id, ...descendantIds(Object.values(s.notes), id).filter((d) => s.notes[d]?.deletedAt === ts)];
          const parentGone = n.parentId && (!s.notes[n.parentId] || s.notes[n.parentId]!.deletedAt);
          const wsGone = !s.workspaces.some((w) => w.id === n.workspaceId);
          set((st) => {
            const next = { ...st.notes };
            for (const nid of ids) next[nid] = { ...next[nid]!, deletedAt: null };
            next[id] = { ...next[id]!, parentId: parentGone ? null : n.parentId, workspaceId: wsGone ? (st.workspaces[0]?.id ?? n.workspaceId) : n.workspaceId };
            return { notes: next };
          });
        },

        deleteForever(id) {
          set((s) => {
            const next = { ...s.notes };
            const ids = [id, ...descendantIds(Object.values(s.notes), id)];
            for (const nid of ids) delete next[nid];
            for (const n of Object.values(next)) if (n.parentId && ids.includes(n.parentId)) next[n.id] = { ...n, parentId: null };
            return {
              notes: next,
              versions: s.versions.filter((v) => !ids.includes(v.noteId)),
              comments: s.comments.filter((c) => !ids.includes(c.noteId)),
              recentNoteIds: s.recentNoteIds.filter((x) => !ids.includes(x)),
            };
          });
        },

        emptyTrash() {
          for (const n of Object.values(get().notes)) if (n.deletedAt) get().deleteForever(n.id);
        },

        purgeExpired() {
          const { purged } = partitionExpired(Object.values(get().notes));
          for (const id of purged) get().deleteForever(id);
          return purged.length;
        },

        markVisited(id) {
          set((s) => (s.recentNoteIds[0] === id ? s : { recentNoteIds: [id, ...s.recentNoteIds.filter((x) => x !== id)].slice(0, 20) }));
        },

        getOrCreateDaily(key) {
          const existing = Object.values(get().notes).find((n) => n.isDaily && n.dailyDate === key && !n.deletedAt);
          if (existing) return existing;
          const s = get();
          const tplId = s.settings.dailyTemplateId ?? DEFAULT_DAILY_TEMPLATE_ID;
          const note = s.createNote({ templateId: tplId, title: dailyTitle(key), icon: '📅', tags: ['journal'], workspaceId: s.workspaces.find((w) => w.name === 'Personal')?.id });
          const patched: Note = { ...note, isDaily: true, dailyDate: key, cover: null };
          set((st) => ({ notes: { ...st.notes, [note.id]: patched } }));
          return patched;
        },

        saveAsTemplate(id) {
          const n = get().notes[id];
          if (!n) return;
          const t = get().createNote({ workspaceId: n.workspaceId, title: n.title || 'Untitled template', icon: n.icon, content: structuredClone(n.content), tags: [...n.tags], cover: n.cover });
          set((s) => ({ notes: { ...s.notes, [t.id]: { ...s.notes[t.id]!, isTemplate: true, templateCategory: 'My templates' } }, userTemplates: [...s.userTemplates, t.id] }));
          return get().notes[t.id];
        },

        snapshot(id, reason = 'manual') {
          const n = get().notes[id];
          if (!n) return;
          const v: NoteVersion = { id: uid('v'), noteId: id, title: n.title, content: structuredClone(n.content), plainText: n.plainText, createdAt: nowISO(), reason };
          set((s) => ({ versions: pruneVersions([...s.versions, v], id) }));
        },

        restoreVersion(versionId) {
          const v = get().versions.find((x) => x.id === versionId);
          if (!v) return;
          const n = get().notes[v.noteId];
          if (!n) return;
          get().snapshot(n.id, 'manual');
          touch(n.id, { content: structuredClone(v.content), plainText: v.plainText, title: v.title });
          get().snapshot(n.id, 'restore');
        },

        createWorkspace(name, color = 'indigo', icon) {
          const ws: Workspace = { id: uid('ws'), name: name.trim() || 'Untitled', icon: icon || name.trim().charAt(0).toUpperCase() || 'W', color, order: get().workspaces.length, createdAt: nowISO() };
          set((s) => ({ workspaces: [...s.workspaces, ws] }));
          return ws;
        },
        updateWorkspace(id, patch) {
          set((s) => ({ workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
        },
        deleteWorkspace(id, moveTo) {
          set((s) => {
            const notes = { ...s.notes };
            for (const n of Object.values(notes)) if (n.workspaceId === id) notes[n.id] = { ...n, workspaceId: moveTo };
            return {
              notes,
              workspaces: s.workspaces.filter((w) => w.id !== id).map((w, i) => ({ ...w, order: i })),
              settings: s.settings.defaultWorkspaceId === id ? { ...s.settings, defaultWorkspaceId: moveTo } : s.settings,
            };
          });
        },
        reorderWorkspaces(ids) {
          set((s) => ({ workspaces: ids.map((id, i) => ({ ...s.workspaces.find((w) => w.id === id)!, order: i })).filter((w) => w.id) }));
        },

        upsertTag(name, color) {
          const clean = name.trim().toLowerCase();
          if (!clean) return;
          set((s) => {
            const existing = s.tags.find((t) => t.name === clean);
            if (existing && !color) return s;
            const palette: TagColor[] = ['indigo', 'teal', 'amber', 'pink', 'blue', 'green', 'violet', 'orange', 'red', 'gray'];
            const c = color ?? palette[s.tags.length % palette.length]!;
            return { tags: existing ? s.tags.map((t) => (t.name === clean ? { ...t, color: c } : t)) : [...s.tags, { name: clean, color: c }] };
          });
        },
        renameTag(from, to) {
          const target = to.trim().toLowerCase();
          if (!target || from === target) return;
          set((s) => {
            const notes = { ...s.notes };
            for (const n of Object.values(notes)) {
              if (n.tags.includes(from)) notes[n.id] = { ...n, tags: [...new Set(n.tags.map((t) => (t === from ? target : t)))] };
            }
            const exists = s.tags.some((t) => t.name === target);
            return { notes, tags: exists ? s.tags.filter((t) => t.name !== from) : s.tags.map((t) => (t.name === from ? { ...t, name: target } : t)) };
          });
        },
        deleteTag(name) {
          set((s) => {
            const notes = { ...s.notes };
            for (const n of Object.values(notes)) if (n.tags.includes(name)) notes[n.id] = { ...n, tags: n.tags.filter((t) => t !== name) };
            return { notes, tags: s.tags.filter((t) => t.name !== name) };
          });
        },

        addComment(input) {
          const c: Comment = { resolved: false, ...input, id: uid('c'), createdAt: nowISO() };
          set((s) => ({ comments: [...s.comments, c] }));
          return c;
        },
        updateComment(id, patch) {
          set((s) => ({ comments: s.comments.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
        },
        deleteComment(id) {
          set((s) => ({ comments: s.comments.filter((c) => c.id !== id && c.parentId !== id) }));
        },

        updateProfile(id, patch) {
          set((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
        },
        addProfile(name, color) {
          const p: Profile = { id: uid('p'), name, avatar: name.slice(0, 2).toUpperCase(), color };
          set((s) => ({ profiles: [...s.profiles, p] }));
          return p;
        },

        updateSettings(patch) {
          set((s) => ({ settings: { ...s.settings, ...patch } }));
        },

        setReview(state) {
          set((s) => ({ reviews: { ...s.reviews, [state.cardId]: state } }));
        },
        pushRecentSearch(q) {
          const clean = q.trim();
          if (!clean) return;
          set((s) => ({ recentSearches: [clean, ...s.recentSearches.filter((x) => x !== clean)].slice(0, 8) }));
        },

        loadDemo() {
          const s = get();
          const name = me(s).name !== 'You' ? me(s).name : 'Keisha';
          const demo = buildDemoData(name);
          const profiles = demo.profiles.map((p) => (p.isMe ? { ...p, ...(s.profiles.find((x) => x.isMe) ?? {}), id: ME_ID, isMe: true } : p));
          set({
            workspaces: demo.workspaces,
            notes: Object.fromEntries(demo.notes.map((n) => [n.id, n])),
            versions: demo.versions,
            comments: demo.comments,
            profiles,
            tags: demo.tags,
            reviews: {},
            recentNoteIds: ['n-ideas', 'n-fyp', 'n-cap', 'n-kyoto', 'n-exam'],
            userTemplates: [],
            settings: { ...s.settings, onboarded: true, defaultWorkspaceId: 'ws-personal' },
          });
        },

        startFresh() {
          const s = get();
          const name = me(s).name;
          const ws = DEFAULT_WORKSPACES(new Date());
          set({
            workspaces: ws,
            notes: {},
            versions: [],
            comments: [],
            tags: [],
            reviews: {},
            recentNoteIds: [],
            userTemplates: [],
            profiles: s.profiles.length ? s.profiles.filter((p) => p.isMe) : DEMO_PROFILES(name).filter((p) => p.isMe),
            settings: { ...s.settings, onboarded: true, defaultWorkspaceId: ws[0]!.id },
          });
          const welcome = get().createNote({ title: 'Welcome to Folia', icon: '🌱', workspaceId: ws[0]!.id, content: welcomeDoc() });
          get().updateNote(welcome.id, { pinned: true });
        },

        clearAll() {
          set({ ...freshState(), hydrated: true });
        },

        replaceAll(data) {
          set({ ...freshState(), ...data, schemaVersion: CURRENT_SCHEMA_VERSION, settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) } });
        },
      };
    },
    {
      name: 'folia-state',
      version: CURRENT_SCHEMA_VERSION,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s): DataState => ({
        schemaVersion: s.schemaVersion,
        workspaces: s.workspaces,
        notes: s.notes,
        versions: s.versions,
        comments: s.comments,
        profiles: s.profiles,
        tags: s.tags,
        settings: s.settings,
        reviews: s.reviews,
        recentSearches: s.recentSearches,
        recentNoteIds: s.recentNoteIds,
        userTemplates: s.userTemplates,
      }),
      migrate: (persisted, version) => migrate((persisted ?? {}) as Record<string, unknown>, version) as unknown as DataState,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<DataState>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}), ai: { ...DEFAULT_SETTINGS.ai, ...(p.settings?.ai ?? {}) } } };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) console.warn('Folia: storage could not be read, starting with a clean slate.', error);
        useStore.setState({ hydrated: true });
        state?.purgeExpired();
      },
    },
  ),
);

function welcomeDoc(): JSONContent {
  return {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'This is your calm corner for notes, plans and ideas. A few things to try:' }] },
      {
        type: 'taskList',
        content: [
          ['Type / to open the block menu', false],
          ['Press ⌘K (Ctrl+K) to search everything', false],
          ['Link pages by typing [[ and a page name', false],
          ['Select text to format it or leave a comment', false],
          ['Try the ✨ button for offline AI helpers', false],
        ].map(([text, checked]) => ({ type: 'taskItem', attrs: { checked }, content: [{ type: 'paragraph', content: [{ type: 'text', text: text as string }] }] })),
      },
      { type: 'callout', attrs: { tone: 'info', emoji: '🔒' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Everything stays on this device. Export a backup any time from Settings.' }] }] },
    ],
  };
}

/* ------------------------------------------------------------------ selectors */
export const selectAliveNotes = (s: DataState) => Object.values(s.notes).filter((n) => !n.deletedAt && !n.isTemplate);
export const sortByUpdated = (a: Note, b: Note) => b.updatedAt.localeCompare(a.updatedAt);
