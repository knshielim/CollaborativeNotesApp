/**
 * Storage schema versions. Every persisted snapshot carries `schemaVersion`; on load we run each
 * migration in order so future releases never wipe user data.
 */
export const CURRENT_SCHEMA_VERSION = 2;

type AnyState = Record<string, unknown> & { schemaVersion?: number };

const migrations: Record<number, (s: AnyState) => AnyState> = {
  // v1 → v2: notes gained `locked`, `pinned`, `reminder`; settings gained `ai` + `typewriter`.
  2: (s) => {
    const notes = (s.notes ?? {}) as Record<string, Record<string, unknown>>;
    const next: Record<string, Record<string, unknown>> = {};
    for (const [id, n] of Object.entries(notes)) {
      next[id] = { pinned: false, locked: false, reminder: null, tags: [], ...n };
    }
    const settings = (s.settings ?? {}) as Record<string, unknown>;
    return {
      ...s,
      notes: next,
      settings: {
        typewriter: false,
        ai: { enabled: false, provider: 'gemini', apiKey: '', model: 'gemini-2.5-flash' },
        ...settings,
      },
    };
  },
};

export function migrate(state: AnyState, fromVersion: number): AnyState {
  let s = { ...state };
  for (let v = fromVersion + 1; v <= CURRENT_SCHEMA_VERSION; v++) {
    const m = migrations[v];
    if (m) s = m(s);
  }
  s.schemaVersion = CURRENT_SCHEMA_VERSION;
  return s;
}
