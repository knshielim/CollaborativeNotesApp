import { describe, expect, it } from 'vitest';
import { docToMarkdown, markdownToDoc, parseFrontMatter, parseInline, parseMarkdownFile, textToDoc } from './markdown';
import { b, callout, code, codeBlock, doc, h, hr, link, math, p, quote, table, tasks, toPlainText, ul, wiki, ol } from './doc';

describe('markdown export', () => {
  it('serialises common blocks', () => {
    const md = docToMarkdown(
      doc(h(2, 'Plan'), p('Hello ', b('bold'), ' and ', code('x'), ' ', link('site', 'https://a.b')), ul('one', 'two'), ol('first'), tasks(['todo'], ['done', true]), quote('wise'), codeBlock('let x = 1;', 'js'), hr(), callout('warn', '⚠️', 'careful'), math('E=mc^2'), table([['A', 'B'], ['1', '2']]), p(wiki('Other', 'id'))),
      { title: 'Doc', tags: ['a', 'b'], frontMatter: true },
    );
    expect(md).toContain('title: "Doc"');
    expect(md).toContain('tags: ["a", "b"]');
    expect(md).toContain('## Plan');
    expect(md).toContain('Hello **bold** and `x` [site](https://a.b)');
    expect(md).toContain('- one\n- two');
    expect(md).toContain('1. first');
    expect(md).toContain('- [ ] todo\n- [x] done');
    expect(md).toContain('> wise');
    expect(md).toContain('```js\nlet x = 1;\n```');
    expect(md).toContain('> [!WARNING] ⚠️');
    expect(md).toContain('$$\nE=mc^2\n$$');
    expect(md).toContain('| A | B |\n| --- | --- |\n| 1 | 2 |');
    expect(md).toContain('[[Other]]');
  });
});

describe('markdown import', () => {
  it('parses front matter', () => {
    const r = parseFrontMatter('---\ntitle: "Hi"\ntags: [x, "y"]\nlist:\n  - a\n  - b\n---\nbody');
    expect(r.data).toEqual({ title: 'Hi', tags: ['x', 'y'], list: ['a', 'b'] });
    expect(r.body).toBe('body');
  });

  it('parses inline marks', () => {
    const nodes = parseInline('a **b** *c* `d` [e](http://f) [[G]] ==h== ~~i~~ $x^2$');
    const types = nodes.map((n) => n.type === 'text' ? (n.marks?.[0]?.type ?? 'text') : n.type);
    expect(types).toEqual(['text', 'bold', 'text', 'italic', 'text', 'code', 'text', 'link', 'text', 'wikiLink', 'text', 'highlight', 'text', 'strike', 'text', 'mathInline']);
  });

  it('round-trips through markdown', () => {
    const original = doc(h(2, 'Plan'), p('Some ', b('bold'), ' text'), ul('one', 'two'), tasks(['todo'], ['done', true]), codeBlock('x()', 'ts'), table([['A', 'B'], ['1', '2']]), callout('info', '💡', 'tip'));
    const back = markdownToDoc(docToMarkdown(original));
    expect(toPlainText(back)).toBe(toPlainText(original));
    expect(back.content?.map((c) => c.type)).toEqual(['heading', 'paragraph', 'bulletList', 'taskList', 'codeBlock', 'table', 'callout']);
  });

  it('handles nested lists, quotes, hr, images and mermaid', () => {
    const d = markdownToDoc('- a\n  - b\n- c\n\n> quoted\n\n***\n\n![cap](http://x/y.png)\n\n```mermaid\ngraph TD; A-->B\n```');
    expect(d.content?.[0]?.content?.[0]?.content?.[1]?.type).toBe('bulletList');
    expect(d.content?.map((c) => c.type)).toEqual(['bulletList', 'blockquote', 'horizontalRule', 'imageBlock', 'mermaid']);
  });

  it('parses a whole file with title from h1 and emoji icon', () => {
    const r = parseMarkdownFile('---\ntags: [Study, "#exam"]\n---\n# 📚 Biology\n\nCells are cool.');
    expect(r.title).toBe('Biology');
    expect(r.icon).toBe('📚');
    expect(r.tags).toEqual(['study', 'exam']);
    expect(toPlainText(r.doc)).toBe('Cells are cool.');
    expect(parseMarkdownFile('just text', 'my-file.md').title).toBe('my file');
  });

  it('converts plain text', () => {
    expect(toPlainText(textToDoc('a\nb\n\nc'))).toBe('a\nb\nc');
  });
});
