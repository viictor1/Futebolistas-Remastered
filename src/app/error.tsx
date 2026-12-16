"use client";

/** Erro inesperado: mensagem genérica, sem detalhes internos (eles ficam só no log do servidor). */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-24">
      <h1 className="font-serif text-3xl font-bold">Algo deu errado</h1>
      <p className="text-neutral-700">Não foi possível carregar esta página. Tente de novo em instantes.</p>
      <button type="button" onClick={reset} className="underline">
        Tentar de novo
      </button>
    </main>
  );
}
