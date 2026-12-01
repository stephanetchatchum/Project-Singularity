import { Play, Pause, RotateCcw, Maximize2, Hand } from "lucide-react";
import type { Lesson } from "../lessons/types";
import { sceneValues } from "../lessons/types";
import { player, usePlayer } from "../audio/player";
import { SCENES } from "../scenes/registry";
import { Equation } from "./Equation";
import { Caption } from "./Caption";
import { useListeningMode } from "./listeningStore";

/**
 * Listen and watch: the animated scene, the equation with the term being
 * explained lit up, and the caption, all driven by the narration.
 * The lesson must already be loaded into the player.
 */
export function LessonWatch({ lesson, onTurn }: { lesson: Lesson; onTurn: () => void }) {
  const s = usePlayer();
  const listening = useListeningMode();
  const active = s.lesson?.id === lesson.id;
  const beat = lesson.beats[active ? s.beatIndex : 0];
  const progress = active ? s.progress : 0;
  const vals = sceneValues(lesson, beat, progress);
  const scene = SCENES[lesson.scene];
  const sections = [...new Set(lesson.beats.map((b) => b.section))];
  const playing = active && s.status === "playing";
  const atStart = !active || (s.status === "paused" && s.beatIndex === 0 && s.progress === 0);

  return (
    <div className="lesson-grid">
      <section className="panel stage" aria-label="Demonstration">
        <scene.View show={beat.scene.show} focus={beat.scene.focus} vals={vals} />
        {atStart && (
          <button className="big-play" onClick={() => player.play()} disabled={!active}>
            <Play size={28} aria-hidden="true" />
            <span>Play lesson</span>
            <small>{active && s.narrator ? s.narrator.label : "Preparing voice…"}</small>
          </button>
        )}
      </section>

      <aside className="side stack-sm">
        <div className="panel eq-panel" aria-live="polite">
          {beat.equation ? (
            <Equation tex={beat.equation.tex} highlight={beat.equation.highlight} />
          ) : (
            <span className="muted small">The equation appears when the tutor gets to it.</span>
          )}
        </div>

        <Caption lesson={lesson} beatIndex={active ? s.beatIndex : 0} progress={progress} />

        <div className="controls">
          <button
            className="primary icon-btn"
            onClick={() => player.toggle()}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button onClick={() => player.replaySection()} className="icon-text">
            <RotateCcw size={16} aria-hidden="true" /> Replay section
          </button>
          <button onClick={() => listening.open()} className="icon-text">
            <Maximize2 size={16} aria-hidden="true" /> Listening mode
          </button>
        </div>

        <nav className="sections" aria-label="Sections">
          {sections.map((name) => {
            const first = lesson.beats.findIndex((b) => b.section === name);
            const current = beat.section === name;
            return (
              <button
                key={name}
                className={`section-chip ${current ? "current" : ""}`}
                onClick={() => player.goTo(first)}
                aria-current={current ? "step" : undefined}
              >
                {name}
              </button>
            );
          })}
        </nav>

        {s.status === "finished" && (
          <button className="primary next-step" onClick={onTurn}>
            <Hand size={16} aria-hidden="true" /> Your turn: one small task
          </button>
        )}
      </aside>
    </div>
  );
}
