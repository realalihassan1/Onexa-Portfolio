"use client";

import { useEffect } from "react";

/** The last resort, when the menu or the page frame itself fails. It replaces them, so it brings its own styles. */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100svh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 24, boxSizing: "border-box", textAlign: "center", background: "#080b14", color: "#fff", fontFamily: "system-ui, sans-serif" }}>
        <title>ONEXA</title>
        <h1 style={{ margin: 0, fontSize: "clamp(2rem, 8vw, 3.5rem)", fontWeight: 500, letterSpacing: "-.04em" }}>This page stopped working.</h1>
        <p style={{ margin: 0, color: "#aab5c7", lineHeight: 1.7 }}>Reloading usually helps.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 48, padding: "0 24px", border: 0, borderRadius: 3, background: "#1677ff", color: "#fff", font: "inherit", cursor: "pointer" }}>Reload the page</button>
      </body>
    </html>
  );
}
