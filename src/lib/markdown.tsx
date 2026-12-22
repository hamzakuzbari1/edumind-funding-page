import { Fragment, type ReactNode } from "react";

// A small, safe Markdown renderer for the detail files and daily reports.
// It builds React elements (never raw HTML) and only makes https links clickable.

const INLINE = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)|(?<=^|[\s(:])(https:\/\/[^\s)<]+)|\*\*([^*]+)\*\*|`([^`]+)`/g;

function Link({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0, i = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    if (m[2]) out.push(<Link key={i++} href={m[2]}>{m[1]}</Link>);
    else if (m[3]) out.push(<Link key={i++} href={m[3]}>{m[3]}</Link>);
    else if (m[4]) out.push(<strong key={i++}>{m[4]}</strong>);
    else if (m[5]) out.push(<code key={i++}>{m[5]}</code>);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

const LOG_HEADING = /لمين مفتوحة|شو لازم نسأل|سجل التحديثات|change\s*log|^updates?$/i;

interface Props {
  text: string;
  /** Leave out the "what to ask" and "change log" sections, which the page shows in their own boxes. */
  skipLog?: boolean;
}

export function Markdown({ text, skipLog = false }: Props) {
  const blocks: ReactNode[] = [];
  let list: string[] | null = null;
  let table: string[][] | null = null;
  let skip = false;
  let n = 0;

  const flushList = () => {
    if (!list) return;
    const items = list;
    blocks.push(<ul key={n++}>{items.map((t, i) => <li key={i} dir="auto"><Inline text={t} /></li>)}</ul>);
    list = null;
  };
  const flushTable = () => {
    if (!table) return;
    const [head, ...rows] = table;
    blocks.push(
      <div className="scroll" key={n++}>
        <table>
          <tbody>
            <tr>{head.map((c, i) => <th key={i} dir="auto"><Inline text={c} /></th>)}</tr>
            {rows.map((r, ri) => <tr key={ri}>{r.map((c, i) => <td key={i} dir="auto"><Inline text={c} /></td>)}</tr>)}
          </tbody>
        </table>
      </div>,
    );
    table = null;
  };

  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      skip = skipLog && h[1].length === 2 && LOG_HEADING.test(h[2].trim());
      if (skip || h[1].length === 1) { flushList(); flushTable(); continue; }
    }
    if (skip) continue;

    if (/^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      flushList();
      (table ??= []).push(cells);
      continue;
    }
    flushTable();

    const li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (h) {
      flushList();
      const level = Math.min(h[1].length + 1, 4);
      const Tag = (`h${level}`) as "h2" | "h3" | "h4";
      blocks.push(<Tag key={n++} dir="auto"><Inline text={h[2]} /></Tag>);
    } else if (li) {
      (list ??= []).push(li[1]);
    } else if (!line.trim()) {
      flushList();
    } else {
      flushList();
      blocks.push(<p key={n++} dir="auto"><Inline text={line} /></p>);
    }
  }
  flushList();
  flushTable();
  return <>{blocks.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</>;
}
