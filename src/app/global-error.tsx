"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body>
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div style={{ maxWidth: 720, width: "100%" }}>
            <h1 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
              This page couldn’t load
            </h1>
            <p style={{ color: "#666", fontSize: "0.9rem", marginBottom: "1rem" }}>
              {error.message || "Unknown error"}
              {error.digest ? ` (digest: ${error.digest})` : ""}
            </p>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                background: "#111",
                color: "#ddd",
                padding: "1rem",
                borderRadius: 8,
                fontSize: 12,
                overflow: "auto",
                maxHeight: "50vh",
              }}
            >
              {error.stack}
            </pre>
            <button
              onClick={() => reset()}
              style={{
                marginTop: "1rem",
                padding: "0.5rem 1rem",
                borderRadius: 6,
                border: "1px solid #ccc",
                background: "transparent",
                cursor: "pointer",
              }}
            >
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
