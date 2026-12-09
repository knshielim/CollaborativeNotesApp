import type { Accent, TagColor, WorkspaceColor } from '@/lib/types';

export const COVER_GRADIENTS: { id: string; label: string; css: string }[] = [
  { id: 'dawn', label: 'Dawn', css: 'linear-gradient(120deg,#a5b4fc 0%,#f0abfc 50%,#fda4af 100%)' },
  { id: 'lagoon', label: 'Lagoon', css: 'linear-gradient(120deg,#5eead4 0%,#60a5fa 100%)' },
  { id: 'meadow', label: 'Meadow', css: 'linear-gradient(120deg,#bbf7d0 0%,#86efac 40%,#fde68a 100%)' },
  { id: 'dusk', label: 'Dusk', css: 'linear-gradient(120deg,#312e81 0%,#6d28d9 55%,#db2777 100%)' },
  { id: 'paper', label: 'Paper', css: 'linear-gradient(120deg,#f5f5f4 0%,#e7e5e4 100%)' },
  { id: 'citrus', label: 'Citrus', css: 'linear-gradient(120deg,#fde047 0%,#fb923c 100%)' },
  { id: 'ink', label: 'Ink', css: 'linear-gradient(120deg,#0f172a 0%,#334155 100%)' },
  { id: 'sorbet', label: 'Sorbet', css: 'linear-gradient(120deg,#fbcfe8 0%,#ddd6fe 50%,#bae6fd 100%)' },
  { id: 'forest', label: 'Forest', css: 'linear-gradient(120deg,#14532d 0%,#15803d 60%,#65a30d 100%)' },
  { id: 'aurora', label: 'Aurora', css: 'radial-gradient(circle at 20% 20%,#a78bfa 0%,transparent 40%),radial-gradient(circle at 80% 30%,#34d399 0%,transparent 45%),linear-gradient(120deg,#1e1b4b,#0f172a)' },
];

export const WORKSPACE_COLORS: Record<WorkspaceColor, { chip: string; dot: string; hex: string }> = {
  indigo: { chip: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200', dot: 'bg-indigo-500', hex: '#6366f1' },
  violet: { chip: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200', dot: 'bg-violet-500', hex: '#8b5cf6' },
  teal: { chip: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200', dot: 'bg-teal-500', hex: '#14b8a6' },
  rose: { chip: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200', dot: 'bg-rose-500', hex: '#f43f5e' },
  amber: { chip: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200', dot: 'bg-amber-500', hex: '#f59e0b' },
  emerald: { chip: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200', dot: 'bg-emerald-500', hex: '#10b981' },
  sky: { chip: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200', dot: 'bg-sky-500', hex: '#0ea5e9' },
  slate: { chip: 'bg-slate-200 text-slate-700 dark:bg-slate-500/25 dark:text-slate-200', dot: 'bg-slate-500', hex: '#64748b' },
};

export const TAG_COLORS: Record<TagColor, string> = {
  gray: 'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200',
  red: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-200',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  green: 'bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-200',
  teal: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-200',
  indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200',
  pink: 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-200',
};

export const ACCENTS: { id: Accent; label: string; hex: string }[] = [
  { id: 'indigo', label: 'Indigo', hex: '#4f46e5' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
  { id: 'teal', label: 'Teal', hex: '#0f766e' },
  { id: 'rose', label: 'Rose', hex: '#e11d48' },
  { id: 'amber', label: 'Amber', hex: '#b45309' },
  { id: 'forest', label: 'Forest', hex: '#15803d' },
];

export const STATUSES = [
  { id: 'idea', label: 'Idea', emoji: '💡' },
  { id: 'draft', label: 'Draft', emoji: '✏️' },
  { id: 'in-progress', label: 'In progress', emoji: '🚧' },
  { id: 'review', label: 'In review', emoji: '👀' },
  { id: 'done', label: 'Done', emoji: '✅' },
  { id: 'archived', label: 'Archived', emoji: '🗄️' },
] as const;

export const PRIORITY_STYLES = {
  high: { label: 'High', cls: 'bg-success-soft text-success' },
  medium: { label: 'Medium', cls: 'bg-warning-soft text-warning' },
  low: { label: 'Low', cls: 'bg-info-soft text-info' },
  neutral: { label: 'Tag', cls: 'bg-surface-3 text-fg-muted' },
} as const;

export const NOTE_EMOJIS = ['📝', '💡', '📚', '🎯', '🚀', '🧠', '🌱', '📅', '✈️', '🍳', '🎨', '🧪', '💼', '📊', '🔖', '🗂️', '🧭', '🎧', '🏃', '❤️', '⭐', '🔥', '🌙', '☕', '🪴', '🧩', '📌', '🐛', '📖', '🎓', '🗺️', '💬', '🛠️', '🌈', '🎵', '🏡', '🍀', '⚡', '🔬', '🧘'];
