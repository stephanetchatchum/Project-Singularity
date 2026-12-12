# Specification issues log

The original specifications in `docs/specs/` are never edited.
This file records possible problems found while reading them.
**Nothing here changes a spec until Stephane approves it.** An approved change
is recorded below with its date, and the academy shows it as a labelled
correction next to the original text.

Status values: `open` (awaiting decision), `approved`, `rejected`.

Projects were renumbered on 2026-12-01 (easiest = 1). The issue IDs follow the new
numbers: ISSUE-P5-01 was ISSUE-P3-01, and ISSUE-P6-01 was ISSUE-P4-01. The spec files
themselves still use their original project numbers.

---

## ISSUE-P1-01 · Stage 1 orbit speed is rounded too far for its tolerance

- **Spec:** P1, Build stages, Stage 1, Done when
- **Original text:** "a probe at (5, 0, 0) with speed 0.447 along y keeps its distance from the sun at 5 (within 0.001) for one full orbit of 70 time units."
- **Observation:**
  - Circular speed at radius 5 is √(1 × 1 ÷ 5) = √0.2 = 0.4472136.
  - 0.447 is 0.05% slow, so the orbit is a slight ellipse. Its closest point is about 4.9905.
  - RK4 with dt = 0.01 for 7,000 steps: largest |distance − 5| is 0.00954 with v = 0.447, and about 1e-13 with v = √0.2.
- **Possible wording:** "with speed √0.2 ≈ 0.44721 along y" (or keep 0.447 and loosen the tolerance to 0.01).
- **Decision (12 Dec 2026):** use √0.2 ≈ 0.44721. Applied to Stage 1 Done when.
- **Affects:** Stage 1 Done when only. The starting-numbers table's 0.447 is fine as a rounded label.
- **Status:** approved

## ISSUE-P5-01 · Hand-check 5 mixes two orbit speeds

- **Spec:** P5, Hand-checks, item 5
- **Original text:** "Circular orbit speed gives escape speed. sqrt(2) × 7,788 at the surface radius is 11,186. I check the numbers agree."
- **Observation:**
  - 7,788 m/s is the circular speed at 200 km (r = R + 200,000 m).
  - √2 × 7,788 = 11,014 m/s, not 11,186.
  - The circular speed at the surface radius is √(mu / R) = 7,910 m/s, and √2 × 7,910 = 11,186 m/s. That matches the spec's escape speed.
- **Possible wording:** "√2 × the circular speed at the surface radius (7,910 m/s) is 11,186 m/s."
- **Decision (12 Dec 2026):** use the surface speed 7,910 m/s. Applied to hand-check 5.
- **Affects:** hand-check 5 only. The key numbers (7,788 and 11,186) are each correct on their own.
- **Status:** approved

## ISSUE-P6-01 · Suicide-burn height for a drop from 1,000 m

- **Spec:** P6, Key numbers ("So the suicide burn starts at 500 m"), Hand-check 2, Stage 4, Finish checklist ("the 500 m burn height")
- **Observation:**
  - d = v² / (2 × a_net) = 140² / (2 × 19.62) ≈ 500 m is correct **for a rocket already moving at 140 m/s**.
  - But 140 m/s is the speed at the ground after a full 1,000 m fall. At 500 m height the rocket is only moving at √(2 × 9.81 × 500) ≈ 99 m/s.
  - Burning at full thrust from 500 m at 99 m/s stops the rocket at about 250 m. It hovers or climbs instead of landing.
  - For a drop from 1,000 m (constant mass, thrust-to-weight 3), the burn must start where the fall speed equals the stopping speed:
    g × (1000 − h) = 2g × h → **h ≈ 333 m**, at a speed of ≈ 114 m/s, with a burn time of ≈ 5.8 s.
- **Affects:** Stage 4 "Done when" (a soft landing from 1,000 m) cannot be met using the 500 m height from hand-check 2.
- **Options:**
  1. Keep hand-check 2 as written (it is a valid formula exercise) and add a hand-check for the burn height of a 1,000 m drop (≈ 333 m).
  2. Change the scenario so the rocket starts at 140 m/s downward (for example, a rocket entering the scene already falling).
- **Decision (12 Dec 2026):** option 1. Added hand-check 2b (333 m, 114 m/s, 5.8 s); Key numbers, Stage 4, the tests line and the finish checklist now point to it.
- **Status:** approved
