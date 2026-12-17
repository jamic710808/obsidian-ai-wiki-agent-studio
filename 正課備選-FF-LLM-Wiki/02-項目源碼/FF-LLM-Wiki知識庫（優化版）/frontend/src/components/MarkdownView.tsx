import { ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

export function stripFrontmatter(content: string): string {
  if (!content.startsWith("---\n")) return content;
  const marker = content.indexOf("\n---\n", 4);
  return marker >= 0 ? content.slice(marker + 5).trimStart() : content;
}

export function MarkdownView({ content, className = "", onCitation }: { content: string; className?: string; onCitation?: (index: number) => void }) {
  const prepared = onCitation ? content.replace(/\[(\d{1,2})\]/g, "[$1](#citation-$1)") : content;
  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          a: ({ href, children, ...props }) => {
            const citation = href?.match(/^#citation-(\d+)$/);
            if (citation && onCitation) {
              return (
                <button className="citation-marker" onClick={() => onCitation(Number(citation[1]))} type="button">
                  {children}
                </button>
              );
            }
            const external = href?.startsWith("http");
            return (
              <a {...props} href={href} rel={external ? "noreferrer" : undefined} target={external ? "_blank" : undefined}>
                {children}{external ? <ExternalLink size={12} /> : null}
              </a>
            );
          },
        }}
      >
        {stripFrontmatter(prepared)}
      </ReactMarkdown>
    </div>
  );
}

