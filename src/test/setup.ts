import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

// jsdom lacks a few browser APIs that UI components touch.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({ matches: false, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false }) as MediaQueryList;
}
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- test polyfill
(globalThis as any).ResizeObserver ??= RO;
Element.prototype.scrollIntoView ??= function () {};
