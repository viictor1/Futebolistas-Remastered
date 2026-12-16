import Link from "next/link";

export type SectionListItem = { id: string; name: string; slug: string; description: string };

export function SectionList({ sections }: { sections: SectionListItem[] }) {
  if (sections.length === 0) {
    return <p className="text-neutral-600">Nenhuma seção cadastrada ainda.</p>;
  }
  return (
    <ul className="divide-y divide-neutral-200 rounded border border-neutral-200 bg-white">
      {sections.map((section) => (
        <li key={section.id} className="flex flex-col gap-1 px-4 py-3">
          <Link href={`/admin/secoes/${section.id}`} className="font-medium hover:underline">
            {section.name}
          </Link>
          <span className="text-xs text-neutral-500">/secoes/{section.slug}</span>
          {section.description && <p className="text-sm text-neutral-700">{section.description}</p>}
        </li>
      ))}
    </ul>
  );
}
