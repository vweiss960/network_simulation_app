/** Flashcards in a lesson's readings (```flashcards, served as JSON): term → definition, click to flip. */
import { useState } from 'react';
import { ChevronLeft, ChevronRight, List, Shuffle } from 'lucide-react';

export default function Flashcards({ cards, dark = false }: { cards: [string, string][]; dark?: boolean }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [all, setAll] = useState(false);
  const C = dark
    ? { card: '#2b3240', back: '#1e3a5f', border: '#374151', text: '#e5e7eb', sub: '#9ca3af' }
    : { card: '#ffffff', back: '#eff6ff', border: '#e2e8f0', text: '#0f172a', sub: '#64748b' };
  const [term, def] = cards[order[i]] ?? ['', ''];
  const go = (d: number) => { setI((i + d + cards.length) % cards.length); setFlipped(false); };

  if (all) {
    return (
      <div className="my-3">
        <button onClick={() => setAll(false)} className="text-[12px] underline mb-2" style={{ color: C.sub }}>Back to the cards</button>
        <dl className="grid grid-cols-1 gap-1.5">
          {cards.map(([t, d]) => (
            <div key={t} className="rounded-md px-3 py-2" style={{ border: `1px solid ${C.border}`, background: C.card }}>
              <dt className="text-[13px] font-semibold" style={{ color: C.text }}>{t}</dt>
              <dd className="text-[12.5px]" style={{ color: C.sub }}>{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div className="my-3">
      <button onClick={() => setFlipped(f => !f)} title="Click to flip"
        className="w-full min-h-[120px] rounded-xl px-5 py-4 text-center flex flex-col items-center justify-center transition-colors"
        style={{ border: `1px solid ${C.border}`, background: flipped ? C.back : C.card }}>
        {!flipped
          ? <><div className="text-[18px] font-semibold" style={{ color: C.text }}>{term}</div>
              <div className="text-[11.5px] mt-1" style={{ color: C.sub }}>click to see the definition</div></>
          : <><div className="text-[12px] font-semibold mb-1" style={{ color: C.sub }}>{term}</div>
              <div className="text-[14px] leading-snug" style={{ color: C.text }}>{def}</div></>}
      </button>
      <div className="flex items-center justify-between mt-1.5 text-[12px]" style={{ color: C.sub }}>
        <span className="tabular-nums">{i + 1} / {cards.length}</span>
        <span className="flex items-center gap-1">
          <button onClick={() => { setOrder(o => [...o].sort(() => Math.random() - 0.5)); setI(0); setFlipped(false); }}
            title="Shuffle" className="p-1 rounded hover:opacity-70"><Shuffle size={14} /></button>
          <button onClick={() => setAll(true)} title="Show all" className="p-1 rounded hover:opacity-70"><List size={14} /></button>
          <button onClick={() => go(-1)} className="p-1 rounded hover:opacity-70"><ChevronLeft size={16} /></button>
          <button onClick={() => go(1)} className="p-1 rounded hover:opacity-70"><ChevronRight size={16} /></button>
        </span>
      </div>
    </div>
  );
}
