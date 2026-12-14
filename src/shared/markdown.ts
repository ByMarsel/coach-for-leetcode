export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inline(escaped: string): string {
  return escaped
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,6} (.+)$/gm, '<strong>$1</strong>');
}

// Escapes first, then adds a few tags, so model output never reaches the DOM as raw HTML.
export function renderMarkdown(src: string): string {
  const parts = src.split('```');
  return parts
    .map((part, i) => {
      if (i % 2 === 0) {
        // The container uses pre-wrap, so a newline next to a <pre> block would render as an extra empty line.
        let text = part;
        if (i > 0) text = text.replace(/^\n/, '');
        if (i < parts.length - 1) text = text.replace(/\n$/, '');
        return inline(escapeHtml(text));
      }
      const nl = part.indexOf('\n');
      const code = nl >= 0 ? part.slice(nl + 1) : part;
      return `<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`;
    })
    .join('');
}

// While a reply streams in, hide markers whose closing half has not arrived yet, so `**` or a fence label never flashes.
export function stablePartial(src: string): string {
  const text = src.replace(/`{1,2}$/, '');
  const parts = text.split('```');
  const last = parts.length - 1;
  const tail = parts[last] ?? '';
  if (last % 2 === 1) {
    if (tail.includes('\n')) return text;
    return parts.slice(0, last).join('```').replace(/\n$/, '');
  }
  let prose = tail;
  if ((prose.match(/\*\*/g) ?? []).length % 2 === 1) {
    const at = prose.lastIndexOf('**');
    prose = prose.slice(0, at) + prose.slice(at + 2);
  }
  if ((prose.match(/`/g) ?? []).length % 2 === 1) {
    const at = prose.lastIndexOf('`');
    prose = prose.slice(0, at) + prose.slice(at + 1);
  }
  return [...parts.slice(0, last), prose].join('```');
}
