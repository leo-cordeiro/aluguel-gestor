// Peças de formulário compartilhadas pelos fluxos (Contratos, Cadastros, Manutenções).
import type { ReactNode } from "react";
import { ToneIcon } from "@/components/rental-ui";
import { cn } from "@/lib/utils";

export function NativeSelect({
  value,
  onChange,
  children,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  label: string;
}) {
  return (
    <select
      className="native-select"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {children}
    </select>
  );
}

export function FormField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

export function Notes({ items, tone }: { items: string[]; tone: "danger" | "warning" | "info" }) {
  if (items.length === 0) return null;
  return (
    <ul
      className={cn("rule-notes", `rule-notes-${tone}`)}
      role={tone === "danger" ? "alert" : undefined}
    >
      {items.map((t) => (
        <li key={t}>
          <ToneIcon tone={tone} />
          {t}
        </li>
      ))}
    </ul>
  );
}
