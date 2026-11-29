"""Knowledge checks for concept lessons (no lab): graded from the learner's
answers instead of live devices.

  choice    {question, options: [..], answer: i | [i, j], explain?}   one or several correct options
  order     {prompt, items: [..in the correct order..], explain?}     put items in order
  match     {prompt, pairs: [[left, right], ..], explain?}            match each left to its right
  scenario  {prompt, rubric: [..points..], model_answer, min_score?}  a design question, free text;
                                                                       the AI grades it against the
                                                                       rubric (without AI: accepted,
                                                                       with the model answer to compare)

Every check may carry `describe` (its short title) and `explain` (shown once
it's answered correctly, and in the solution). The learner's view never
contains an answer: options keep their order, order items and match rights
are shuffled (deterministically, so a reload shows the same puzzle).
"""
from __future__ import annotations

import hashlib
import random
from datetime import datetime

CONCEPT_TYPES = ("choice", "order", "match", "scenario")


def is_concept(c: dict) -> bool:
    return (c or {}).get("type") in CONCEPT_TYPES


def describe(c: dict) -> str:
    if c.get("describe"):
        return str(c["describe"])
    text = str(c.get("question") or c.get("prompt") or c.get("type"))
    return text if len(text) <= 120 else text[:117] + "…"


def validate(c: dict) -> list[str]:
    t = c.get("type")
    errs = []
    if t == "choice":
        opts = c.get("options")
        if not str(c.get("question") or "").strip():
            errs.append("choice needs 'question'")
        if not isinstance(opts, list) or len(opts) < 2:
            errs.append("choice needs at least 2 'options'")
            return errs
        ans = c.get("answer")
        ans = ans if isinstance(ans, list) else [ans]
        if not ans or any(not isinstance(a, int) or not 0 <= a < len(opts) for a in ans):
            errs.append(f"choice 'answer' must be an option index 0–{len(opts) - 1} (or a list of them)")
    elif t == "order":
        items = c.get("items")
        if not isinstance(items, list) or len(items) < 3:
            errs.append("order needs at least 3 'items' (in the correct order)")
        elif len({str(i) for i in items}) != len(items):
            errs.append("order items must be different")
    elif t == "match":
        pairs = c.get("pairs")
        if not isinstance(pairs, list) or len(pairs) < 2 or any(not isinstance(p, list) or len(p) != 2 for p in pairs):
            errs.append("match needs at least 2 'pairs' of [left, right]")
        elif len({str(p[0]) for p in pairs}) != len(pairs) or len({str(p[1]) for p in pairs}) != len(pairs):
            errs.append("match lefts and rights must each be different")
    elif t == "scenario":
        if not str(c.get("prompt") or "").strip():
            errs.append("scenario needs 'prompt'")
        if not isinstance(c.get("rubric"), list) or not c.get("rubric"):
            errs.append("scenario needs a 'rubric' list (the points a good answer covers)")
        if not str(c.get("model_answer") or "").strip():
            errs.append("scenario needs 'model_answer'")
        ms = c.get("min_score")
        if ms is not None and (not isinstance(ms, int) or not 0 <= ms <= 100):
            errs.append("scenario 'min_score' must be 0–100")
    return errs


def _shuffled(values: list, key: str) -> list:
    """A stable shuffle (never the original order when it can avoid it)."""
    rnd = random.Random(int(hashlib.sha1(key.encode()).hexdigest()[:8], 16))
    out = list(values)
    for _ in range(5):
        rnd.shuffle(out)
        if out != list(values):
            break
    return out


def public(c: dict) -> dict:
    """What the learner sees: the question, never the answer."""
    t = c.get("type")
    base = {"type": t, "describe": describe(c)}
    if t == "choice":
        ans = c["answer"] if isinstance(c["answer"], list) else [c["answer"]]
        return {**base, "question": c["question"], "options": [str(o) for o in c["options"]],
                "multi": len(ans) > 1}
    if t == "order":
        items = [str(i) for i in c["items"]]
        return {**base, "prompt": c["prompt"], "items": _shuffled(items, "order:" + "|".join(items))}
    if t == "match":
        lefts = [str(p[0]) for p in c["pairs"]]
        rights = [str(p[1]) for p in c["pairs"]]
        return {**base, "prompt": c["prompt"], "lefts": lefts, "rights": _shuffled(rights, "match:" + "|".join(rights))}
    if t == "scenario":
        return {**base, "prompt": c["prompt"]}
    return base


