"use client";

/** Last-resort boundary (root layout failed). Plain markup: no providers or fonts are guaranteed here. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#E7EEF2", color: "#1D211A", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 }}>
          <div role="alert" style={{ background: "#fff", borderRadius: 24, padding: "40px 24px", maxWidth: 384, width: "100%", textAlign: "center" }}>
            <h1 style={{ fontSize: 24, margin: 0 }}>Something went wrong</h1>
            <p style={{ fontSize: 14, color: "#5b625d" }}>We couldn’t complete that. Check your connection and try again.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 24 }}>
              <button type="button" onClick={reset} style={{ height: 48, borderRadius: 999, border: 0, background: "#1D211A", color: "#fff", fontWeight: 600, fontSize: 16 }}>Try again</button>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload is intended when the root layout failed */}
              <a href="/" style={{ height: 48, lineHeight: "48px", borderRadius: 999, background: "#E7EEF2", color: "#1D211A", fontWeight: 600, textDecoration: "none" }}>Go home</a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
