import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 bg-paper px-4 py-24 text-ink">
      <p className="font-sans text-sm font-medium uppercase tracking-wide text-accent">Erro 404</p>
      <h1 className="font-serif text-3xl font-semibold">Página não encontrada</h1>
      <p className="font-sans text-muted">O endereço pode estar errado, ou a matéria não está mais disponível.</p>
      <Link href="/" className="font-sans text-accent underline underline-offset-2">
        Voltar para a página inicial
      </Link>
    </main>
  );
}
