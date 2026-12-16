"use client";

import { useActionState } from "react";

import { Button, Field, FormMessage, Input, Textarea } from "@/components/ui/form";
import type { ActionState } from "@/server/actions/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export type SectionFormValues = { id?: string; name: string; slug: string; description: string };

export function SectionForm({
  action,
  initial,
  submitLabel,
}: {
  action: Action;
  initial?: SectionFormValues;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
      {state?.ok && state.message && <FormMessage tone="success">{state.message}</FormMessage>}
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}

      <Field label="Nome" htmlFor="name" errors={errors?.name}>
        <Input id="name" name="name" required maxLength={80} defaultValue={initial?.name} aria-invalid={!!errors?.name} />
      </Field>
      <Field
        label="Slug"
        htmlFor="slug"
        errors={errors?.slug}
        hint="Parte do endereço: /secoes/slug. Deixe vazio para gerar a partir do nome."
      >
        <Input id="slug" name="slug" maxLength={120} defaultValue={initial?.slug} aria-invalid={!!errors?.slug} />
      </Field>
      <Field label="Descrição" htmlFor="description" errors={errors?.description}>
        <Textarea
          id="description"
          name="description"
          rows={3}
          maxLength={500}
          defaultValue={initial?.description}
          aria-invalid={!!errors?.description}
        />
      </Field>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