def solution(c: dict) -> str:
    """The answer, as text (for the Solution button)."""
    t = c.get("type")
    if t == "choice":
        ans = c["answer"] if isinstance(c["answer"], list) else [c["answer"]]
        text = "; ".join(str(c["options"][i]) for i in ans)
    elif t == "order":
        text = " → ".join(str(i) for i in c["items"])
    elif t == "match":
        text = "\n".join(f"{p[0]} → {p[1]}" for p in c["pairs"])
    elif t == "scenario":
        text = str(c["model_answer"])
    else:
        text = ""
    return text + (f"\n\n{c['explain']}" if c.get("explain") else "")


def _grade_scenario(c: dict, answer: str, lesson_title: str) -> dict:
    from app.services import chaos_ai
    if len(answer.strip()) < 40:
        return {"ok": False, "detail": "Write a few sentences: what you'd choose and why."}
    if not chaos_ai.available():
        # No AI: accept it and let the learner compare with the model answer.
        return {"ok": True, "detail": "Accepted (AI grading is off): compare your answer with the model answer.",
                "feedback": str(c["model_answer"]), "score": None}
    schema = {"type": "object", "additionalProperties": False,
              "properties": {"score": {"type": "integer"},
                             "met": {"type": "array", "items": {"type": "string"}},
                             "missed": {"type": "array", "items": {"type": "string"}},
                             "feedback": {"type": "string"}},
              "required": ["score", "met", "missed", "feedback"]}
    rubric = "\n".join(f"- {r}" for r in c["rubric"])
    r = chaos_ai._ask(
        "You grade a learner's answer to a network design question in a CCNP Service Provider lesson "
        f"({lesson_title}). Grade against the rubric: score 0-100 = the share of rubric points the answer "
        "covers correctly (a point stated wrongly counts as missed). `met` / `missed` list the rubric points "
        "(short). `feedback`: 2-4 sentences to the learner (second person): what was good, what's missing or "
        "wrong and why it matters. Don't reveal the full model answer.",
        f"Question:\n{c['prompt']}\n\nRubric:\n{rubric}\n\nModel answer (for you only):\n{c['model_answer']}\n\n"
        f"Learner's answer:\n{answer[:6000]}",
        max_tokens=1500, schema=schema, effort="medium")
    if not r:
        return {"ok": True, "detail": "Accepted (the grader didn't answer): compare with the model answer.",
                "feedback": str(c["model_answer"]), "score": None}
    score = max(0, min(100, int(r.get("score") or 0)))
    need = int(c.get("min_score") or 70)
    met = "; ".join(r.get("met") or [])
    missed = "; ".join(r.get("missed") or [])
    detail = f"Score {score}/100 (need {need})." + (f" Missing: {missed}." if missed and score < need else "")
    return {"ok": score >= need, "detail": detail, "feedback": r.get("feedback") or "",
            "score": score, "met": met, "missed": missed}


def grade(c: dict, answer, lesson_title: str = "") -> dict:
    """{ok, describe, detail, feedback?} for one answered check."""
    t = c.get("type")
    res = {"ok": False, "describe": describe(c), "detail": "", "output": ""}
    try:
        if t == "choice":
            want = sorted(c["answer"] if isinstance(c["answer"], list) else [c["answer"]])
            got = sorted(int(a) for a in (answer if isinstance(answer, list) else [answer]) if a is not None)
            res["ok"] = got == want
            if not res["ok"]:
                res["detail"] = ("Not quite. " + (f"Choose {len(want)} options." if len(want) > 1 else "Try again.")) \
                    if got else "Choose an answer."
        elif t == "order":
            got = [str(x) for x in (answer or [])]
            want = [str(x) for x in c["items"]]
            res["ok"] = got == want
            if not res["ok"]:
                right = sum(1 for a, b in zip(got, want) if a == b)
                res["detail"] = f"{right} of {len(want)} in the right place."
        elif t == "match":
            got = dict(answer or {})
            right = sum(1 for p in c["pairs"] if str(got.get(str(p[0]), "")) == str(p[1]))
            res["ok"] = right == len(c["pairs"])
            if not res["ok"]:
                res["detail"] = f"{right} of {len(c['pairs'])} matched correctly."
        elif t == "scenario":
            res.update(_grade_scenario(c, str(answer or ""), lesson_title))
        else:
            res["detail"] = f"unknown check type {t!r}"
    except (TypeError, ValueError, KeyError) as e:
        res["detail"] = f"Couldn't read that answer ({e})."
    if res["ok"] and c.get("explain") and t != "scenario":
        res["feedback"] = str(c["explain"])
    return res


def task_result(checks: list[dict], answers: list, lesson_title: str = "") -> dict:
    """Grade every check of a task (answers in check order)."""
    out = [grade(c, answers[i] if i < len(answers) else None, lesson_title) for i, c in enumerate(checks)]
    return {"passed": all(r["ok"] for r in out) and bool(out), "checked_at": datetime.utcnow().isoformat(),
            "checks": out}
