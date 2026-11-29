/**
 * A concept lesson (no lab): the readings with their step-through diagrams
 * and flashcards, the knowledge checks (choice / order / match / design
 * scenario, graded by the server — scenarios by the AI against a rubric),
 * and the AI tutor. Progress counts in modules like a lab lesson's.
 */
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowDown, ArrowLeft, ArrowUp, BookOpen, Check, ChevronDown, ChevronRight, Eye, GraduationCap, Lightbulb, Loader2,
  MessageSquare, RotateCcw, Send, Sparkles, Square, Trophy, X,
} from 'lucide-react';
import { api, streamLessonTutor } from '../../utils/api';
import { useLabStore } from '../../stores/useLabStore';
import type { AIPolicy, CheckResult, LessonDetail, PublicCheck, PublicTask, TaskResult } from '../../types';
import Markdown from '../agent/Markdown';
import { AI_HELP, AI_LABEL, LevelBadge } from '../lesson/meta';

type Answer = number | number[] | string | string[] | Record<string, string> | null;

export default function ConceptPlayer() {
  const lessonId = useLabStore(s => s.lessonId);
  const openLesson = useLabStore(s => s.openLesson);
  const [l, setL] = useState<LessonDetail | null>(null);
  const [section, setSection] = useState(0);
  const [chat, setChat] = useState(false);
  const [ask, setAsk] = useState<string | null>(null);      // a question to send to the tutor

  const load = () => { if (lessonId) api.getLesson(lessonId).then(setL).catch(e => toast.error(e.message)); };
  useEffect(load, [lessonId]);
  if (!l || !l.attempt) {
    return <div className="h-full flex items-center justify-center text-slate-500"><Loader2 className="animate-spin" /></div>;
  }
  const a = l.attempt;
  const tasks = l.tasks as PublicTask[];
  const ai: AIPolicy = a.ai_policy ?? l.ai_policy;
  const pct = a.total ? Math.round((100 * a.passed) / a.total) : 0;
  const setAttempt = (att: typeof a) => setL({ ...l, attempt: att });
  const setAi = async (p: AIPolicy) => {
    if (l.ai_locked || p === ai) return;
    try { setAttempt(await api.setLessonAiPolicy(a.id, p)); } catch (e) { toast.error((e as Error).message); }
  };
  const restart = async () => {
    if (!confirm('Start this lesson over? Your answers are cleared.')) return;
    try { setAttempt(await api.resetLessonAttempt(a.id)); } catch (e) { toast.error((e as Error).message); }
  };
  const tutor = (q: string) => { setChat(true); setAsk(q); };
  const sec = l.sections[section];

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Header */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-6 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => openLesson(l.id)} className="flex items-center gap-1 text-[13px] text-blue-700 hover:underline">
            <ArrowLeft size={14} /> Lesson</button>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-700 bg-violet-50 px-2 py-0.5 rounded">Concept lesson</span>
          <LevelBadge level={l.level} />
          <div className="flex-1" />
          <div className="flex items-center gap-2" title={l.ai_locked ? 'Set by the author for this lesson' : AI_HELP[ai]}>
            <span className="flex items-center gap-1 text-[12px] text-slate-500"><Sparkles size={13} /> AI tutor</span>
            <div className="flex p-0.5 rounded-md bg-slate-100">
              {(['teach', 'hints', 'off'] as const).map(p => (
                <button key={p} onClick={() => setAi(p)} disabled={l.ai_locked}
                  className={`px-2.5 py-0.5 text-[12px] rounded ${ai === p ? 'bg-white shadow-sm font-semibold text-slate-900' : 'text-slate-500 hover:text-slate-800'} disabled:cursor-not-allowed`}>
                  {AI_LABEL[p]}</button>
              ))}
            </div>
          </div>
          {ai !== 'off' && (
            <button onClick={() => setChat(c => !c)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[13px] font-medium">
              <MessageSquare size={14} /> {chat ? 'Hide tutor' : 'Ask the tutor'}</button>
          )}
          <button onClick={restart} title="Start over" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"><RotateCcw size={15} /></button>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-[17px] font-semibold text-slate-900 flex-1 min-w-0 truncate">{l.title}</h1>
          <div className="w-48 h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} /></div>
          <span className="text-[12px] text-slate-600 tabular-nums">{a.passed}/{a.total}</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex">
        {/* Readings */}
        <div className="flex-1 min-w-0 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-6 py-5 grid grid-cols-1 xl:grid-cols-[220px_minmax(0,1fr)_400px] gap-5">
            <nav className="xl:sticky xl:top-0 self-start">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <BookOpen size={12} /> Readings</div>
              {l.sections.map((s, i) => (
                <button key={i} onClick={() => setSection(i)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-[13px] ${i === section ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700 hover:bg-white'}`}>
                  {s.title}</button>
              ))}
            </nav>
            <article className="rounded-xl bg-white border border-slate-200 shadow-sm p-6 self-start min-w-0">
              {sec && <>
                <div className="flex items-start gap-2 mb-2">
                  <h2 className="text-[18px] font-semibold text-slate-900 flex-1">{sec.title}</h2>
                  {ai !== 'off' && (
                    <button onClick={() => tutor(`Teach me "${sec.title}" — the key ideas first, then how it fits in a service provider network.`)}
                      className="flex items-center gap-1 text-[12px] text-violet-700 hover:underline shrink-0"><GraduationCap size={14} /> Explain this</button>
                  )}
                </div>
                <Markdown text={sec.body} />
                <div className="flex justify-between mt-6 text-[13px]">
                  {section > 0 ? <button onClick={() => setSection(section - 1)} className="text-blue-700 hover:underline">← {l.sections[section - 1].title}</button> : <span />}
                  {section < l.sections.length - 1 && <button onClick={() => setSection(section + 1)} className="text-blue-700 hover:underline">{l.sections[section + 1].title} →</button>}
                </div>
              </>}
            </article>
            {/* Knowledge checks */}
            <aside className="self-start space-y-3 min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Check size={12} /> Check your understanding</div>
              {a.completed_at && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800 flex items-center gap-2">
                  <Trophy size={16} /> Lesson complete. Well done.</div>
              )}
              {tasks.map((t, i) => (
                <TaskCard key={t.id} n={i + 1} t={t} result={a.results[t.id]} hints={a.hints[t.id] ?? []}
                  hintsMode={l.hints_mode} attemptId={a.id} ai={ai} onAttempt={setAttempt}
                  onTutor={() => tutor(`I'm working on "${t.title}". ${ai === 'teach' ? 'Teach me what I need to answer it.' : 'Give me a nudge, not the answer.'}`)} />
              ))}
            </aside>
          </div>
        </div>
        {chat && ai !== 'off' && (
          <TutorChat attemptId={a.id} mode={ai} ask={ask} onAsked={() => setAsk(null)} onClose={() => setChat(false)} />
        )}
      </div>
    </div>
  );
}

