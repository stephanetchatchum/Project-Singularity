"""Builds one Word document (and a PDF copy) per project.

Each document has:
  Part 1  the original specification, word for word (formatting only: caps
          lines become headings, LaTeX lines become equations)
  Part 2  how to build it, step by step (from the academy's build guides)
  Part 3  open spec issues
  Appendix  paper and experiment answers, kept out of sight on purpose

Input: /tmp/docs/data.json, dumped from the app by /tmp/docs/dump.ts.
Run:   python scripts/export/make_project_docs.py OUTDIR
"""

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPECS = ROOT / "docs" / "specs"
DATA = json.loads(Path("/tmp/docs/data.json").read_text(encoding="utf-8"))
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/docs/out")
OUT.mkdir(parents=True, exist_ok=True)

SOURCE_MD = {
    "p1-slingshot": "text/P1_3D_Slingshot_Game.md",
    "p2-black-hole": "P2_BlackHole_RayTracer.md",
    "p3-rocket-orbit": "P3_Rocket_Launch_To_Orbit.md",
    "p4-ai-pilot": "P4_AI_Pilot_Rocket_Landing.md",
    "p6-fluid-cpp": "P6_3D_Fluid_Simulator_CPP.md",
    "p7-julia-pde": "P7_Julia_PDE_Neural_Surrogate.md",
    "p8-earth-obs": "P8_Earth_Observation_Pipeline__source_labelled_Project5.md",
}
RUNGS = ["A pointing question", "The concept", "The structure", "Up to 3 lines of code"]
CAPS = re.compile(r"^[A-Z][A-Z0-9 ,/&'’+\-]{2,}(\s*\(.*\))?:?$")


def esc(text: str) -> str:
    """Escape prose so pandoc keeps every character as written."""
    return re.sub(r"([\\`*_<>\[\]#|$])", r"\\\1", text)


def tidy_spec_md(md: str) -> str:
    """Formatting only, never wording: headings, list spacing, equations."""
    out: list[str] = []
    for line in md.splitlines():
        s = line.rstrip()
        if s.startswith("#"):
            s = "#" + s  # one level deeper: Part 1 is the top
            out += ["", s, ""]
            continue
        if CAPS.match(s.strip()) and not s.startswith(("*", "-")):
            out += ["", "### " + esc(s.strip()), ""]
            continue
        if s.startswith("\\") and ("frac" in s or "vec" in s or "sin" in s):
            out += ["", "$$" + s.replace("\\\\ ", "\\, ") + "$$", ""]
            continue
        if re.match(r"^\s*([*-]|\d+\.)\s", s) and out and out[-1].strip() and not re.match(
            r"^\s*([*-]|\d+\.)\s", out[-1]
        ):
            out.append("")
        out.append(s)
    return "\n".join(out)


def spec_from_json(spec: dict) -> str:
    """The EM guide came from a PDF: re-join its wrapped lines into paragraphs."""
    lines: list[str] = []
    new_para = re.compile(r"^(\d+\.|[•\-–*]|Goal|You'll see|Just enough|Your task|Commit)\b")

    def block(texts: list[str]):
        para = ""
        for t in texts:
            t = t.strip()
            if not t:
                continue
            if para and (new_para.match(t) or para.endswith(":")):
                lines.extend([esc(para), ""])
                para = t
            else:
                para = f"{para} {t}".strip()
        if para:
            lines.extend([esc(para), ""])

    for st in spec["stages"]:
        lines += [f"## Phase {st['id']}: {esc(st['title'])}", ""]
        if st.get("body"):
            block([st["body"]])
        if st.get("doneWhen"):
            lines += [f"**Done when:** {esc(st['doneWhen'])}", ""]
        for step in st.get("steps") or []:
            lines += [f"### Step {step['id']}: {esc(step['title'])}", ""]
            for k, v in step["fields"].items():
                lines += [f"**{esc(k)}:** {esc(v)}", ""]
    return "\n".join(lines)


def code(cmds: list[str]) -> list[str]:
    return ["```bash", *cmds, "```", ""]


TEST_CMDS = {
    "python": "pytest",
    "julia": "julia --project=. test/runtests.jl",
    "c++": "ctest --test-dir build --output-on-failure",
    "javascript": "npm test",
}


def test_commands(tech: list[str]) -> list[str]:
    t = " ".join(tech).lower()
    return [cmd for key, cmd in TEST_CMDS.items() if key in t]


