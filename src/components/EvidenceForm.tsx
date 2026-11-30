import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, ImagePlus, Link2, X, CircleAlert } from "lucide-react";
import { db } from "../data/db";
import {
  checkTestOutput,
  checkValue,
  requirementsFor,
  type Submission,
} from "../progress/evidence";
import { submitEvidence } from "../progress/progress";
import { shrinkImage } from "../progress/images";

const EMPTY: Submission = {
  attested: [],
  values: {},
  testOutput: "",
  screenshots: [],
  explanation: "",
  prUrl: "",
};

/**
 * The evidence a stage needs, built from its spec. Each part checks itself as
 * Stephane types, so he sees what is missing without reading instructions.
 */
export function EvidenceForm({ projectId, stageId }: { projectId: string; stageId: string }) {
  const req = useMemo(() => requirementsFor(projectId, stageId), [projectId, stageId]);
  const saved = useLiveQuery(
    () => db.evidence.get(`${projectId}:${stageId}`),
    [projectId, stageId],
  );
  const [sub, setSub] = useState<Submission>(EMPTY);
  const [result, setResult] = useState<{ ok: boolean; problems: string[] } | null>(null);
  const [note, setNote] = useState("");
  const [loaded, setLoaded] = useState(false);

  // Load the last submission once, so nothing typed before is lost.
  useEffect(() => {
    if (loaded || saved === undefined) return;
    const t = window.setTimeout(() => {
      if (saved) {
        const { attested, values, testOutput, screenshots, explanation, prUrl } = saved;
        setSub({ attested, values, testOutput, screenshots, explanation, prUrl });
      }
      setLoaded(true);
    });
    return () => window.clearTimeout(t);
  }, [saved, loaded]);

  const set = (patch: Partial<Submission>) => {
    setSub((s) => ({ ...s, ...patch }));
    setResult(null);
  };

  const addImages = async (files: FileList | File[]) => {
    const urls = await Promise.all(
      [...files].filter((f) => f.type.startsWith("image/")).map((f) => shrinkImage(f)),
    );
    setSub((s) => ({ ...s, screenshots: [...s.screenshots, ...urls].slice(0, 4) }));
    setResult(null);
  };

  const submit = async () => {
    const r = await submitEvidence(projectId, stageId, sub);
    if (note.trim()) {
      const now = Date.now();
      await db.notes.add({ projectId, stageId, text: note.trim(), createdAt: now, updatedAt: now });
      setNote("");
    }
    setResult(r);
  };

  const test = sub.testOutput ? checkTestOutput(sub.testOutput) : null;

  return (
    <div
      className="evidence stack-sm"
      onPaste={(e) => {
        const files = [...e.clipboardData.files];
        if (files.length) {
          e.preventDefault();
          void addImages(files);
        }
      }}
    >
      <span className="eyebrow">Evidence for this stage</span>

      <fieldset className="ev-block">
        <legend>Done when</legend>
        {req.attest.map((a, i) => (
          <label key={i} className="ev-check">
            <input
              type="checkbox"
              checked={!!sub.attested[i]}
              onChange={(e) => {
                const attested = [...sub.attested];
                attested[i] = e.target.checked;
                set({ attested });
              }}
            />
            <span>{a}</span>
          </label>
        ))}
      </fieldset>

      {req.values.length > 0 && (
        <fieldset className="ev-block">
          <legend>Your measured numbers</legend>
          {req.values.map((c) => {
            const raw = sub.values[c.id] ?? "";
            const r = raw ? checkValue(c, raw) : null;
            return (
              <div key={c.id} className="ev-value">
                <label htmlFor={`v-${stageId}-${c.id}`}>
                  {c.label}
                  <span className="ev-quote">Spec: “{c.quote}”</span>
                </label>
                <div className="row">
                  <input
                    id={`v-${stageId}-${c.id}`}
                    className="num-input mono"
                    value={raw}
                    placeholder={c.record ? "your value" : "value"}
                    onChange={(e) => set({ values: { ...sub.values, [c.id]: e.target.value } })}
                  />
                  <span className="mono small muted">{c.unit}</span>
                  {r && (
                    <span className={`small ${r.ok ? "ok-text" : "warn-text"}`}>
                      {r.ok ? <Check size={14} aria-hidden="true" /> : null} {r.message}
                    </span>
                  )}
                </div>
                {c.precisionRule && (
                  <span className="small muted">
                    “About” is checked to the precision the spec writes the number in.
                  </span>
                )}
              </div>
            );
          })}
        </fieldset>
      )}

      <fieldset className="ev-block">
        <legend>
          Test output {req.test.required ? "" : <span className="muted">(optional)</span>}
        </legend>
        <span className="small muted">{req.test.reason}</span>
        <textarea
          className="ev-text mono"
          rows={3}
          placeholder="Paste the last lines of pytest (or Julia Test, Catch2, doctest)"
          value={sub.testOutput}
          onChange={(e) => set({ testOutput: e.target.value })}
        />
        {test && (
          <span className={`small ${test.ok ? "ok-text" : "warn-text"}`}>{test.message}</span>
        )}
      </fieldset>

      <fieldset className="ev-block">
        <legend>
          Screenshot {req.screenshot.required ? "" : <span className="muted">(optional)</span>}
        </legend>
        <span className="small muted">{req.screenshot.reason} You can also paste an image.</span>
        <div className="ev-shots">
          {sub.screenshots.map((src, i) => (
            <figure key={i} className="ev-shot">
              <img src={src} alt={`Screenshot ${i + 1}`} />
              <button
                className="icon-btn ghost"
                aria-label={`Remove screenshot ${i + 1}`}
                onClick={() => set({ screenshots: sub.screenshots.filter((_, j) => j !== i) })}
              >
                <X size={14} />
              </button>
            </figure>
          ))}
          {sub.screenshots.length < 4 && (
            <label className="ev-add">
              <ImagePlus size={20} aria-hidden="true" />
              <span className="small">Add image</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => e.target.files && void addImages(e.target.files)}
              />
            </label>
          )}
        </div>
      </fieldset>

      {req.explain && (
        <fieldset className="ev-block">
          <legend>In your words</legend>
          <label className="small" htmlFor={`x-${stageId}`}>
            {req.explain}
          </label>
          <textarea
            id={`x-${stageId}`}
            className="ev-text"
            rows={2}
            value={sub.explanation}
            onChange={(e) => set({ explanation: e.target.value })}
          />
        </fieldset>
      )}

      <fieldset className="ev-block">
        <legend>
          Pull request <span className="muted">(optional, context only)</span>
        </legend>
        <div className="row">
          <Link2 size={15} aria-hidden="true" className="muted" />
          <input
            className="ev-input"
            value={sub.prUrl}
            placeholder="https://github.com/…/pull/…"
            onChange={(e) => set({ prUrl: e.target.value })}
          />
        </div>
        <span className="small muted">A PR link never ticks a stage on its own.</span>
      </fieldset>

      <fieldset className="ev-block">
        <legend>
          Note to self <span className="muted">(optional)</span>
        </legend>
        <textarea
          className="ev-text"
          rows={2}
          placeholder="What surprised you? What would you do differently?"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </fieldset>

      <div className="row">
        <button className="primary" onClick={submit}>
          Check evidence
        </button>
        {saved?.passed && !result && (
          <span className="ok-text small">
            <Check size={14} aria-hidden="true" /> Verified{" "}
            {new Date(saved.updatedAt).toLocaleDateString()}
          </span>
        )}
      </div>

      {result && (
        <div className={`ev-result ${result.ok ? "ok" : "no"}`} role="status">
          {result.ok ? (
            <p className="ok-text">
              <Check size={16} aria-hidden="true" /> Stage ticked. The evidence matches the spec.
            </p>
          ) : (
            <>
              <p className="warn-text">
                <CircleAlert size={16} aria-hidden="true" /> Not ticked yet. Still needed:
              </p>
              <ul className="small">
                {result.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
