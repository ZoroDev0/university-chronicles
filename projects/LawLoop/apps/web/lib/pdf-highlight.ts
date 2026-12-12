/** Text-layer highlighting helpers for the PDF viewer (pure functions, unit-tested). */

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[“”"‘’'`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Character range [start, end) of the longest run of consecutive words in `line` that also
 * appears, in order, inside the cited quote. Requires 4+ words (or the whole line when the line
 * itself is short) so common phrases do not light up unrelated text.
 */
export function citedSpan(line: string, quoteNorm: string): [number, number] | null {
  const words: { w: string; start: number; end: number }[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) words.push({ w: norm(m[0]), start: m.index, end: m.index + m[0].length });
  if (!words.length) return null;
  let best: [number, number] | null = null;
  let bestLen = 0;
  for (let i = 0; i < words.length; i++) {
    let j = i;
    let phrase = words[i].w;
    if (!phrase || !quoteNorm.includes(phrase)) continue;
    while (j + 1 < words.length && quoteNorm.includes(`${phrase} ${words[j + 1].w}`)) {
      j += 1;
      phrase = `${phrase} ${words[j].w}`;
    }
    const count = j - i + 1;
    if (count > bestLen) {
      bestLen = count;
      best = [words[i].start, words[j].end];
    }
    if (j === words.length - 1) break;
  }
  const minWords = Math.min(4, words.length);
  if (!best || bestLen < minWords || (words.length < 4 && line.trim().length < 12)) return null;
  return best;
}

