import React from 'react';

// Lays out the plain-text report. Text is only ever rendered as React text, never as HTML.

type Block =
  | { kind: 'heading'; text: string }
  | { kind: 'fields'; items: { label: string; value: string }[] }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'text'; text: string };

const LABEL = /^([A-Z][A-Z0-9+'&\/ .\-]*(?:\([^)]{0,12}\))?(?: vs v?\d+)?):(?:\s+|$)/;
const VERDICTS = ['NEEDS MET', 'PAGE QUALITY', 'CONFIDENCE', 'CATEGORY'];

const unbold = (line: string) => line.replace(/^\*\*([^*]+?):?\*\*:?/, '$1:');

/** "A: x | B: y" becomes two fields; a "|" that is not followed by a label stays in the value. */
function splitFields(line: string) {
  const out: { label: string; value: string }[] = [];
  for (const part of line.split(' | ')) {
    const match = part.match(LABEL);
    if (match) out.push({ label: match[1], value: part.slice(match[0].length) });
    else if (out.length) out[out.length - 1].value += ` | ${part}`;
    else return null;
  }
  return out;
}

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let open = false; // whether the next line may join the previous block

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    const last = open ? blocks[blocks.length - 1] : undefined;
    open = true;

    if (!line || /^(-{3,}|\*{3,}|_{3,}|```.*)$/.test(line)) {
      open = false;
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/) || line.match(/^[═=]{2,}\s*(.*?)\s*[═=]*$/) || line.match(/^\*\*([^*]+)\*\*:?$/);
    if (heading) {
      blocks.push({ kind: 'heading', text: heading[1] });
      open = false;
      continue;
    }
    if (line.startsWith('|')) {
      const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      if (last?.kind === 'table') last.rows.push(cells);
      else blocks.push({ kind: 'table', rows: [cells] });
      continue;
    }
    const item = line.match(/^([-*•]|\d+[.)])\s+(.*)$/);
    if (item) {
      const ordered = /\d/.test(item[1]);
      if (last?.kind === 'list' && last.ordered === ordered) last.items.push(item[2]);
      else blocks.push({ kind: 'list', ordered, items: [item[2]] });
      continue;
    }
    const fields = splitFields(unbold(line));
    if (fields) {
      if (last?.kind === 'fields') last.items.push(...fields);
      else blocks.push({ kind: 'fields', items: fields });
      continue;
    }
    // An indented line carries on the item above it.
    if (/^\s/.test(raw) && last?.kind === 'list') last.items[last.items.length - 1] += ` ${line}`;
    else if (/^\s/.test(raw) && last?.kind === 'fields') last.items[last.items.length - 1].value += ` ${line}`;
    else blocks.push({ kind: 'text', text: line });
  }
  return blocks;
}

/** Bold, links and bare addresses. Only http(s) addresses become links. */
function inline(text: string): React.ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|\[[^\]]*\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s)\]<>"']+[^\s)\]<>"'.,;:!?])/g)
    .map((part, i) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
      const link = part.match(/^\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/);
      const url = link?.[2] || (/^https?:\/\//.test(part) ? part : null);
      if (!url) return part;
      return (
        <a key={i} className="break-all underline" href={url} target="_blank" rel="noreferrer noopener">
          {link?.[1] || part}
        </a>
      );
    });
}

const line = { borderColor: 'var(--border-color)' };
const strong = { color: 'var(--text-primary)' };
const sentence = (label: string) =>
  (label.charAt(0) + label.slice(1).toLowerCase()).replace(/^Ctrl\+f/, 'Ctrl+F').replace(/^Nm /, 'NM ');

export function Report({ text }: { text: string }) {
  const blocks = parse(text);
  const all = blocks.flatMap((b) => (b.kind === 'fields' ? b.items : []));
  const verdicts = VERDICTS.map((label) => all.find((f) => f.label === label && f.value)).filter(Boolean) as typeof all;

  return (
    <div className="space-y-4 break-words text-sm leading-6">
      {verdicts.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2">
          {verdicts.map((v) => {
            // "HM - reason" shows the rating large and the reason under it.
            const [rating, ...reason] = v.value.split(/\s+(?:-|–|—)\s+/);
            return (
              <div key={v.label} className="rounded-xl border p-3" style={{ ...line, background: 'var(--bg-primary)', borderLeft: '3px solid var(--accent-color)' }}>
                <dt className="text-xs">{sentence(v.label)}</dt>
                <dd className="text-base font-semibold" style={strong}>{inline(rating)}</dd>
                {reason.length > 0 && <dd className="text-xs">{inline(reason.join(' - '))}</dd>}
              </div>
            );
          })}
        </dl>
      )}
      {blocks.map((b, i) => {
        if (b.kind === 'heading') {
          return <h3 key={i} className="border-b pb-1 pt-2 text-base font-semibold" style={{ ...line, ...strong }}>{inline(b.text)}</h3>;
        }
        if (b.kind === 'fields') {
          return (
            <dl key={i} className="overflow-hidden rounded-xl border" style={line}>
              {b.items.map((f, j) => (
                <div key={j} className="grid gap-x-4 px-3 py-2 sm:grid-cols-[11rem_1fr]" style={j ? { borderTop: '1px solid var(--border-color)' } : undefined}>
                  <dt className="font-semibold" style={strong}>{sentence(f.label)}</dt>
                  <dd>{inline(f.value)}</dd>
                </div>
              ))}
            </dl>
          );
        }
        if (b.kind === 'list') {
          const Tag = b.ordered ? 'ol' : 'ul';
          return (
            <Tag key={i} className={`space-y-1 pl-5 ${b.ordered ? 'list-decimal' : 'list-disc'}`}>
              {b.items.map((item, j) => <li key={j}>{inline(item)}</li>)}
            </Tag>
          );
        }
        if (b.kind === 'table') {
          const [head, ...body] = b.rows;
          return (
            <div key={i} className="overflow-x-auto rounded-xl border" style={line}>
              <table className="w-full text-left">
                <thead style={{ background: 'var(--bg-tertiary)', ...strong }}>
                  <tr>{head.map((c, j) => <th key={j} className="px-3 py-2 font-semibold">{inline(c)}</th>)}</tr>
                </thead>
                <tbody>
                  {body.map((cells, r) => (
                    <tr key={r} className="border-t align-top" style={line}>
                      {cells.map((c, j) => <td key={j} className="min-w-28 px-3 py-2">{inline(c)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={i}>{inline(b.text)}</p>;
      })}
    </div>
  );
}