"use client";

import { Bell, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function Notifications() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="ev-notifications" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="ev-icon-button ev-bell"
        aria-label="Notificações"
        aria-expanded={open}
        aria-controls="ev-notifications"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={19} aria-hidden="true" />
      </button>
      {open && (
        <section
          id="ev-notifications"
          className="ev-utility-panel"
          aria-labelledby="ev-notifications-title"
        >
          <header>
            <h2 id="ev-notifications-title">Notificações</h2>
            <button
              type="button"
              className="ev-icon-button"
              aria-label="Fechar notificações"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </header>
          <p>Você não tem notificações.</p>
        </section>
      )}
    </div>
  );
}