def render_step(n: int, step: dict, answers: list[tuple[str, str]], where: str, tech: list[str]) -> list[str]:
    cmds = test_commands(tech)
    if step["id"] == "test" and step.get("commands") == ["pytest"] and cmds != ["pytest"]:
        step = {**step, "commands": cmds}
        step["see"] = "1 failed, because the code does not exist yet. That is correct. (Use the line for this stage's language.)"
    if step["kind"] == "commit" and (step.get("commands") or [""])[0] == "pytest" and cmds != ["pytest"]:
        step = {**step, "commands": cmds + step["commands"][1:], "see": "Tests green, and the push ends with main -> main."}
    out = [f"#### Step {n}: {esc(step['title'])} (about {step['minutes']} min)", ""]
    if step["kind"] == "check":
        out += [f"**Do this:** {esc(step['task'])}", ""]
        out += [
            "Evidence that counts: the number, test output or picture the Done-when line asks for. "
            "A pull request link alone does not count.",
            "",
        ]
        return out
    out += [f"**Do this:** {esc(step['task'])}", ""]
    for item in step.get("list") or []:
        out.append(f"- {esc(item)}")
    if step.get("list"):
        out.append("")
    if step.get("commands"):
        out += ["**Run (Windows, Git Bash):**", "", *code(step["commands"])]
        if step.get("unix"):
            out += ["**Mac / Linux:**", "", *code(step["unix"])]
    if step.get("expect"):
        e = step["expect"]
        out += [f"**Write your number first:** {esc(e['label'])}.", ""]
    if step.get("see"):
        if step.get("reveal"):
            ref = f"A{len(answers) + 1}"
            answers.append((f"{where}, step {n}: {step['title']}", step["see"]))
            out += [f"**Check your answer:** only after writing yours, see Answer {ref} in the appendix.", ""]
        else:
            out += [f"**You should see:** {esc(step['see'])}", ""]
    if step.get("pytest"):
        out += [f"**Passes when:** pytest shows at least {step['pytest']} passed and none failed.", ""]
    if step.get("red"):
        out += ["**Passes when:** the test run shows at least 1 failed. Red first is correct here.", ""]
    if step.get("why"):
        out += [f"**Why:** {esc(step['why'])}", ""]
    if step.get("rungs"):
        out += [
            "**If stuck:** first write down what you tried and the exact error. Then read one hint at a time, "
            "and try again before reading the next.",
            "",
        ]
        for i, r in enumerate(step["rungs"]):
            if i == 3:
                out += [f"{i + 1}. *{RUNGS[i]}:*", "", "    ```python", *("    " + x for x in r.split("\n")), "    ```", ""]
            else:
                out.append(f"{i + 1}. *{RUNGS[i]}:* {esc(r)}")
        out.append("")
    if step.get("tips"):
        out += ["**If it didn't work:**", ""] + [f"- {esc(t)}" for t in step["tips"]] + [""]
    return out


def build_part(p: dict, answers: list[tuple[str, str]]) -> list[str]:
    meta = p["meta"]
    unit = "Phase" if meta["stageUnit"] == "phase" else "Stage"
    lessons = p["lessons"]
    out = ["# Part 2: How to build it, step by step", ""]
    out += [
        "Work in short sessions of 20 to 30 minutes. In each one: answer yesterday's review question, "
        "learn one idea, do one experiment, do a few steps below, check, commit, and write three lines: "
        "what you did, what you understood, the next step.",
        "",
        "Order for every function: paper first (write your number), then the test (watch it fail), "
        "then the function (watch it pass).",
        "",
    ]
    for stage in p["guide"]:
        sid = stage["id"]
        if sid == "pc":
            out += ["## Before you start: set up your computer (once, for all projects)", ""]
            out += ["Skip any step whose check already works on your computer.", ""]
            where = "Computer set-up"
        elif sid == "0":
            out += ["## Set up this project", ""]
            where = "Project set-up"
        else:
            out += [f"## {unit} {sid}: {esc(stage['title'])}", ""]
            where = f"{unit} {sid}"
            spec_stage = next((s for s in p["spec"]["stages"] if s["id"] == sid), None)
            if spec_stage and spec_stage.get("doneWhen"):
                out += [f"**Done when (from the spec):** {esc(spec_stage['doneWhen'])}", ""]
            prep = [l for l in lessons if re.search(rf"(Stages?|Phases?)\s+[\d–\-, ]*\b{sid}\b", l["prepares"])]
            if prep:
                out += [f"**Idea to learn first:** {esc(prep[0]['title'])}. {esc(prep[0]['recap'])}", ""]
            if stage.get("primer"):
                pr = stage["primer"]
                q = pr["question"]
                out += [
                    f"**20-second primer.** {esc(pr['idea'])} {esc(pr['example'])}",
                    "",
                    f"*Question:* {esc(q['prompt'])} " + " / ".join(esc(o) for o in q["options"]),
                    "",
                ]
                answers.append((f"{where}, primer question", f"{q['options'][q['correct']]}. {q['why']}"))
                out += [f"Answer {f'A{len(answers)}'} in the appendix.", ""]
            if stage.get("experiment"):
                x = stage["experiment"]
                out += [f"### Experiment (3 to 5 min)", ""]
                out += [f"**Dial:** {esc(x['dial'])}", "", f"**Set up:** {esc(x['setup'])}", ""]
                if x.get("commands"):
                    out += code(x["commands"])
                out += [f"**Predict before you run it:** {esc(x['predict'])} Write your number down.", ""]
                a = x["answer"]
                v = a["value"] if not isinstance(a["value"], list) else ", ".join(map(str, a["value"]))
                answers.append(
                    (f"{where}, experiment", f"{a['label']}: {v} (within {a['tol']}). {x['meaning']}")
                )
                out += [f"Then run it and compare with Answer A{len(answers)} in the appendix.", ""]
                for t in (x.get("tries") or [])[:3]:
                    out.append(f"- Try this: {esc(t)}")
                out.append("")
            out += ["### Steps", ""]
        for n, step in enumerate(stage["steps"], 1):
            out += render_step(n, step, answers, where, meta["technologies"])
    return out


