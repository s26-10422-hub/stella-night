import { useLayoutEffect, useRef } from "react";

// On iPad rotation the visible viewport can update before the layout viewport.
// Size the night to the visible rectangle, but never reflow in response to pinch zoom.
export function useNightViewport() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const viewport = window.visualViewport;
    let frame = 0;
    let retries: ReturnType<typeof setTimeout>[] = [];
    const update = () => {
      frame = 0;
      if (viewport && Math.abs(viewport.scale - 1) > .02) return;
      const width = viewport?.width || document.documentElement.clientWidth;
      const height = viewport?.height || window.innerHeight;
      if (width > 0) root.style.setProperty("--night-viewport-width", `${width}px`);
      // A software keyboard must not resize the scene behind a search field.
      if (height > 0 && !document.activeElement?.matches("input, textarea, [contenteditable=true]")) {
        root.style.setProperty("--night-viewport-height", `${height}px`);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const rotate = () => {
      retries.forEach(clearTimeout);
      schedule();
      retries = [100, 350, 750].map(delay => setTimeout(schedule, delay));
    };
    update();
    viewport?.addEventListener("resize", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", rotate);
    window.addEventListener("pageshow", rotate);
    document.addEventListener("focusout", schedule);
    return () => {
      cancelAnimationFrame(frame);
      retries.forEach(clearTimeout);
      viewport?.removeEventListener("resize", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", rotate);
      window.removeEventListener("pageshow", rotate);
      document.removeEventListener("focusout", schedule);
    };
  }, []);
  return ref;
}