// --- a task: its checks, answered together ------------------------------------------------

function TaskCard({ n, t, result, hints, hintsMode, attemptId, ai, onAttempt, onTutor }: {
  n: number; t: PublicTask; result?: TaskResult; hints: string[]; hintsMode: string; attemptId: number; ai: AIPolicy;
  onAttempt: (a: NonNullable<LessonDetail['attempt']>) => void; onTutor: () => void;
}) {
  const [open, setOpen] = useState(!result?.passed && n === 1);
  const [answers, setAnswers] = useState<Answer[]>(() => t.checks.map(initial));
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<CheckResult[] | null>(null);
  const [solution, setSolution] = useState<Record<string, string> | null>(null);
  const passed = !!result?.passed;
  const shown = last ?? result?.checks ?? null;

  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.answerLessonTask(attemptId, t.id, answers);
      setLast(r.result.checks);
      onAttempt(r.attempt);
      if (r.result.passed) toast.success(`${t.title}: correct`);
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <div className={`rounded-xl border bg-white shadow-sm ${passed ? 'border-emerald-200' : 'border-slate-200'}`}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 px-4 py-3 text-left">
        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-semibold shrink-0 ${passed ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600'}`}>
          {passed ? <Check size={13} /> : n}</span>
        <span className="flex-1 text-[13.5px] font-medium text-slate-800">{t.title}</span>
        {open ? <ChevronDown size={15} className="text-slate-400" /> : <ChevronRight size={15} className="text-slate-400" />}
      </button>
      {open && (
        <div className="px-4 pb-4">
          {t.body && <div className="mb-2"><Markdown text={t.body} /></div>}
          {t.checks.map((c, i) => (
            <div key={i} className="mt-3 pt-3 border-t border-slate-100">
              <CheckWidget c={c} value={answers[i]} onChange={v => setAnswers(as => as.map((x, j) => (j === i ? v : x)))} />
              {shown?.[i] && <Feedback r={shown[i]} />}
            </div>
          ))}
          {hints.length > 0 && (
            <div className="mt-3 space-y-1">{hints.map((h, i) => (
              <div key={i} className="text-[12.5px] text-amber-800 bg-amber-50 rounded px-2.5 py-1.5 flex gap-1.5"><Lightbulb size={13} className="shrink-0 mt-0.5" /><Markdown text={h} /></div>
            ))}</div>
          )}
          {solution && (
            <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
              {Object.entries(solution).map(([k, v]) => (
                <div key={k}><div className="text-[12px] font-semibold text-slate-700">{k}</div><Markdown text={v} /></div>))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button onClick={submit} disabled={busy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[12.5px] font-medium disabled:opacity-50">
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              {t.checks.some(c => c.type === 'scenario') ? (busy ? 'Grading…' : 'Submit for grading') : 'Check answers'}</button>
            {hintsMode === 'on_request' && hints.length < t.hint_count && (
              <button onClick={async () => { try { onAttempt(await api.revealHint(attemptId, t.id)); } catch (e) { toast.error((e as Error).message); } }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[12.5px] text-slate-700">
                <Lightbulb size={13} /> Hint ({t.hint_count - hints.length})</button>
            )}
            {ai !== 'off' && (
              <button onClick={onTutor} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-[12.5px] text-violet-700">
                <GraduationCap size={13} /> {ai === 'teach' ? 'Teach me' : 'Nudge'}</button>
            )}
            {hintsMode !== 'none' && !solution && (
              <button onClick={async () => {
                if (!confirm('Show the answers?')) return;
                try { setSolution((await api.lessonSolution(attemptId, t.id)).solution); } catch (e) { toast.error((e as Error).message); }
              }} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12.5px] text-slate-500 hover:bg-slate-100">
                <Eye size={13} /> Solution</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function initial(c: PublicCheck): Answer {
  if (c.type === 'choice') return c.multi ? [] : null;
  if (c.type === 'order') return [...(c.items ?? [])];
  if (c.type === 'match') return {};
  return '';
}

function Feedback({ r }: { r: CheckResult }) {
  return (
    <div className={`mt-2 rounded-md px-2.5 py-2 text-[12.5px] ${r.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-800'}`}>
      <div className="flex items-start gap-1.5 font-medium">{r.ok ? <Check size={14} className="shrink-0 mt-0.5" /> : <X size={14} className="shrink-0 mt-0.5" />}
        <span>{r.ok ? 'Correct.' : ''} {r.detail}</span></div>
      {r.feedback && <div className="mt-1 text-slate-700"><Markdown text={r.feedback} /></div>}
    </div>
  );
}

// --- the answer widgets ---------------------------------------------------------------------

function CheckWidget({ c, value, onChange }: { c: PublicCheck; value: Answer; onChange: (v: Answer) => void }) {
  if (c.type === 'choice') {
    const sel = c.multi ? (value as number[]) : [value as number];
    return (
      <div>
        <div className="text-[13.5px] font-medium text-slate-800 mb-1.5">{c.question}{c.multi && <span className="text-slate-400 font-normal"> (choose all that apply)</span>}</div>
        {(c.options ?? []).map((o, i) => (
          <label key={i} className={`flex items-start gap-2 px-2.5 py-1.5 rounded-md cursor-pointer text-[13px] ${sel.includes(i) ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-700'}`}>
            <input type={c.multi ? 'checkbox' : 'radio'} className="mt-0.5" checked={sel.includes(i)}
              onChange={() => onChange(c.multi ? (sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]) : i)} />
            {o}
          </label>
        ))}
      </div>
    );
  }
  if (c.type === 'order') {
    const items = value as string[];
    const move = (i: number, d: number) => {
      const j = i + d;
      if (j < 0 || j >= items.length) return;
      const next = [...items];
      [next[i], next[j]] = [next[j], next[i]];
      onChange(next);
    };
    return (
      <div>
        <div className="text-[13.5px] font-medium text-slate-800 mb-1.5">{c.prompt}</div>
        {items.map((it, i) => (
          <div key={it} className="flex items-center gap-2 px-2 py-1 mb-1 rounded-md border border-slate-200 bg-slate-50 text-[13px]">
            <span className="w-5 text-slate-400 tabular-nums">{i + 1}.</span><span className="flex-1">{it}</span>
            <button onClick={() => move(i, -1)} disabled={i === 0} className="p-0.5 rounded hover:bg-slate-200 disabled:opacity-25"><ArrowUp size={13} /></button>
            <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="p-0.5 rounded hover:bg-slate-200 disabled:opacity-25"><ArrowDown size={13} /></button>
          </div>
        ))}
      </div>
    );
  }
  if (c.type === 'match') {
    const m = value as Record<string, string>;
    return (
      <div>
        <div className="text-[13.5px] font-medium text-slate-800 mb-1.5">{c.prompt}</div>
        {(c.lefts ?? []).map(left => (
          <div key={left} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2 items-center mb-1.5 text-[13px]">
            <span className="font-medium text-slate-700">{left}</span>
            <select value={m[left] ?? ''} onChange={e => onChange({ ...m, [left]: e.target.value })}
              className="w-full px-2 py-1 rounded-md border border-slate-300 bg-white text-[12.5px]">
              <option value="">Choose…</option>
              {(c.rights ?? []).map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div>
      <div className="text-[13.5px] text-slate-800 mb-1.5"><Markdown text={c.prompt ?? ''} /></div>
      <textarea value={value as string} onChange={e => onChange(e.target.value)} rows={8}
        placeholder="Your design and why: the AI grades it against the points a good answer covers."
        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] focus:outline-none focus:ring-2 focus:ring-blue-200" />
    </div>
  );
}

// --- the AI tutor ---------------------------------------------------------------------------

type Msg = { role: 'user' | 'assistant'; text: string; error?: string };

function TutorChat({ attemptId, mode, ask, onAsked, onClose }: {
  attemptId: number; mode: AIPolicy; ask: string | null; onAsked: () => void; onClose: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo(0, scroller.current.scrollHeight); }, [msgs, status]);

  const send = async (text: string) => {
    if (!text.trim()) return;
    if (busy) { abort.current?.abort(); api.stopTutor(attemptId).catch(() => {}); }
    const ctl = new AbortController();
    abort.current = ctl;
    setBusy(true); setStatus('Thinking');
    setMsgs(m => [...m, { role: 'user', text }, { role: 'assistant', text: '' }]);
    const patch = (fn: (m: Msg) => Msg) => setMsgs(ms => ms.map((m, i) => (i === ms.length - 1 ? fn(m) : m)));
    try {
      await streamLessonTutor(attemptId, { message: text }, e => {
        if (e.type === 'text') { setStatus(''); patch(m => ({ ...m, text: m.text + e.delta })); }
        else if (e.type === 'status') setStatus(e.text);
        else if (e.type === 'error') patch(m => ({ ...m, error: e.message }));
      }, ctl.signal);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') patch(m => ({ ...m, error: (e as Error).message }));
    } finally {
      if (abort.current === ctl) { setBusy(false); setStatus(''); }
    }
  };
  useEffect(() => { if (ask) { send(ask); onAsked(); } }, [ask]);   // eslint-disable-line react-hooks/exhaustive-deps
  const stop = () => { abort.current?.abort(); api.stopTutor(attemptId).catch(() => {}); setBusy(false); setStatus(''); };

  return (
    <div className="w-[420px] shrink-0 border-l border-slate-200 bg-white flex flex-col">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
        <GraduationCap size={17} className="text-violet-600" />
        <div className="flex-1"><div className="text-[14px] font-semibold text-slate-900">AI tutor</div>
          <div className="text-[11.5px] text-slate-500">{mode === 'teach' ? 'Teaches from this lesson; won\'t give check answers' : 'Hints only: nudges, never answers'}</div></div>
        <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 text-slate-500"><X size={15} /></button>
      </div>
      <div ref={scroller} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {msgs.length === 0 && (
          <div className="text-[13px] text-slate-500 space-y-2">
            <p>Ask anything about this lesson, or try:</p>
            {['What problem does PON solve compared with running a fiber to every home?',
              'Compare DOCSIS and GPON for a residential operator.',
              'Why do operators move to routed optical networking?'].map(q => (
              <button key={q} onClick={() => send(q)} className="block w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700">{q}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
            {m.role === 'user'
              ? <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 text-white px-3 py-2 text-[13px] whitespace-pre-wrap">{m.text}</div>
              : <div className="text-slate-800">
                  {m.text && <Markdown text={m.text} />}
                  {m.error && <div className="text-[12.5px] text-red-700 bg-red-50 rounded px-2 py-1 mt-1">{m.error}</div>}
                  {i === msgs.length - 1 && busy && status && <div className="text-[12px] text-slate-400 flex items-center gap-1.5 mt-1"><Loader2 size={12} className="animate-spin" />{status}…</div>}
                </div>}
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-slate-200">
        <div className="flex items-end gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-violet-500">
          <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={1}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft); setDraft(''); } }}
            placeholder={busy ? 'Type to interrupt…' : 'Ask the tutor…'}
            className="flex-1 resize-none bg-transparent text-[13px] outline-none max-h-32" />
          {busy && !draft.trim()
            ? <button onClick={stop} title="Stop" className="p-1.5 rounded-lg bg-slate-800 text-white"><Square size={13} /></button>
            : <button onClick={() => { send(draft); setDraft(''); }} disabled={!draft.trim()} title="Send"
                className="p-1.5 rounded-lg bg-violet-600 text-white disabled:opacity-40"><Send size={13} /></button>}
        </div>
      </div>
    </div>
  );
}
