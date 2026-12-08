type Status = "good" | "warn" | "alert";

const styles: Record<Status, string> = {
  good: "bg-good/15 text-good border-good/40",
  warn: "bg-warn/15 text-warn border-warn/40",
  alert: "bg-alert/15 text-alert border-alert/40",
};

const icons: Record<Status, string> = { good: "●", warn: "▲", alert: "✕" };

/** Traffic-light status that never relies on colour alone — icon + word every time. */
export function StatusChip({ status, label }: { status: Status; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${styles[status]}`}>
      <span aria-hidden>{icons[status]}</span>
      {label}
    </span>
  );
}
