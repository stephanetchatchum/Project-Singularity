import { EmptyState } from "../components/EmptyState";

export function Lab() {
  return (
    <EmptyState eyebrow="Experiment lab" title="Change a number. See what happens." milestone="M4">
      Validated simulations with sliders: Euler against RK4, orbits, and a fan of light rays around
      a black hole.
    </EmptyState>
  );
}

export function Knowledge() {
  return (
    <EmptyState
      eyebrow="Knowledge library"
      title="Every idea, linked to where you need it."
      milestone="M6"
    >
      Maths and physics concepts as a map. Each one points to the project stage that uses it.
    </EmptyState>
  );
}
