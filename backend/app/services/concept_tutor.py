"""The AI tutor of a concept lesson: a chat about the lesson's material, with
no lab and no device tools (Claude can still search Cisco documentation).
Its prompt holds the lesson's readings and the knowledge-check questions —
never their answers — and follows the learner's AI setting (teach | hints;
off has no tutor). Conversations live in memory per attempt.
"""
from __future__ import annotations

import threading
import time
from dataclasses import dataclass, field

from app.services import llm

_TEACH = """You are the tutor of a CCNP Service Provider concept lesson. There's no lab: teach the ideas.
- Start from the learner's question; check what they already know before a long explanation.
- Explain the WHY first (what problem the technology solves, what it replaced), then how it works, then
  where it sits in a service provider network. Use the lesson's readings and terms; add real-world context.
- Compare technologies when that helps (tables are good), and connect them to the exam objective.
- One idea at a time, short paragraphs; offer the next step or a quick check question.
- The lesson has knowledge checks: don't give their answers. Teach the concept so the learner can answer, and
  if they ask for an answer directly, point them at the reasoning (or the Solution button)."""

_HINTS = """You are a hint-giver for a CCNP Service Provider concept lesson. Nudge, don't solve: point at
the concept or the part of the readings to revisit, ask a guiding question, give a short example. Never
answer a knowledge-check question for the learner, and keep replies short."""

MAX_STEPS = 6


@dataclass
class TutorSession:
    convo: llm.AgentConversation
    model: str
    lock: threading.Lock = field(default_factory=threading.Lock)
    cancel: threading.Event = field(default_factory=threading.Event)
    used: float = field(default_factory=time.time)


_SESSIONS: dict[int, TutorSession] = {}
_SESSIONS_LOCK = threading.Lock()


def session(attempt_id: int, model: str) -> TutorSession:
    from app.services.lab_agent import SERVER_TOOLS
    with _SESSIONS_LOCK:
        for k in [k for k, s in _SESSIONS.items() if time.time() - s.used > 6 * 3600 and not s.lock.locked()]:
            _SESSIONS.pop(k, None)
        s = _SESSIONS.get(attempt_id)
        if s and s.model == model:
            s.used = time.time()
            return s
        anthropic = llm.provider_of(model) == "anthropic"
        s = TutorSession(convo=llm.AgentConversation(model, [], SERVER_TOOLS if anthropic else None), model=model)
        _SESSIONS[attempt_id] = s
        return s


def drop(attempt_id: int) -> None:
    with _SESSIONS_LOCK:
        s = _SESSIONS.pop(attempt_id, None)
    if s:
        s.cancel.set()


def system_prompt(lesson, attempt, policy: str) -> str:
    from app.services import concept_checks
    res = attempt.results
    lines = [_TEACH if policy == "teach" else _HINTS, "", f"# Lesson: {lesson.title}",
             f"Level: {lesson.level}. {lesson.summary or ''}".strip(), "", "## Knowledge checks (questions only)"]
    for i, t in enumerate(lesson.tasks, 1):
        state = "passed" if res.get(t["id"], {}).get("passed") else "not passed yet"
        lines.append(f"{i}. {t['title']} [{state}]")
        for c in t["checks"]:
            lines.append(f"   - {concept_checks.describe(c)}")
    lines += ["", "## The lesson's readings", (lesson.content_md or "").strip()[:30000]]
    return "\n".join(lines)


def run(s: TutorSession, system: str, text: str, emit) -> None:
    """One learner message: stream the tutor's reply (text / status / error events)."""
    s.cancel.clear()
    s.convo.add_user(text)
    for _ in range(MAX_STEPS):
        if s.cancel.is_set():
            emit({"type": "text", "delta": "\n\n_Stopped._"})
            return
        turn = s.convo.step(system, lambda d: emit({"type": "text", "delta": d}),
                            lambda t: emit({"type": "status", "text": t}), cancel=s.cancel)
        if turn.stop == "cancelled":
            emit({"type": "text", "delta": "\n\n_Stopped._"})
            return
        if turn.stop == "pause":
            continue
        if turn.note:
            emit({"type": "text", "delta": f"\n\n_{turn.note}_"})
        if turn.tool_calls:                     # no client tools: answer any so the history stays valid
            s.convo.add_tool_results([(c.id, "Not available here.", True) for c in turn.tool_calls])
            continue
        return
