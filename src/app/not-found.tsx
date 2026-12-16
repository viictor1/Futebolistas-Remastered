import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-24">
      <p className="text-sm font-medium uppercase tracking-wide text-neutral-500">Erro 404</p>
      <h1 className="font-serif text-3xl font-bold">Página não encontrada</h1>
      <p className="text-neutral-700">O endereço pode estar errado, ou a matéria não está mais disponível.</p>
      <Link href="/" className="underline">
        Voltar para a página inicial
      </Link>
    </main>
  );
}
