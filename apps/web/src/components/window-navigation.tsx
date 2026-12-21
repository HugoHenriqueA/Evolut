"use client";

import { X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentProps, type MouseEventHandler } from "react";

const pendingWindowKey = "evolut:pending-window";

export function CloseButton({ label, onClick, className, disabled }: {
  label: string;
  onClick: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button type="button" aria-label={label} className={className ? "evolut-close " + className : "evolut-close"} onClick={onClick} disabled={disabled}>
      <X size={19} aria-hidden="true" />
    </button>
  );
}

export function WindowLink({ href, target, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: Route }) {
  return (
    <Link {...props} href={target === "_blank" ? { pathname: href, query: { janela: "1" } } : href} target={target} onNavigate={() => {
      try {
        const url = new URL(href, window.location.href);
        if (url.pathname !== window.location.pathname) {
          window.sessionStorage.setItem(pendingWindowKey, url.pathname + url.search);
        }
      } catch {}
    }} />
  );
}

export function WindowClose({ label }: { label: string }) {
  const router = useRouter();
  const fallbackTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(pendingWindowKey) === window.location.pathname + window.location.search) {
        window.history.replaceState({ ...window.history.state, evolutWindow: true }, "");
        window.sessionStorage.removeItem(pendingWindowKey);
      }
    } catch {}
    return () => window.clearTimeout(fallbackTimer.current);
  }, []);

  return (
    <CloseButton label={label} onClick={() => {
      if (new URLSearchParams(window.location.search).get("janela") === "1" && window.history.length === 1) {
        window.close();
        fallbackTimer.current = window.setTimeout(() => router.replace("/"), 100);
      } else if (window.history.state?.evolutWindow && window.history.length > 1) {
        router.back();
      } else {
        router.replace("/");
      }
    }} />
  );
}
