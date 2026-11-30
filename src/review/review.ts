/**
 * Spaced review. Every question from a finished lesson becomes a card.
 * FSRS (ts-fsrs) decides when each card comes back: soon if it was hard,
 * later each time it is easy. Ratings come from how the answer went, never
 * from a guess: wrong → Again, right after a hint or retry → Hard,
 * right first time → Good (or Easy if Stephane says so).
 */
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from "ts-fsrs";
import { db, type ReviewCard } from "../data/db";
import { findLesson } from "../lessons/registry";

const scheduler = fsrs();

export type Outcome = "again" | "hard" | "good" | "easy";
const GRADE: Record<Outcome, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/** Dexie and backups store dates as text; FSRS wants Date objects back. */
function revive(c: ReviewCard["card"]): Card {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  } as Card;
}

function store(card: Card): ReviewCard["card"] {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  } as ReviewCard["card"];
}

/** How an answer went → FSRS rating. */
export function outcomeFrom(attempts: number, hints: number, solved: boolean): Outcome {
  if (!solved || attempts === 0) return "again";
  return attempts === 1 && hints === 0 ? "good" : "hard";
}

/** Apply one rating to a card at time `now`. Pure: returns the next card. */
export function schedule(card: Card, outcome: Outcome, now: Date): Card {
  return scheduler.next(card, now, GRADE[outcome]).card;
}

/** After a lesson: add its questions as cards, rated by how they went. */
export async function addLessonCards(
  lessonId: string,
  results: { id: string; attempts: number; hints: number; solved: boolean }[],
  now = new Date(),
) {
  for (const r of results) {
    const id = `${lessonId}:${r.id}`;
    const existing = await db.reviewCards.get(id);
    const outcome = outcomeFrom(r.attempts, r.hints, r.solved);
    const next = schedule(existing ? revive(existing.card) : createEmptyCard(now), outcome, now);
    await db.reviewCards.put({
      id,
      lessonId,
      taskId: r.id,
      card: store(next),
      dueAt: next.due.getTime(),
      lastOutcome: outcome,
      lapses: next.lapses,
      reviews: (existing?.reviews ?? 0) + 1,
    });
  }
}

/** Record a review answer and reschedule the card. */
export async function rateCard(id: string, outcome: Outcome, now = new Date()) {
  const c = await db.reviewCards.get(id);
  if (!c) return;
  const next = schedule(revive(c.card), outcome, now);
  await db.reviewCards.put({
    ...c,
    card: store(next),
    dueAt: next.due.getTime(),
    lastOutcome: outcome,
    lapses: next.lapses,
    reviews: c.reviews + 1,
  });
}

/** Cards due now, hardest first (most lapses), then oldest due. */
export async function dueCards(now = Date.now()): Promise<ReviewCard[]> {
  const due = await db.reviewCards.where("dueAt").belowOrEqual(now).toArray();
  return due
    .filter((c) => findLesson(c.lessonId)?.tasks.some((t) => t.id === c.taskId))
    .sort((a, b) => b.lapses - a.lapses || a.dueAt - b.dueAt);
}
