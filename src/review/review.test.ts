import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyCard } from "ts-fsrs";
import { db, resetAll } from "../data/db";
import { addLessonCards, dueCards, outcomeFrom, rateCard, schedule } from "./review";

const DAY = 86_400_000;

beforeEach(async () => {
  await db.open();
  await resetAll(db);
});

describe("ratings come from how the answer went", () => {
  it.each([
    [1, 0, true, "good"],
    [2, 0, true, "hard"],
    [1, 1, true, "hard"],
    [3, 2, false, "again"],
  ] as const)("attempts %i, hints %i, solved %s → %s", (a, h, s, out) => {
    expect(outcomeFrom(a, h, s)).toBe(out);
  });
});

describe("scheduling", () => {
  it("brings hard questions back sooner than easy ones", () => {
    const now = new Date("2026-12-01T09:00:00Z");
    const card = createEmptyCard(now);
    const hard = schedule(card, "again", now).due.getTime();
    const easy = schedule(card, "easy", now).due.getTime();
    expect(hard).toBeLessThan(easy);
  });

  it("spaces a well-known question further each time", () => {
    let now = new Date("2026-12-01T09:00:00Z");
    let card = createEmptyCard(now);
    const gaps: number[] = [];
    for (let i = 0; i < 4; i++) {
      card = schedule(card, "good", now);
      gaps.push(card.due.getTime() - now.getTime());
      now = card.due;
    }
    expect(gaps[3]).toBeGreaterThan(gaps[1]);
  });
});

describe("lesson cards", () => {
  it("adds one card per question and reschedules on review", async () => {
    const now = new Date();
    await addLessonCards(
      "p1-gravity-pull",
      [
        { id: "t1", attempts: 2, hints: 1, solved: true },
        { id: "t2", attempts: 1, hints: 0, solved: true },
      ],
      now,
    );
    expect(await db.reviewCards.count()).toBe(2);
    const later = new Date(now.getTime() + 60 * DAY);
    const due = await dueCards(later.getTime());
    expect(due.map((c) => c.id).sort()).toEqual(["p1-gravity-pull:t1", "p1-gravity-pull:t2"]);
    await rateCard("p1-gravity-pull:t1", "again", later);
    const c = await db.reviewCards.get("p1-gravity-pull:t1");
    expect(c!.reviews).toBe(2);
    expect(c!.lastOutcome).toBe("again");
  });

  it("ignores cards whose lesson question no longer exists", async () => {
    await addLessonCards("gone-lesson", [{ id: "t1", attempts: 1, hints: 0, solved: true }]);
    expect(await dueCards(Date.now() + 365 * DAY)).toEqual([]);
  });
});
