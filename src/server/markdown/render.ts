import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

/** Depois da sanitização: links abertos para fora não passam autoridade nem `window.opener`. */
function rehypeSafeLinks() {
  const visit = (node: HastNode) => {
    if (node.type === "element" && node.tagName === "a" && node.properties) {
      node.properties.rel = ["nofollow", "noopener", "noreferrer"];
    }
    node.children?.forEach(visit);
  };
  return (tree: HastNode) => visit(tree);
}

/**
 * Markdown -> HTML seguro. O HTML cru do Markdown é descartado (remark-rehype sem
 * `allowDangerousHtml`) e o resultado passa pelo rehype-sanitize com o schema padrão do GitHub,
 * que só aceita tags e protocolos de URL conhecidos.
 */
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: false })
  .use(rehypeSanitize, defaultSchema)
  .use(rehypeSafeLinks)
  .use(rehypeStringify);

export async function renderMarkdown(markdown: string): Promise<string> {
  return String(await processor.process(markdown));
}
