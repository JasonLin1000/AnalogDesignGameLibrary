// Glossary terms inside running text, the floating explanation, and the searchable list.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import { GLOSSARY, termIndex, type Term } from '../game/glossary';
import { useT, type Lang } from '../i18n';
import { Icon } from './Icon';

const useTip = create<{ term: Term | null; rect: DOMRect | null; el: Element | null; show: (t: Term, el: Element) => void; hide: () => void }>((set) => ({
  term: null, rect: null, el: null,
  show: (term, el) => set({ term, el, rect: el.getBoundingClientRect() }),
  hide: () => set({ term: null, rect: null, el: null }),
}));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patterns = new Map<Lang, { re: RegExp; lookup: Map<string, Term> }>();
function pattern(lang: Lang) {
  let p = patterns.get(lang);
  if (!p) {
    const idx = termIndex(lang);
    const lookup = new Map(idx.map((x) => [x.word.toLowerCase(), x.term]));
    // English words need word boundaries; Chinese has none
    const alt = idx.map((x) => (/^[\w -]+$/.test(x.word) ? `\\b${esc(x.word)}\\b` : esc(x.word))).join('|');
    p = { re: new RegExp(`(${alt})`, lang === 'en' ? 'gi' : 'g'), lookup };
    patterns.set(lang, p);
  }
  return p;
}

/** Text with each glossary term (first occurrence) underlined; hover or focus shows the explanation. */
export function Glossed({ text }: { text: string }) {
  const { lang } = useT();
  const parts = useMemo(() => {
    const { re, lookup } = pattern(lang);
    const out: ReactNode[] = [];
    const seen = new Set<string>();
    let last = 0;
    for (const m of text.matchAll(re)) {
      const term = lookup.get(m[0].toLowerCase());
      if (!term || seen.has(term.id)) continue;
      seen.add(term.id);
      out.push(text.slice(last, m.index));
      out.push(<TermWord key={m.index} term={term} word={m[0]} />);
      last = m.index! + m[0].length;
    }
    out.push(text.slice(last));
    return out;
  }, [text, lang]);
  return <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>;
}

function TermWord({ term, word }: { term: Term; word: string }) {
  const tip = useTip();
  const ref = useRef<HTMLSpanElement>(null);
  // a term that disappears (window closed, page changed) takes its explanation with it
  useEffect(() => {
    const el = ref.current; // React clears the ref before cleanup runs
    return () => { if (useTip.getState().el === el) useTip.getState().hide(); };
  }, []);
  const open = (e: React.SyntheticEvent<HTMLElement>) => tip.show(term, e.currentTarget);
  return (
    <span ref={ref} className="term" tabIndex={0} onMouseEnter={open} onFocus={open} onMouseLeave={tip.hide} onBlur={tip.hide}
      aria-describedby={tip.term === term ? 'term-tip' : undefined}>{word}</span>
  );
}

/** The one floating explanation box (rendered once, in App). */
export function GlossaryTip() {
  const { L, lang } = useT();
  const { term, rect, hide } = useTip();
  useEffect(() => {
    if (!term) return;
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [term, hide]);
  if (!term || !rect) return null;
  const w = 280;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.left + rect.width / 2 - w / 2));
  const below = rect.bottom + 140 < window.innerHeight;
  const style = below ? { left, top: rect.bottom + 6, width: w } : { left, bottom: window.innerHeight - rect.top + 6, width: w };
  return (
    <div id="term-tip" role="tooltip" className="term-tip" style={style}>
      <strong>{(lang === 'en' ? term.en : term.zh)[0]}</strong>
      <span>{L(term.def)}</span>
    </div>
  );
}

/** Searchable list of every term, on the boot-camp page. */
export function GlossaryList({ onLesson }: { onLesson: (id: string) => void }) {
  const { t, L, lang } = useT();
  const [q, setQ] = useState('');
  const list = GLOSSARY.filter((g) => {
    const s = q.trim().toLowerCase();
    return !s || [...g.zh, ...g.en, L(g.def)].some((x) => x.toLowerCase().includes(s));
  });
  return (
    <section className="chapter glossary">
      <header><h2>{t('basics.glossary')}</h2></header>
      <label className="gl-search"><Icon name="probe" size={15} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('basics.search')} aria-label={t('basics.search')} />
      </label>
      <dl className="gl-list">
        {list.map((g) => (
          <div key={g.id}>
            <dt>{(lang === 'en' ? g.en : g.zh).join(' / ')} <span className="muted">{(lang === 'en' ? g.zh : g.en)[0]}</span></dt>
            <dd>{L(g.def)}{g.lesson && <> <button className="link" onClick={() => onLesson(g.lesson!)}>{t('basics.toLesson')}</button></>}</dd>
          </div>
        ))}
        {!list.length && <p className="note">{t('basics.noMatch')}</p>}
      </dl>
    </section>
  );
}