def document(p: dict) -> str:
    meta = p["meta"]
    md: list[str] = [
        "---",
        f'title: "Project {meta["number"]}: {meta["title"]}"',
        f'subtitle: "Level {meta["level"]} of 8 · {", ".join(meta["technologies"])}"',
        "---",
        "",
        f"**Goal:** {esc(meta['goal'])}",
        "",
    ]
    if meta["previousNumber"] != meta["number"]:
        md += [
            f"*Numbering:* this was Project {meta['previousNumber']} in your original files. "
            f"The original text below still says Project {meta['previousNumber']}; it is the same project.",
            "",
        ]
    md += [
        "**How to use this document:**",
        "",
        "1. Part 1 is your specification, unchanged. It is the authority.",
        "2. Part 2 breaks it into small steps you can do alone: what to type, what you should see, "
        "and hints in increasing order.",
        "3. Paper answers and experiment results are in the appendix, so you can try first.",
        "",
    ]
    md += ["# Part 1: The specification (unchanged)", ""]
    pid = meta["id"]
    if pid in SOURCE_MD:
        src = SOURCE_MD[pid]
        md += [f"*Source file: {src}.*", ""]
        if pid == "p2-black-hole":
            md += [
                "*Your files had two versions of this spec (a .md and a .docx). This is the .md, "
                "the one the website used. Check the .docx if anything here looks different.*",
                "",
            ]
        md.append(tidy_spec_md((SPECS / src).read_text(encoding="utf-8")))
    else:
        md += [
            "*Source: P5_EM_Field_Visualizer_Build_Guide.pdf. Its phases and steps are below in the "
            "PDF's own words. Its cheat sheets (Git, EM physics, Python to JavaScript, When stuck) "
            "have tables and code that do not survive copying, so the original PDF is kept whole: "
            "it is attached at the end of the PDF version of this document, and sent next to it.*",
            "",
            spec_from_json(p["spec"]),
        ]
    md.append("")
    answers: list[tuple[str, str]] = []
    md += build_part(p, answers)
    md += ["# Part 3: Spec corrections", ""]
    if p["issues"]:
        for i in p["issues"]:
            status = "Fixed in Part 1 (you approved it on 12 Dec 2026)" if i["status"] == "approved" else "Open: your decision"
            md += [f"**{i['id']}** ({esc(i['location'])}). {status}. The problem: {esc(i['summary'])}", ""]
    else:
        md += ["No errors found in this spec.", ""]
    md += ["# Appendix: answers", ""]
    if answers:
        md += ["Read an answer only after you have written your own.", ""]
        for n, (where, text) in enumerate(answers, 1):
            md += [f"**A{n}. {esc(where)}.** {esc(text)}", ""]
    else:
        md += ["This project has no hidden answers yet.", ""]
    return "\n".join(md)


def main():
    for p in DATA:
        meta = p["meta"]
        name = f"Project_{meta['number']}_{re.sub(r'[^A-Za-z0-9]+', '_', meta['title']).strip('_')}"
        md_path = OUT / f"{name}.md"
        md_path.write_text(document(p), encoding="utf-8")
        subprocess.run(
            [
                "pandoc",
                str(md_path),
                "-f",
                "markdown+tex_math_dollars",
                "-o",
                str(OUT / f"{name}.docx"),
                "--reference-doc",
                "/tmp/docs/reference.docx",
            ],
            check=True,
        )
        html = OUT / f"{name}.html"
        subprocess.run(
            ["pandoc", str(md_path), "-f", "markdown+tex_math_dollars", "-s", "--mathml",
             "--toc", "--toc-depth=2", "-c", "/tmp/docs/print.css", "--embed-resources",
             "--metadata", "toc-title=Contents", "-o", str(html)],
            check=True,
        )
        subprocess.run(
            ["google-chrome", "--headless", "--no-sandbox", "--disable-gpu",
             "--no-pdf-header-footer", f"--print-to-pdf={OUT / (name + '.pdf')}", html.as_uri()],
            check=True, capture_output=True,
        )
        if meta["id"] == "p5-em-field":
            pdf = OUT / f"{name}.pdf"
            merged = OUT / "merged.pdf"
            subprocess.run(["pdfunite", str(pdf), str(SPECS / "P5_EM_Field_Visualizer_Build_Guide.pdf"), str(merged)], check=True)
            merged.replace(pdf)
        print("wrote", name)


main()
