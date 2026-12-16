"use client";

import { useActionState, useState, type ReactNode } from "react";

import { Button, Field, FormMessage, Input, Select, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/server/actions/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export type ArticleFormValues = {
  id?: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  sectionId: string;
  coverUrl: string;
  /** Valor de datetime-local, no horário de Brasília. */
  publishedAt: string;
};

export function ArticleForm({
  action,
  previewAction,
  sections,
  initial,
  submitLabel,
  coverField,
}: {
  action: Action;
  previewAction: Action;
  sections: { id: string; name: string }[];
  initial?: ArticleFormValues;
  submitLabel: string;
  /** Campo de capa (upload), injetado pela página para manter este formulário sem lógica de upload. */
  coverField?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  const [body, setBody] = useState(initial?.body ?? "");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [preview, setPreview] = useState<{ html?: string; error?: string; loading: boolean }>({
    loading: false,
  });

  async function showPreview() {
    setTab("preview");
    setPreview({ loading: true });
    const data = new FormData();
    data.set("body", body);
    const result = await previewAction(undefined, data);
    setPreview(
      result?.ok
        ? { html: result.html ?? "", loading: false }
        : { error: result?.error ?? "Não foi possível pré-visualizar.", loading: false },
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
      {state?.ok && state.message && <FormMessage tone="success">{state.message}</FormMessage>}
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}

      <Field label="Título" htmlFor="title" errors={errors?.title}>
        <Input id="title" name="title" required maxLength={200} defaultValue={initial?.title} aria-invalid={!!errors?.title} />
      </Field>

      <Field
        label="Slug"
        htmlFor="slug"
        errors={errors?.slug}
        hint="Parte do endereço: /materias/slug. Deixe vazio para gerar a partir do título."
      >
        <Input id="slug" name="slug" maxLength={120} defaultValue={initial?.slug} aria-invalid={!!errors?.slug} />
      </Field>

      <Field label="Resumo" htmlFor="summary" errors={errors?.summary}>
        <Textarea
          id="summary"
          name="summary"
          required
          rows={3}
          maxLength={500}
          defaultValue={initial?.summary}
          aria-invalid={!!errors?.summary}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Seção" htmlFor="sectionId" errors={errors?.sectionId}>
          <Select
            id="sectionId"
            name="sectionId"
            required
            defaultValue={initial?.sectionId ?? ""}
            aria-invalid={!!errors?.sectionId}
          >
            <option value="" disabled>
              Escolha uma seção
            </option>
            {sections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Data de publicação (horário de Brasília)"
          htmlFor="publishedAt"
          errors={errors?.publishedAt}
          hint="Opcional. Uma data no futuro agenda a publicação."
        >
          <Input
            id="publishedAt"
            name="publishedAt"
            type="datetime-local"
            defaultValue={initial?.publishedAt}
            aria-invalid={!!errors?.publishedAt}
          />
        </Field>
      </div>

      {coverField ?? <input type="hidden" name="coverUrl" value={initial?.coverUrl ?? ""} />}
      {errors?.coverUrl?.map((error) => (
        <p key={error} className="text-sm text-red-700">
          {error}
        </p>
      ))}

      <div className="flex flex-col gap-2">
        <div role="tablist" aria-label="Corpo da matéria" className="flex gap-2 border-b border-neutral-200">
          <TabButton selected={tab === "write"} onClick={() => setTab("write")}>
            Escrever
          </TabButton>
          <TabButton selected={tab === "preview"} onClick={showPreview}>
            Pré-visualizar
          </TabButton>
        </div>

        <div hidden={tab !== "write"}>
          <Field label="Corpo (Markdown)" htmlFor="body" errors={errors?.body}>
            <Textarea
              id="body"
              name="body"
              rows={18}
              maxLength={100_000}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              className="font-mono text-sm"
              aria-invalid={!!errors?.body}
            />
          </Field>
        </div>

        {tab === "preview" && (
          <div role="tabpanel" aria-label="Pré-visualização" className="min-h-40 rounded border border-neutral-200 bg-white p-4">
            {preview.loading && <p className="text-sm text-neutral-500">Carregando pré-visualização...</p>}
            {preview.error && <FormMessage tone="error">{preview.error}</FormMessage>}
            {preview.html !== undefined && (
              // HTML já sanitizado no servidor pelo mesmo renderizador das páginas públicas.
              <div className="article-body" dangerouslySetInnerHTML={{ __html: preview.html }} />
            )}
          </div>
        )}
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function TabButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={`-mb-px border-b-2 px-3 py-2 text-sm ${selected ? "border-neutral-900 font-medium" : "border-transparent text-neutral-600"}`}
    >
      {children}
    </button>
  );
}
