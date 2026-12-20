import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function MarkdownRenderer({
  content,
  className,
  linksActive = true,
}: {
  content: string;
  className?: string;
  linksActive?: boolean;
}) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt }) => src ? (
            <img alt={alt ?? ""} className="h-auto max-w-full rounded-xl" decoding="async" loading="lazy" src={src} />
          ) : null,
          a: ({ href, children }) =>
            linksActive ? (
              <a href={href} rel="noreferrer" target="_blank">
                {children}
              </a>
            ) : (
              <span className="underline decoration-[var(--accent)] underline-offset-2">
                {children}
              </span>
            ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
