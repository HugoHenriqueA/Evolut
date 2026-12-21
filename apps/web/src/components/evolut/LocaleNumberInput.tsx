"use client";

import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "min" | "max" | "step"> & {
  value: string | number;
  onValueChange: (value: string) => void;
  decimals?: number;
  fixedDecimals?: boolean;
  acceptCentimeters?: boolean;
  min?: number;
  max?: number;
};

export function normalizeLocaleNumber(text: string, decimals: number) {
  const raw = text.replace(/\s/g, "");
  if (raw === "") return "";
  let normalized = raw;
  if (raw.includes(",")) {
    normalized = raw.replaceAll(".", "").replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(raw)) {
    normalized = raw.replaceAll(".", "");
  }
  if (normalized.startsWith(".")) normalized = "0" + normalized;
  const pattern = decimals > 0 ? new RegExp("^\\d+(?:\\.\\d{0," + decimals + "})?$") : /^\d+$/;
  return pattern.test(normalized) ? normalized : null;
}

function formatDraft(value: string) {
  const [whole, fraction] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return fraction === undefined ? grouped : grouped + "," + fraction;
}

export default function LocaleNumberInput({
  value, onValueChange, decimals = 1, fixedDecimals = false, acceptCentimeters = false,
  min = 0, max = 10000, onFocus, onBlur, ...props
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const cursor = useRef<number | null>(null);
  const formatted = draft ?? (value === "" || !Number.isFinite(Number(value)) ? "" :
    new Intl.NumberFormat("pt-BR", {
      useGrouping: "always",
      minimumFractionDigits: fixedDecimals ? decimals : 0,
      maximumFractionDigits: decimals,
    }).format(Number(value)));

  useLayoutEffect(() => {
    if (cursor.current === null) return;
    field.current?.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  });

  return (
    <input
      {...props}
      ref={field}
      type="text"
      inputMode={decimals ? "decimal" : "numeric"}
      value={formatted}
      onFocus={(event) => {
        const input = event.currentTarget;
        requestAnimationFrame(() => { if (document.activeElement === input) input.select(); });
        onFocus?.(event);
      }}
      onChange={(event) => {
        const input = event.currentTarget;
        const position = input.selectionStart ?? input.value.length;
        const inserted = (event.nativeEvent as InputEvent).data;
        const raw = inserted === "." && decimals > 0
          ? input.value.slice(0, position - 1) + "," + input.value.slice(position)
          : input.value;
        const groupedEdit = (event.nativeEvent as InputEvent).inputType !== "insertFromPaste" &&
          /^\d{1,3}(?:\.\d{3})+$/.test(formatted) && !raw.includes(",") && inserted !== ".";
        const centimeters = acceptCentimeters && /^\d{2,4}$/.test(raw.trim());
        let next = centimeters
          ? String(Number(raw) / 100)
          : normalizeLocaleNumber(groupedEdit ? raw.replaceAll(".", "") : raw, decimals);
        const digitOnlyWeight = fixedDecimals && decimals === 1 && max === 1000 && position === raw.length &&
          (event.nativeEvent as InputEvent).inputType === "insertText" && /^\d{4}$/.test(raw) && Number(raw) > max;
        if (digitOnlyWeight) next = raw.slice(0, -1) + "." + raw.slice(-1);
        if (next === null || Number(next) > max) return;
        // Two digits can be the start of a three-digit height, such as 177.
        const text = centimeters && raw.trim().length === 2
          ? raw.trim()
          : formatDraft(centimeters ? Number(next).toFixed(decimals) : next);
        const before = raw.slice(0, position).replaceAll(".", "").length;
        let caret = 0;
        let seen = 0;
        while (caret < text.length && seen < before) {
          if (text[caret] !== ".") seen++;
          caret++;
        }
        cursor.current = digitOnlyWeight || (centimeters && position === input.value.length) ? text.length : caret;
        setDraft(text);
        onValueChange(next);
        input.setCustomValidity(next !== "" && Number(next) < min
          ? "Informe um valor entre " + min + " e " + max + "." : "");
      }}
      onBlur={(event) => {
        if (draft === null || event.currentTarget.validity.valid) setDraft(null);
        onBlur?.(event);
      }}
    />
  );
}
