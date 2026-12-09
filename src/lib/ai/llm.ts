import type { AiSettings } from '../types';

/**
 * Optional "bring your own key" generative AI. Off by default. The key never leaves the browser
 * except in the request to the chosen provider, and only the text the user selected is sent.
 */
export interface LlmProvider {
  id: string;
  label: string;
  models: { id: string; label: string }[];
  generate(prompt: string, opts: { apiKey: string; model: string; signal?: AbortSignal }): Promise<string>;
}

export const gemini: LlmProvider = {
  id: 'gemini',
  label: 'Google Gemini',
  models: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (fast)' },
    { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (fastest)' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (best quality)' },
  ],
  async generate(prompt, { apiKey, model, signal }) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4 } }),
      signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Gemini request failed (${res.status}). ${detail.slice(0, 200)}`);
    }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    if (!text) throw new Error('Gemini returned an empty response.');
    return text.trim();
  },
};

export const providers: Record<string, LlmProvider> = { gemini };

export function llmReady(ai: AiSettings | undefined): ai is AiSettings {
  return !!ai && ai.enabled && !!ai.apiKey.trim();
}

export type RewriteMode = 'shorter' | 'longer' | 'formal' | 'friendly' | 'fix';

export const prompts = {
  summarize: (text: string) => `Summarise the following notes in 3-5 concise bullet points. Reply with plain text bullets starting with "- ".\n\n---\n${text}`,
  rewrite: (text: string, mode: RewriteMode) =>
    `Rewrite the text below to be ${
      { shorter: 'shorter and tighter', longer: 'more detailed and expansive', formal: 'more formal and professional', friendly: 'warmer and more friendly', fix: 'grammatically correct (fix spelling and grammar only)' }[mode]
    }. Keep the meaning and the language. Reply with the rewritten text only.\n\n---\n${text}`,
  translate: (text: string, lang: string) => `Translate the text below into ${lang}. Reply with the translation only.\n\n---\n${text}`,
  ask: (question: string, passages: { title: string; text: string }[]) =>
    `Answer the question using ONLY the note excerpts below. Cite sources as [1], [2]. If the answer isn't there, say so.\n\nQuestion: ${question}\n\n${passages
      .map((p, i) => `[${i + 1}] (${p.title}) ${p.text}`)
      .join('\n\n')}`,
};

export async function runLlm(ai: AiSettings, prompt: string, signal?: AbortSignal) {
  const provider = providers[ai.provider] ?? gemini;
  return provider.generate(prompt, { apiKey: ai.apiKey.trim(), model: ai.model, signal });
}
