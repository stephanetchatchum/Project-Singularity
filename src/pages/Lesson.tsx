import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { findLesson } from "../lessons/registry";
import { player, usePlayer } from "../audio/player";
import { LessonWatch } from "../components/LessonWatch";
import { Activity } from "../components/Activity";

export function LessonPage() {
  const { lessonId = "" } = useParams();
  const [params] = useSearchParams();
  const lesson = findLesson(lessonId);
  const s = usePlayer();
  // null = automatic: listen first, then move to the task when narration ends.
  const [chosen, setMode] = useState<"watch" | "try" | null>(null);

  useEffect(() => {
    if (!lesson) return;
    player.load(lesson).then(() => {
      // Only autoplay when Stephane pressed "Start session" to get here.
      if (params.get("play") === "1") player.play();
    });
  }, [lesson, params]);

  if (!lesson) return <p>Lesson not found.</p>;
  const active = s.lesson?.id === lesson.id;
  const mode = chosen ?? (active && s.status === "finished" ? "try" : "watch");

  return (
    <div className="lesson stack">
      <header className="lesson-head">
        <div className="stack-xs">
          <span className="eyebrow">
            {lesson.prepares} · {lesson.minutes} min
          </span>
          <h1>{lesson.title}</h1>
        </div>
        <span
          className={lesson.demoKind === "validated" ? "badge-validated" : "badge-illustrative"}
          title={lesson.demoNote}
        >
          <ShieldCheck size={14} aria-hidden="true" />
          {lesson.demoKind === "validated" ? "Validated demonstration" : "Illustration"}
        </span>
      </header>

      <div className="mode-switch" role="tablist" aria-label="Lesson part">
        <button role="tab" aria-selected={mode === "watch"} onClick={() => setMode("watch")}>
          1 · Listen and watch
        </button>
        <button role="tab" aria-selected={mode === "try"} onClick={() => setMode("try")}>
          2 · Your turn
        </button>
      </div>

      {mode === "watch" ? (
        <LessonWatch lesson={lesson} onTurn={() => setMode("try")} />
      ) : (
        <Activity lesson={lesson} />
      )}

      <p className="muted small">
        <Link to="/studio">All lessons</Link>
      </p>
    </div>
  );
}
