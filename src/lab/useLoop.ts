import { useEffect, useRef } from "react";

/** Calls `tick` every animation frame while `running`. Paused when the tab is hidden. */
export function useLoop(running: boolean, tick: () => void) {
  const fn = useRef(tick);
  useEffect(() => {
    fn.current = tick;
  }, [tick]);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      fn.current();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
