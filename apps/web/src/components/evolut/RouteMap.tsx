"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { Route } from "lucide-react";
import type { RoutePoint } from "./movement-math";

export default function RouteMap({ points }: { points: RoutePoint[] }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "light" ? "light" : "dark";
  const latest = useRef({ theme, points });
  latest.current = { theme, points };

  function send() {
    frame.current?.contentWindow?.postMessage(latest.current, window.location.origin);
  }
  useEffect(() => {
    const onReady = (event: MessageEvent) => {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "evolut-map-ready"
      )
        send();
    };
    window.addEventListener("message", onReady);
    return () => window.removeEventListener("message", onReady);
  }, []);
  useEffect(send, [theme, points]);

  return (
    <div className={`ev-route-map ${points.length ? "has-route" : ""}`}>
      {points.length ? (
        <iframe
          ref={frame}
          src="/mapa-embed"
          title="Mapa do percurso Evolut"
          onLoad={send}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
        />
      ) : (
        <div className="ev-map-empty">
          <Route size={28} />
          <strong>Seu percurso aparecerá aqui</strong>
          <span>Inicie uma caminhada ou corrida com GPS.</span>
        </div>
      )}
    </div>
  );
}
