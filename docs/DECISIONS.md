# Decisions log

Format: date | decision | why | alternatives considered

- 2026-12-09 | Push to `claude/trusting-tesla-jvkwgp` instead of `main` | The cloud execution environment restricts pushes to this designated branch; the repo has no `main` yet. A PR / merge into `main` is left for Keisha. | push to main (not permitted here), `feature/overnight-build`
- 2026-12-09 | Treat the existing `docs/RUN_LOCK` (2h old, no other content) as stale and start fresh at P0 | Lock was older than the 45-minute threshold and no PROGRESS.md existed | waiting (pointless; lock was stale)
- 2026-12-09 | Pin well-known stable majors (React 18.3, Vite 5.4, Tailwind 3.4, TipTap 2.10, Vitest 2.1, TS 5.6, ESLint 9) instead of the newest registry majors | The brief asks for React 18; these versions have mature, documented APIs which minimises overnight risk | latest majors (React 19, Vite 8, Tailwind 4, TipTap 3)
- 2026-12-09 | Hand-written Markdown <-> TipTap JSON converter (`src/lib/markdown.ts`) | No DOM needed, fully unit-testable, covers Folia-specific blocks (callouts, math, mermaid, wiki links) | remark/unified (heavy), tiptap-markdown (no custom nodes)
- 2026-12-09 | Own word-level LCS diff (`src/lib/diff.ts`) | ~80 lines, testable, no dependency | `diff` package
- 2026-12-09 | Fonts: Inter Variable (UI) + Fraunces Variable (display) + JetBrains Mono, via @fontsource | Self-hosted, no Google CDN, Fraunces gives the brand a warm literary personality | Geist, Source Serif
