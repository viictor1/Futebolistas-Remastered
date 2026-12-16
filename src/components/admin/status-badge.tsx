import type { DisplayStatus } from "@/lib/article-status";

const styles: Record<DisplayStatus["kind"], string> = {
  rascunho: "bg-neutral-100 text-neutral-700 ring-neutral-300",
  publicada: "bg-green-50 text-green-800 ring-green-300",
  agendada: "bg-amber-50 text-amber-800 ring-amber-300",
};

export function StatusBadge({ status }: { status: DisplayStatus }) {
  return (
    <span className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status.kind]}`}>
      {status.label}
    </span>
  );
}
