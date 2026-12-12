"""Small helpers shared by the build-guide scripts."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def step(id, title, task, see=None, *, commands=None, unix=None, expect=None, reveal=False,
         rungs=None, why=None, minutes=5, pytest=None, red=False, lst=None):
    s = {"id": id, "title": title, "task": task, "minutes": minutes}
    if see:
        s["see"] = see
    if commands:
        s["commands"] = commands
    if unix:
        s["unix"] = unix
    if expect:
        label, value, tol = expect
        s["expect"] = {"label": label, "value": value, "tol": tol}
    if reveal:
        s["reveal"] = True
    if rungs:
        s["rungs"] = rungs
    if why:
        s["why"] = why
    if pytest:
        s["pytest"] = pytest
    if red:
        s["red"] = True
    if lst:
        s["list"] = lst
    return s


def paper(id, title, task, answer, value, tol, label, rungs=None, minutes=4):
    """A paper step: he writes his number first; the answer stays hidden."""
    return step(id, title, task, answer, expect=(label, value, tol), reveal=True,
                rungs=rungs, minutes=minutes)


def experiment(dial, setup, predict, label, value, tol, meaning, commands=None, tries=None):
    x = {"dial": dial, "setup": setup, "predict": predict,
         "answer": {"label": label, "value": value, "tol": tol}, "meaning": meaning}
    if commands:
        x["commands"] = commands
    if tries:
        x["tries"] = tries
    return x


def primer(idea, example, prompt, options, correct, why):
    return {"idea": idea, "example": example,
            "question": {"prompt": prompt, "options": options, "correct": correct, "why": why}}


def write(project_id, stages, setup=None):
    out = ROOT / "src" / "content" / "build" / f"{project_id}.json"
    data = {"projectId": project_id, "setup": setup or [], "stages": stages}
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}: {len(stages)} stages, "
          f"{sum(len(s['steps']) for s in stages.values())} steps")
