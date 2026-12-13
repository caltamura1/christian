import { describe, expect, it } from 'vitest';
import { renderPreview } from '../src/preview';

describe('renderPreview', () => {
  it('hides frontmatter and renders the template blocks', () => {
    const html = renderPreview('---\ntype: npc\n---\n# Name\n*Human · CR 1*\n\n> **At the table:** a · b\n\n- **Flaw:** x\n\n| A | B |\n|:-:|---|\n| 1 | 2 |\n');
    expect(html).not.toContain('type: npc');
    expect(html).toContain('<h1>Name</h1>');
    expect(html).toContain('<p><em>Human · CR 1</em></p>');
    expect(html).toContain('<blockquote><strong>At the table:</strong> a · b</blockquote>');
    expect(html).toContain('<li><strong>Flaw:</strong> x</li>');
    expect(html).toContain('<th class="center">A</th><th>B</th>');
  });

  it('escapes HTML so text can never inject markup', () => {
    const html = renderPreview('# <img src=x onerror=alert(1)>\n<script>alert(1)</script>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;script&gt;');
  });

  it('joins stat lines with line breaks like Obsidian', () => {
    expect(renderPreview('**Skills** A +1\n**Senses** B')).toBe('<p><strong>Skills</strong> A +1<br><strong>Senses</strong> B</p>');
  });
});
