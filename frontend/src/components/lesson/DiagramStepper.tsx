/**
 * A step-through diagram in a lesson's readings (```diagram in content.md,
 * served as JSON): boxes on a grid joined by labelled links; each step
 * highlights some of them and explains what's happening there.
 */
import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

export interface DiagramSpec {
  title?: string;
  nodes: { id: string; label: string; sub?: string; x: number; y: number }[];
  links?: { from: string; to: string; label?: string }[];
  steps?: { caption: string; highlight?: string[] }[];
}

const UX = 64, UY = 46, W = 118, H = 44, PAD = 16;

export default function DiagramStepper({ spec, dark = false }: { spec: DiagramSpec; dark?: boolean }) {
  const steps = spec.steps ?? [];
  const [i, setI] = useState(-1);                   // -1: the whole picture
  const step = i >= 0 ? steps[i] : null;
  const lit = new Set(step?.highlight ?? []);
  const C = dark
    ? { bg: '#1f2430', node: '#2b3240', nodeLit: '#1e3a5f', stroke: '#5b6472', strokeLit: '#60a5fa', text: '#e5e7eb', sub: '#9ca3af', label: '#9ca3af', dim: 0.3, cap: '#cbd5e1', capBg: '#161b24', border: '#374151' }
    : { bg: '#f8fafc', node: '#ffffff', nodeLit: '#dbeafe', stroke: '#94a3b8', strokeLit: '#2563eb', text: '#0f172a', sub: '#64748b', label: '#64748b', dim: 0.28, cap: '#334155', capBg: '#ffffff', border: '#e2e8f0' };
  const pos = Object.fromEntries(spec.nodes.map(n => [n.id, { cx: PAD + W / 2 + n.x * UX, cy: PAD + H / 2 + n.y * UY }]));
  const maxX = Math.max(...spec.nodes.map(n => n.x)), maxY = Math.max(...spec.nodes.map(n => n.y));
  const width = PAD * 2 + W + maxX * UX, height = PAD * 2 + H + maxY * UY;
  const on = (id: string) => !step || lit.has(id);

  return (
    <div className="my-3 rounded-lg overflow-hidden" style={{ border: `1px solid ${C.border}`, background: C.bg }}>
      {spec.title && <div className="px-3 pt-2 text-[12.5px] font-semibold" style={{ color: C.text }}>{spec.title}</div>}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block" role="img" aria-label={spec.title || 'diagram'}>
        {(spec.links ?? []).map(l => {
          const a = pos[l.from], b = pos[l.to];
          if (!a || !b) return null;
          const id = `${l.from}-${l.to}`, hi = lit.has(id);
          return (
            <g key={id} opacity={on(id) ? 1 : C.dim}>
              <line x1={a.cx} y1={a.cy} x2={b.cx} y2={b.cy} stroke={hi ? C.strokeLit : C.stroke} strokeWidth={hi ? 3 : 1.6} />
              {l.label && (
                <text x={(a.cx + b.cx) / 2} y={(a.cy + b.cy) / 2 - 5} textAnchor="middle" fontSize={10}
                  fill={hi ? C.strokeLit : C.label} fontWeight={hi ? 600 : 400}
                  style={{ paintOrder: 'stroke', stroke: C.bg, strokeWidth: 3 }}>{l.label}</text>
              )}
            </g>
          );
        })}
        {spec.nodes.map(n => {
          const p = pos[n.id], hi = lit.has(n.id);
          return (
            <g key={n.id} opacity={on(n.id) ? 1 : C.dim}>
              <rect x={p.cx - W / 2} y={p.cy - H / 2} width={W} height={H} rx={8}
                fill={hi ? C.nodeLit : C.node} stroke={hi ? C.strokeLit : C.stroke} strokeWidth={hi ? 2.2 : 1.2} />
              <text x={p.cx} y={n.sub ? p.cy - 3 : p.cy + 4} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.text}>{n.label}</text>
              {n.sub && <text x={p.cx} y={p.cy + 12} textAnchor="middle" fontSize={9.5} fill={C.sub}>{n.sub}</text>}
            </g>
          );
        })}
      </svg>
      {steps.length > 0 && (
        <div className="flex items-start gap-2 px-3 py-2" style={{ borderTop: `1px solid ${C.border}`, background: C.capBg }}>
          <div className="flex-1 text-[13px] leading-snug min-h-[2.6em]" style={{ color: C.cap }}>
            {step ? <><span className="font-semibold mr-1">{i + 1}/{steps.length}</span>{step.caption}</>
              : <span style={{ color: C.sub }}>Step through it: {steps.length} steps.</span>}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {i >= 0 && <button onClick={() => setI(-1)} title="Whole picture" className="p-1 rounded hover:opacity-70" style={{ color: C.sub }}><RotateCcw size={14} /></button>}
            <button onClick={() => setI(Math.max(-1, i - 1))} disabled={i < 0} className="p-1 rounded disabled:opacity-30 hover:opacity-70" style={{ color: C.text }}><ChevronLeft size={16} /></button>
            <button onClick={() => setI(Math.min(steps.length - 1, i + 1))} disabled={i >= steps.length - 1}
              className="flex items-center gap-1 pl-2 pr-1 py-0.5 rounded text-[12px] font-medium text-white disabled:opacity-40"
              style={{ background: C.strokeLit }}>{i < 0 ? 'Start' : 'Next'}<ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
