import React from "react";
import { useEffect, useId, useState, useRef, type InputHTMLAttributes, type FormEvent } from "react";
import { FORM_INPUT_COPY, formatDateInput, parseDateInput, parseTimeInput } from "../../../reading-core/form-inputs.mjs";

type Locale = "en" | "ru" | "es" | "de";
function temporalError(field: HTMLInputElement, locale: Locale) {
  const kind = field.dataset.dateKind;
  if (!field.value.trim()) return "";
  if (kind === "date" && !parseDateInput(field.value, locale)) return FORM_INPUT_COPY[locale].dateError;
  if (kind === "time" && !parseTimeInput(field.value)) return FORM_INPUT_COPY[locale].timeError;
  return "";
}
export function localizedValidationHandlers(locale: Locale) {
  function clear(event: FormEvent<HTMLElement>, reset = false) {
    for (const field of Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input,select,textarea"))) {
      if (typeof field.setCustomValidity === "function") field.setCustomValidity(reset ? "" : temporalError(field, locale));
    }
  }
  return {
    onInvalidCapture(event: FormEvent<HTMLElement>) {
      const field = event.target as HTMLInputElement;
      if (typeof field.setCustomValidity !== "function") return;
      const dateError = temporalError(field, locale);
      field.setCustomValidity(dateError);
      if (dateError) return;
      const copy = FORM_INPUT_COPY[locale], validity = field.validity;
      if (validity.valid) return;
      field.setCustomValidity(validity.valueMissing ? copy.required : field.type === "email" && validity.typeMismatch ? copy.email : copy.invalid);
    },
    onInputCapture(event: FormEvent<HTMLElement>) { clear(event); },
    onResetCapture(event: FormEvent<HTMLElement>) { clear(event, true); },
  };
}
type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "type" | "onChange"> & {
  value: string;
  type: "date" | "time";
  locale: Locale;
  onValueChange: (iso: string) => void;
};

// Text is controlled by the page locale; callers continue receiving canonical
// dates/times, so incomplete typing cannot become an invalid API filter.
export function LocalizedTemporalInput({ value, type, locale, onValueChange, ...props }: Props) {
  const copy = FORM_INPUT_COPY[locale];
  const display = (iso: string) => type === "date" ? formatDateInput(iso, locale) : iso;
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => display(value));
  const [error, setError] = useState("");
  const errorId = useId();
  useEffect(() => { setText(display(value)); setError(""); inputRef.current?.setCustomValidity(""); }, [value, locale, type]);
  function parse(raw: string) { return type === "date" ? parseDateInput(raw, locale) : parseTimeInput(raw); }
  function commit() {
    if (!text.trim()) { setError(""); inputRef.current?.setCustomValidity(""); onValueChange(""); return; }
    const iso = parse(text);
    if (!iso) { const message = type === "date" ? copy.dateError : copy.timeError; setError(message); inputRef.current?.setCustomValidity(message); return; }
    setText(display(iso)); setError(""); inputRef.current?.setCustomValidity(""); onValueChange(iso);
  }
  return <span className="inline-flex flex-col">
    <input {...props} ref={inputRef} data-date-kind={type} type="text" inputMode="text" lang={locale}
      placeholder={type === "date" ? copy.datePlaceholder : copy.timePlaceholder}
      title={type === "date" ? copy.dateHint : copy.timeHint}
      value={text} aria-invalid={error ? true : undefined}
      aria-describedby={[props["aria-describedby"], error ? errorId : ""].filter(Boolean).join(" ") || undefined}
      onChange={event => {
        const raw = event.target.value; setText(raw); setError("");
        event.currentTarget.setCustomValidity(raw.trim() && !parse(raw) ? (type === "date" ? copy.dateError : copy.timeError) : "");
        if (!raw.trim()) onValueChange("");
        else { const iso = parse(raw); if (iso) onValueChange(iso); }
      }}
      onBlur={event => { commit(); props.onBlur?.(event); }}
      onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); commit(); } props.onKeyDown?.(event); }} />
    {error && <span id={errorId} role="alert" className="mt-1 text-xs text-red-700">{error}</span>}
  </span>;
}
