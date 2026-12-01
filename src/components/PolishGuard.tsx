import { TriangleAlert } from "lucide-react";
import { SPECS } from "../specs/specs";

/**
 * Small, ugly, correct first. On a stage that comes after an unverified one,
 * say so plainly. Nothing is locked: this is a warning, not a gate.
 */
export function PolishGuard({
  projectId,
  stageId,
  doneStages,
}: {
  projectId: string;
  stageId: string;
  doneStages: ReadonlySet<string>;
}) {
  const stages = SPECS[projectId]?.stages ?? [];
  const here = stages.findIndex((s) => s.id === stageId);
  if (here <= 0) return null;
  const missing = stages.slice(0, here).find((s) => !doneStages.has(s.id));
  if (!missing) return null;
  return (
    <p className="polish-guard small" role="note">
      <TriangleAlert size={14} aria-hidden="true" /> Stage {missing.id} ({missing.title}) isn't
      verified yet. Small, ugly, correct first: polishing waits until the numbers match.
    </p>
  );
}
