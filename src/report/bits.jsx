// The building blocks of the printed report (update v10, file 05 §2): sections, tables, and charts as inline SVG
// with their numbers written on them, because nobody can point at paper.
import { showNum } from '../lib/period.js';
import { evenRows, labelLines, shortNum } from './reportText.js';

export const GREEN = '#799c46';
export const VIOLET = '#6c5fa8';
const RED = '#b4513f';
const PALE = '#c9c6d8';
const TONE = { good: GREEN, bad: RED, neutral: VIOLET };

/** How wide a chart is drawn, in the pixels of the paper (182mm between the margins): its text keeps its size. */
export const FULL = 684;
export const HALF = 330;
export const THIRD = 212;

/** A number, its title and what belongs to it. Without children: one line, so nobody thinks it was forgotten. */
export function Section({ no, title, aside, newPage = false, children }) {
  return (
    <section className={`rp-sec${newPage && children ? ' is-new' : ''}`} aria-labelledby={`rp-${no}`}>
      <header className="rp-head">
        <span className="rp-no" aria-hidden="true">
          {no}
        </span>
        <h2 id={`rp-${no}`}>{title}</h2>
        {aside && children && <p>{aside}</p>}
      </header>
      {children || <None />}
    </section>
  );
}

export const None = ({ children = 'No data for this period' }) => <p className="rp-none">{children}</p>;

/** '↑ 11,5%' in the colour of what it means; nothing when there is nothing to compare */
export const Change = ({ of }) => (of ? <span className={`rp-change is-${of.tone}`}>{of.text}</span> : null);

/** cols: [{ title, cell(row, i), num, wide, look }] (what isn't an object is left out); `total` = one more row, in bold */
export function Table({ cols, rows, total, keyOf, className = '' }) {
  const shown = cols.filter(Boolean);
  const line = (row, i, look) => (
    <tr key={look ?? keyOf?.(row, i) ?? i} className={look}>
      {shown.map((c) => {
        const value = c.cell(row, i);
        return (
          <td key={c.title} className={[c.num && 'is-num', c.look, (value == null || value === '–') && 'is-none'].filter(Boolean).join(' ') || undefined}>
            {value ?? '–'}
          </td>
        );
      })}
    </tr>
  );
  return (
    <div className="rp-scroll">
      <table className={`rp-table ${className}`}>
        <thead>
          <tr>
            {shown.map((c) => (
              <th key={c.title} scope="col" className={[c.num && 'is-num', c.wide && 'is-wide'].filter(Boolean).join(' ') || undefined}>
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => line(row, i))}
          {total && line(total, rows.length, 'is-total')}
        </tbody>
      </table>
    </div>
  );
}

/** A lying bar; `share` is 0 … 100 */
export function Bar({ share, tone = 'good', color = TONE[tone] }) {
  return (
    <svg className="rp-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width="100" height="8" fill="#eeecf3" />
      {share > 0 && <rect width={Math.min(100, Math.max(0.6, share))} height="8" fill={color} />}
    </svg>
  );
}

const TOP = 15; // room for the numbers on the highest column
const LINE = 11;
const LETTER = 5.8; // how wide a letter of 7.5pt is

/**
 * Standing columns with their numbers on top.
 *   cols    [{ key, label, values: [n | null, …], note, future }]
 *   series  [{ name, color, show }]; with more than one there is a legend
 * What doesn't fit in one row goes on in the next one, on the same scale; a small chart (`short`) stays one row and
 * writes 158K when 158.631 doesn't fit: the table beside it has the whole number.
 */
export function Columns({ title, cols, series, width = FULL, plot = 74, short = false }) {
  const values = cols.flatMap((c) => c.values).filter((v) => v != null);
  if (!values.length) return null;
  const high = Math.max(0, ...values) || 1;
  const low = Math.min(0, ...values);
  const texts = series.map((s) => (v) => (s.show ?? showNum)(v));
  const longest = Math.max(...cols.flatMap((c) => c.values.map((v, k) => (v == null ? 1 : texts[k](v).length))));
  const each = longest * LETTER * series.length + 6; // the width a column needs for its numbers
  const rows = evenRows(cols, short ? cols.length : Math.min(13, Math.max(1, Math.floor(width / each))));
  const band = width / rows[0].length;
  const slot = Math.min(34, (band * 0.72) / series.length);
  const y = (v) => TOP + (plot * (high - v)) / (high - low);
  const room = Math.floor(band / LETTER);
  const write = (v, k) => (each > band + 3 && Math.abs(v) >= 1e4 ? `${texts[k](v).startsWith('+') ? '+' : ''}${shortNum(v)}` : texts[k](v));
  const lines = cols.some((c) => labelLines(c.label, room).length > 1) ? 2 : 1;
  const notes = cols.some((c) => c.note);
  const floor = TOP + plot + (low < 0 ? LINE : 0);
  const height = floor + 5 + LINE * (lines + (notes ? 1 : 0)) + 2;
  return (
    <figure className="rp-chart">
      {title && <h3>{title}</h3>}
      {series.length > 1 && (
        <ul className="rp-legend">
          {series.map((s) => (
            <li key={s.name}>
              <svg viewBox="0 0 8 8" aria-hidden="true" focusable="false">
                <rect width="8" height="8" fill={s.color} />
              </svg>
              {s.name}
            </li>
          ))}
        </ul>
      )}
      {rows.map((row) => (
        <svg
          key={row[0].key}
          className={`rp-columns${width === FULL ? ' is-full' : ''}`}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          role="img"
          aria-label={`${title}: ${row.map((c) => `${c.label} ${c.values.map((v, k) => texts[k](v)).join(' and ')}`).join(', ')}`}
        >
          <line x1="0" x2={width} y1={y(0)} y2={y(0)} stroke="#e4e2ec" strokeWidth="1" />
          {row.map((c, i) => {
            const middle = band * (i + 0.5);
            return (
              <g key={c.key}>
                {c.values.map((v, k) => {
                  const x = middle + (k - (series.length - 1) / 2) * (slot + 2);
                  if (v == null) {
                    return c.future ? null : (
                      <text key={k} x={x} y={y(0) - 4} className="is-dim">
                        –
                      </text>
                    );
                  }
                  const top = Math.min(y(v), y(0));
                  const tall = Math.max(v ? 1.5 : 0, Math.abs(y(v) - y(0)));
                  return (
                    <g key={k}>
                      <rect x={x - slot / 2} y={v < 0 ? y(0) : y(0) - tall} width={slot} height={tall} fill={series[k].color} />
                      <text x={x} y={v < 0 ? y(v) + LINE - 1 : top - 4} className={series[k].quiet ? 'is-dim' : undefined}>
                        {write(v, k)}
                      </text>
                    </g>
                  );
                })}
                {labelLines(c.label, room).map((text, n) => (
                  <text key={text} x={middle} y={floor + 5 + LINE * (n + 1) - 2} className="is-dim">
                    {text}
                  </text>
                ))}
                {c.note && (
                  <text x={middle} y={floor + 5 + LINE * (lines + 1) - 2} className="is-dim">
                    {c.note}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      ))}
    </figure>
  );
}
export const AIM = PALE; // the columns of a target, beside the green ones
