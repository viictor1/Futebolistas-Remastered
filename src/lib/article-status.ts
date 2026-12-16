export type ArticleStatusValue = "rascunho" | "publicada";

export type DisplayStatus =
  | { kind: "rascunho"; label: "Rascunho" }
  | { kind: "publicada"; label: "Publicada" }
  | { kind: "agendada"; label: "Agendada" };

/** Matéria publicada com data no futuro aparece como "Agendada" no painel. */
export function articleDisplayStatus(
  status: ArticleStatusValue,
  publishedAt: Date | null,
  now = new Date(),
): DisplayStatus {
  if (status === "rascunho") return { kind: "rascunho", label: "Rascunho" };
  if (publishedAt && publishedAt.getTime() > now.getTime()) return { kind: "agendada", label: "Agendada" };
  return { kind: "publicada", label: "Publicada" };
}
