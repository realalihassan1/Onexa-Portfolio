"use client";

import { useEffect, useState } from "react";
import { hasWebGL } from "../../webgl";

/** Whether to load a page's 3D: null until the page itself has loaded and the browser is idle, false where it should stay away. */
export function useSettled() {
  const [settled, setSettled] = useState<boolean | null>(null);
  useEffect(() => {
    let idle = 0, timer = 0;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const decide = () => setSettled(!saving && hasWebGL());
    const wait = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(decide, { timeout: 2500 });
      else timer = globalThis.setTimeout(decide, 600) as unknown as number;
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    return () => {
      window.removeEventListener("load", wait);
      if (idle) window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);
  return settled;
}
