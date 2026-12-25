"use client";

import { useEffect, useRef } from "react";

export function useBodyScrollLock(active: boolean) {
  const scrollYRef = useRef(0);

  useEffect(() => {
    if (!active) return;

    const html = document.documentElement;
    const { body } = document;
    scrollYRef.current = window.scrollY;

    body.style.position = "fixed";
    body.style.top = `-${scrollYRef.current}px`;
    body.style.width = "100%";
    html.classList.add("overflow-hidden");

    return () => {
      body.style.position = "";
      body.style.top = "";
      body.style.width = "";
      html.classList.remove("overflow-hidden");
      window.scrollTo(0, scrollYRef.current);
    };
  }, [active]);
}
