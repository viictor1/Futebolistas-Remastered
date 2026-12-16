"use client";

import { useState, type ChangeEvent } from "react";

import { Button, Field } from "@/components/ui/form";

const MAX_BYTES = 5 * 1024 * 1024;
const TOO_BIG = "A imagem pode ter no máximo 5 MB.";

/** Upload da capa. A validação de verdade acontece no servidor; aqui só poupamos um envio inútil. */
export function CoverField({ initialUrl }: { initialUrl: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState<string>();
  const [uploading, setUploading] = useState(false);

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError(undefined);
    if (file.size > MAX_BYTES) {
      setError(TOO_BIG);
      input.value = "";
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      // 413 pode vir da própria plataforma, sem corpo JSON.
      const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (response.ok && data.url) setUrl(data.url);
      else setError(response.status === 413 ? TOO_BIG : (data.error ?? "Não foi possível enviar a imagem."));
    } catch {
      setError("Não foi possível enviar a imagem. Confira sua conexão.");
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="coverUrl" value={url} />
      <Field
        label="Imagem de capa"
        htmlFor="cover-file"
        errors={error ? [error] : undefined}
        hint="JPEG, PNG ou WebP, até 5 MB. Os metadados da foto (como localização) são removidos."
      >
        <input
          id="cover-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onChange}
          disabled={uploading}
          className="text-sm"
        />
      </Field>
      {uploading && <p className="text-sm text-neutral-500">Enviando imagem...</p>}
      {url && (
        <div className="flex items-start gap-3">
          {/* <img> simples: next/image adiciona style inline, bloqueado pela CSP. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Capa atual" className="h-28 w-44 rounded border border-neutral-200 object-cover" />
          <Button type="button" variant="secondary" onClick={() => setUrl("")}>
            Remover capa
          </Button>
        </div>
      )}
    </div>
  );
}
