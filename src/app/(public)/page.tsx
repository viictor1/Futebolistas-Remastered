import Link from "next/link";

export default function HomePage() {
  return (
    <header className="border-b border-neutral-200 px-4 py-4">
      <Link href="/" className="font-serif text-2xl font-bold">
        Futebolistas
      </Link>
    </header>
  );
}
