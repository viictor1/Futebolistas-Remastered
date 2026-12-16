import { ArticleList } from "@/components/public/article-card";
import { listLatestPublished } from "@/server/articles/public";

export default async function HomePage() {
  const articles = await listLatestPublished();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-center text-3xl font-bold tracking-wide text-site-text">FEED</h1>
      <ArticleList articles={articles} />
    </div>
  );
}
