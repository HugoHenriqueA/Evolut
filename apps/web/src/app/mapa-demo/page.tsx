"use client";

import { useEffect, useRef, useState } from "react";

const points = [
  { lat: -23.557, lon: -46.662, segment: 0 },
  { lat: -23.558, lon: -46.66, segment: 0 },
  { lat: -23.56, lon: -46.659, segment: 0 },
  { lat: -23.561, lon: -46.662, segment: 0 },
];

export default function MapDemo() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const latest = useRef(theme);
  latest.current = theme;
  function send() {
    frame.current?.contentWindow?.postMessage(
      { theme: latest.current, points },
      window.location.origin,
    );
  }
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    setTheme(media.matches ? "dark" : "light");
    const ready = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "evolut-map-ready"
      )
        send();
    };
    window.addEventListener("message", ready);
    return () => window.removeEventListener("message", ready);
  }, []);
  useEffect(send, [theme]);
  return (
    <main
      style={{
        maxWidth: 900,
        margin: "30px auto",
        padding: 16,
        color: "#b8f23d",
        background: "#121713",
        borderRadius: 20,
        fontFamily: "system-ui",
      }}
    >
      <p style={{ fontSize: 12, letterSpacing: 2 }}>EVOLUT FIT · HOMOLOGAÇÃO</p>
      <h1 style={{ color: "#f4f6f2", margin: "8px 0" }}>Mapa do percurso</h1>
      <p style={{ color: "#b8c8bb" }}>Percurso ilustrativo para comparar as cores.</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {(["light", "dark"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={theme === t}
            onClick={() => setTheme(t)}
            style={{
              padding: "10px 16px",
              borderRadius: 12,
              border: "1px solid #80947f",
              background: theme === t ? "#b8f23d" : "#26392a",
              color: theme === t ? "#16230e" : "#fff",
            }}
          >
            {t === "light" ? "Tema claro" : "Tema escuro"}
          </button>
        ))}
      </div>
      <iframe
        ref={frame}
        src="/mapa-embed"
        title="Mapa ilustrativo do Evolut"
        onLoad={send}
        style={{ width: "100%", height: "min(65vh, 480px)", border: 0, borderRadius: 16 }}
      />
    </main>
  );
}
