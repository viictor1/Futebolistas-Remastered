"use client";

import { useActionState } from "react";

import { Button, FormMessage } from "@/components/ui/form";
import type { ActionState } from "@/server/actions/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function PublishControls({
  id,
  isPublished,
  publishAction,
  unpublishAction,
}: {
  id: string;
  isPublished: boolean;
  publishAction: Action;
  unpublishAction: Action;
}) {
  const [state, formAction, pending] = useActionState(isPublished ? unpublishAction : publishAction, undefined);

  return (
    <div className="flex flex-col gap-2">
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
      {state?.ok && state.message && <FormMessage tone="success">{state.message}</FormMessage>}
      <form action={formAction}>
        <input type="hidden" name="id" value={id} />
        <Button type="submit" variant={isPublished ? "secondary" : "primary"} disabled={pending}>
          {isPublished ? "Despublicar" : "Publicar"}
        </Button>
      </form>
    </div>
  );
}
