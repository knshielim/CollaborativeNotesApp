import type { JSONContent } from '@tiptap/core';

export type ID = string;
export type ISODate = string; // ISO-8601 timestamp

export type NoteStatus = 'idea' | 'draft' | 'in-progress' | 'review' | 'done' | 'archived';
export type Priority = 'high' | 'medium' | 'low';

export interface Workspace {
  id: ID;
  name: string;
  icon: string; // emoji or single letter
  color: WorkspaceColor;
  order: number;
  createdAt: ISODate;
}

export type WorkspaceColor = 'indigo' | 'violet' | 'teal' | 'rose' | 'amber' | 'emerald' | 'sky' | 'slate';

export interface Cover {
  kind: 'gradient' | 'image';
  value: string; // gradient id or asset id
  position?: number; // 0-100 vertical focus
}

export interface Reminder {
  at: ISODate;
  fired: boolean;
}

export interface Note {
  id: ID;
  workspaceId: ID;
  parentId?: ID | null;
  title: string;
  icon?: string;
  cover?: Cover | null;
  content: JSONContent;
  plainText: string;
  tags: string[];
  status?: NoteStatus | null;
  priority?: Priority | null;
  favorite: boolean;
  pinned: boolean;
  locked: boolean;
  isTemplate: boolean;
  templateCategory?: string;
  isDaily?: boolean;
  dailyDate?: string; // yyyy-MM-dd
  createdAt: ISODate;
  updatedAt: ISODate;
  deletedAt?: ISODate | null;
  sharedFrom?: { sharedAt: ISODate; author?: string } | null;
  reminder?: Reminder | null;
  order?: number;
}

export type VersionReason = 'auto' | 'manual' | 'restore' | 'close';

export interface NoteVersion {
  id: ID;
  noteId: ID;
  title: string;
  content: JSONContent;
  plainText: string;
  createdAt: ISODate;
  reason: VersionReason;
}

export interface CommentAnchor {
  quote: string;
}

export interface Comment {
  id: ID;
  noteId: ID;
  anchor?: CommentAnchor | null;
  authorId: ID;
  body: string;
  parentId?: ID | null;
  resolved: boolean;
  createdAt: ISODate;
}

export interface Profile {
  id: ID;
  name: string;
  avatar: string; // emoji or initials
  color: string; // hex
  email?: string;
  isMe?: boolean;
}

export interface Tag {
  name: string;
  color: TagColor;
}

export type TagColor = 'gray' | 'red' | 'orange' | 'amber' | 'green' | 'teal' | 'blue' | 'indigo' | 'violet' | 'pink';

export interface Asset {
  id: ID;
  blob: Blob;
  mime: string;
  size: number;
  createdAt: ISODate;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type Accent = 'indigo' | 'violet' | 'teal' | 'rose' | 'amber' | 'forest';
export type EditorFont = 'sans' | 'serif' | 'mono';
export type EditorWidth = 'narrow' | 'wide' | 'full';

export interface AiSettings {
  enabled: boolean;
  provider: 'gemini';
  apiKey: string;
  model: string;
}

export interface Settings {
  onboarded: boolean;
  theme: ThemeMode;
  accent: Accent;
  editorFont: EditorFont;
  editorWidth: EditorWidth;
  spellcheck: boolean;
  defaultWorkspaceId: ID | null;
  dailyTemplateId: ID | null;
  ai: AiSettings;
  reduceMotion: boolean;
  ambientSound: boolean;
  typewriter: boolean;
}

export interface Flashcard {
  id: ID; // stable hash of note + front
  noteId: ID;
  front: string;
  back: string;
}

export interface ReviewState {
  cardId: ID;
  ease: number;
  interval: number; // days
  repetitions: number;
  due: ISODate;
  lastReviewed?: ISODate;
}

export interface RecentSearch {
  q: string;
  at: ISODate;
}
