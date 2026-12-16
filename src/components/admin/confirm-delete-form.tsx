"use client";

import { useActionState, useState } from "react";

import { Button, FormMessage } from "@/components/ui/form";
import type { ActionState } from "@/server/actions/action-state";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/** Exclusão em dois passos: o botão definitivo só aparece depois de pedir para excluir. */
export function ConfirmDeleteForm({ action, id, itemLabel }: { action: Action; id: string; itemLabel: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <div className="flex flex-col gap-3">
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
      {!confirming ? (
        <div>
          <Button type="button" variant="danger" onClick={() => setConfirming(true)}>
            Excluir
          </Button>
        </div>
      ) : (
        <form action={formAction} className="flex flex-col gap-3 rounded border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-900">Excluir {itemLabel}? Esta ação não pode ser desfeita.</p>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="confirmacao" value="excluir" />
          <div className="flex gap-2">
            <Button type="submit" variant="danger" disabled={pending}>
              Sim, excluir
            </Button>
            <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
