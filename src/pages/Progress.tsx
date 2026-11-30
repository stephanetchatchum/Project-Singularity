import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, Upload, Trash2, Check, NotebookPen } from "lucide-react";
import { db } from "../data/db";
import { PROJECTS, PROJECTS_BY_LEVEL } from "../data/projects";
import { SPECS } from "../specs/specs";
import { LESSONS } from "../lessons/registry";
import { backupProblem, exportBackup, importBackup, type Backup } from "../progress/backup";

/** Evidence-based progress, notes and backups. */
export function Progress() {
  const stages = useLiveQuery(() => db.stageState.toArray(), []);
  const evidence = useLiveQuery(() => db.evidence.orderBy("updatedAt").reverse().toArray(), []);
  const runs = useLiveQuery(() => db.lessonRuns.toArray(), []);

  const verifiedDone = (pid: string) =>
    (stages ?? []).filter(
      (s) =>
        s.projectId === pid &&
        s.status === "done" &&
        SPECS[pid].stages.some((st) => st.id === s.stageId),
    ).length;
  const milestones = (evidence ?? []).filter((e) => e.passed).slice(0, 6);
  const waiting = (evidence ?? []).filter((e) => !e.passed).slice(0, 4);
  const totalStages = PROJECTS.reduce((n, p) => n + p.stageCount, 0);
  const totalDone = PROJECTS.reduce((n, p) => n + verifiedDone(p.id), 0);

  return (
    <div className="stack">
      <header className="stack-sm">
        <span className="eyebrow">Progress</span>
        <h1>Evidence, not clicks.</h1>
        <p className="muted">
          {totalDone} of {totalStages} stages verified ·{" "}
          {new Set((runs ?? []).map((r) => r.lessonId)).size} of {LESSONS.length} lessons completed
        </p>
      </header>

      <section className="panel stack-sm">
        <span className="eyebrow">By project · easiest first</span>
        <ul className="progress-list">
          {PROJECTS_BY_LEVEL.map((p) => {
            const done = verifiedDone(p.id);
            return (
              <li key={p.id}>
                <Link to={`/projects/${p.id}`} className="progress-row">
                  <span className="mono small muted">L{p.level}</span>
                  <span>{p.title}</span>
                  <span className="progress-bar small-bar" aria-hidden="true">
                    <span style={{ width: `${(done / p.stageCount) * 100}%` }} />
                  </span>
                  <span className="mono small muted">
                    {done}/{p.stageCount}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid-2">
        <section className="panel stack-sm">
          <span className="eyebrow">Recent milestones</span>
          {milestones.length === 0 ? (
            <p className="small muted">
              Your first verified stage will appear here. Open a project, pick a stage, and add its
              evidence.
            </p>
          ) : (
            <ul className="milestones">
              {milestones.map((m) => {
                const p = PROJECTS.find((x) => x.id === m.projectId)!;
                const st = SPECS[m.projectId].stages.find((s) => s.id === m.stageId);
                return (
                  <li key={m.key}>
                    <Check size={14} className="ok-text" aria-hidden="true" />
                    <Link to={`/projects/${m.projectId}`}>
                      P{p.number} · {p.stageUnit === "phase" ? "Phase" : "Stage"} {m.stageId}:{" "}
                      {st?.title}
                    </Link>
                    <span className="mono small muted">
                      {new Date(m.updatedAt).toLocaleDateString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel stack-sm">
          <span className="eyebrow">Evidence still missing something</span>
          {waiting.length === 0 ? (
            <p className="small muted">Nothing waiting.</p>
          ) : (
            <ul className="milestones">
              {waiting.map((w) => (
                <li key={w.key}>
                  <Link to={`/projects/${w.projectId}`}>
                    {PROJECTS.find((x) => x.id === w.projectId)?.shortName} · {w.stageId}
                  </Link>
                  <span className="small warn-text">{w.problems[0]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Notes />
      <BackupPanel />
    </div>
  );
}

function Notes() {
  const notes = useLiveQuery(() => db.notes.orderBy("updatedAt").reverse().toArray(), []);
  const [text, setText] = useState("");
  const add = async () => {
    if (!text.trim()) return;
    const now = Date.now();
    await db.notes.add({ text: text.trim(), createdAt: now, updatedAt: now });
    setText("");
  };
  return (
    <section className="panel stack-sm">
      <span className="eyebrow">Notes and reflections</span>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <NotebookPen size={16} className="muted" aria-hidden="true" />
        <input
          className="ev-input grow"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="A thought, a question for later, something you finally understood"
          aria-label="New note"
        />
        <button type="submit">Save note</button>
      </form>
      {notes && notes.length > 0 ? (
        <ul className="notes">
          {notes.map((n) => {
            const p = n.projectId ? PROJECTS.find((x) => x.id === n.projectId) : null;
            return (
              <li key={n.id}>
                <div className="stack-xs">
                  {p && (
                    <span className="eyebrow">
                      P{p.number} {n.stageId ? `· ${p.stageUnit} ${n.stageId}` : ""}
                    </span>
                  )}
                  <p className="small">{n.text}</p>
                  <span className="mono small muted">{new Date(n.updatedAt).toLocaleString()}</span>
                </div>
                <button
                  className="icon-btn ghost"
                  aria-label="Delete note"
                  onClick={() => n.id !== undefined && void db.notes.delete(n.id)}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="small muted">No notes yet.</p>
      )}
    </section>
  );
}

function BackupPanel() {
  const [pending, setPending] = useState<Backup | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const download = async () => {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `academy-backup-${data.exportedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMessage({ ok: true, text: "Backup downloaded." });
  };

  const pick = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const problem = backupProblem(data);
      if (problem) setMessage({ ok: false, text: problem });
      else {
        setPending(data);
        setMessage(null);
      }
    } catch {
      setMessage({ ok: false, text: "That file is not valid JSON." });
    }
  };

  return (
    <section className="panel stack-sm">
      <span className="eyebrow">Backup · everything on this device in one file</span>
      <div className="row">
        <button className="icon-text" onClick={download}>
          <Download size={15} aria-hidden="true" /> Download backup
        </button>
        <label className="button icon-text">
          <Upload size={15} aria-hidden="true" /> Restore from file
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && void pick(e.target.files[0])}
          />
        </label>
      </div>
      {pending && (
        <div className="reset-confirm stack-sm" role="alertdialog" aria-label="Confirm restore">
          <p className="small">
            Restore the backup from {new Date(pending.exportedAt).toLocaleString()}? It replaces all
            progress, evidence and notes on this device.
          </p>
          <div className="row">
            <button
              className="danger"
              onClick={async () => {
                await importBackup(pending);
                setPending(null);
                setMessage({ ok: true, text: "Backup restored." });
              }}
            >
              Yes, restore
            </button>
            <button onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
      {message && (
        <p className={`small ${message.ok ? "ok-text" : "warn-text"}`} role="status">
          {message.text}
        </p>
      )}
    </section>
  );
}
