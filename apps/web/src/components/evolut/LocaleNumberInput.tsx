"use client";

import { useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "min" | "max" | "step"> & {
  value: string | number;
  onValueChange: (value: string) => void;
  decimals?: number;
  min?: number;
  max?: number;
};

function display(value: string | number, decimals: number) {
  if (value === "" || !Number.isFinite(Number(value))) return "";
  return new Intl.NumberFormat("pt-BR", {
    useGrouping: false,
    maximumFractionDigits: decimals,
  }).format(Number(value));
}

export default function LocaleNumberInput({
  value, onValueChange, decimals = 1, min = 0, max = 10000, onFocus, onBlur, ...props
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const valid = (text: string) => {
    if (text === "") return true;
    const number = Number(text.replace(",", "."));
    return Number.isFinite(number) && number >= min && number <= max;
  };
  return (
    <input
      {...props}
      type="text"
      inputMode={decimals ? "decimal" : "numeric"}
      value={draft ?? display(value, decimals)}
      onFocus={(event) => {
        const text = Number(value) === 0 ? "" : display(value, decimals);
        if (draft === null) setDraft(text);
        const input = event.currentTarget;
        requestAnimationFrame(() => input.select());
        onFocus?.(event);
      }}
      onChange={(event) => {
        const text = /^[.,]$/.test(event.target.value) ? `0${event.target.value}` : event.target.value;
        const pattern = decimals ? new RegExp(`^\\d*(?:[.,]\\d{0,${decimals}})?$`) : /^\d*$/;
        if (!pattern.test(text) || Number(text.replace(",", ".")) > max) return;
        setDraft(text);
        const canonical = text.replace(",", ".");
        onValueChange(canonical === "." ? "0." : canonical);
        if (text === "" || valid(text)) {
          event.target.setCustomValidity("");
        } else {
          event.target.setCustomValidity(`Informe um valor entre ${min} e ${max}.`);
        }
      }}
      onBlur={(event) => {
        if (draft === null || valid(draft)) {
          event.currentTarget.setCustomValidity("");
          setDraft(null);
        }
        onBlur?.(event);
      }}
    />
  );
}
