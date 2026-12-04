"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Devuelve una ref y si el elemento está en pantalla. Se usa como
 * `data-play` para pausar los bucles CSS fuera del viewport.
 */
export function usePlayWhenVisible<T extends Element>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, visible] as const;
}
