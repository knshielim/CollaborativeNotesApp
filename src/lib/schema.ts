import { z } from 'zod';

const jsonContent: z.ZodType<Record<string, unknown>> = z.record(z.unknown());

export const workspaceSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  icon: z.string(),
  color: z.enum(['indigo', 'violet', 'teal', 'rose', 'amber', 'emerald', 'sky', 'slate']),
  order: z.number(),
  createdAt: z.string(),
});

export const noteSchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  parentId: z.string().nullable().optional(),
  title: z.string(),
  icon: z.string().optional(),
  cover: z.object({ kind: z.enum(['gradient', 'image']), value: z.string(), position: z.number().optional() }).nullable().optional(),
  content: jsonContent,
  plainText: z.string(),
  tags: z.array(z.string()),
  status: z.enum(['idea', 'draft', 'in-progress', 'review', 'done', 'archived']).nullable().optional(),
  priority: z.enum(['high', 'medium', 'low']).nullable().optional(),
  favorite: z.boolean(),
  pinned: z.boolean(),
  locked: z.boolean(),
  isTemplate: z.boolean(),
  templateCategory: z.string().optional(),
  isDaily: z.boolean().optional(),
  dailyDate: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
  sharedFrom: z.object({ sharedAt: z.string(), author: z.string().optional() }).nullable().optional(),
  reminder: z.object({ at: z.string(), fired: z.boolean() }).nullable().optional(),
  order: z.number().optional(),
});

export const versionSchema = z.object({
  id: z.string(),
  noteId: z.string(),
  title: z.string(),
  content: jsonContent,
  plainText: z.string(),
  createdAt: z.string(),
  reason: z.enum(['auto', 'manual', 'restore', 'close']),
});

export const commentSchema = z.object({
  id: z.string(),
  noteId: z.string(),
  anchor: z.object({ quote: z.string() }).nullable().optional(),
  authorId: z.string(),
  body: z.string(),
  parentId: z.string().nullable().optional(),
  resolved: z.boolean(),
  createdAt: z.string(),
});

export const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatar: z.string(),
  color: z.string(),
  email: z.string().optional(),
  isMe: z.boolean().optional(),
});

export const tagSchema = z.object({
  name: z.string(),
  color: z.enum(['gray', 'red', 'orange', 'amber', 'green', 'teal', 'blue', 'indigo', 'violet', 'pink']),
});

export const backupSchema = z.object({
  app: z.literal('folia'),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  data: z.object({
    workspaces: z.array(workspaceSchema),
    notes: z.array(noteSchema),
    versions: z.array(versionSchema).default([]),
    comments: z.array(commentSchema).default([]),
    profiles: z.array(profileSchema).default([]),
    tags: z.array(tagSchema).default([]),
    settings: z.record(z.unknown()).optional(),
    reviews: z.record(z.unknown()).optional(),
    assets: z.array(z.object({ id: z.string(), mime: z.string(), dataUrl: z.string() })).optional(),
  }),
});

export type Backup = z.infer<typeof backupSchema>;

export const sharePayloadSchema = z.object({
  v: z.literal(1),
  title: z.string(),
  icon: z.string().optional(),
  cover: z.object({ kind: z.enum(['gradient', 'image']), value: z.string() }).nullable().optional(),
  content: jsonContent,
  tags: z.array(z.string()).default([]),
  author: z.string().optional(),
  sharedAt: z.string(),
});

export type SharePayload = z.infer<typeof sharePayloadSchema>;
