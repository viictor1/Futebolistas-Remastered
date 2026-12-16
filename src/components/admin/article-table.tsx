import Link from "next/link";

import { StatusBadge } from "@/components/admin/status-badge";
import type { DisplayStatus } from "@/lib/article-status";

export type ArticleRow = {
  id: string;
  title: string;
  sectionName: string;
  status: DisplayStatus;
  /** Data já formatada para exibição. */
  date: string;
};

export function ArticleTable({ articles }: { articles: ArticleRow[] }) {
  if (articles.length === 0) {
    return <p className="text-neutral-600">Nenhuma matéria encontrada.</p>;
  }
  return (
    <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">Título</th>
            <th scope="col" className="px-4 py-2 font-medium">Seção</th>
            <th scope="col" className="px-4 py-2 font-medium">Status</th>
            <th scope="col" className="px-4 py-2 font-medium">Data</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200">
          {articles.map((article) => (
            <tr key={article.id}>
              <td className="px-4 py-3">
                <Link href={`/admin/materias/${article.id}`} className="font-medium hover:underline">
                  {article.title}
                </Link>
              </td>
              <td className="px-4 py-3 text-neutral-700">{article.sectionName}</td>
              <td className="px-4 py-3">
                <StatusBadge status={article.status} />
              </td>
              <td className="px-4 py-3 text-neutral-600">{article.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
