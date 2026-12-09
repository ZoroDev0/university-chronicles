"use client";

import { memo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-lg border border-border-hairline bg-recessed">
      <div className="flex items-center justify-between border-b border-border-hairline px-3 py-1.5">
        <span className="font-mono text-[11px] text-fg-muted">{language || "text"}</span>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-fg-muted hover:bg-sunken hover:text-fg-primary"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[12.5px] leading-relaxed text-fg-primary">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function MarkdownImpl({ children }: { children: string }) {
  return (
    <div className="prose-chat">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Raw HTML is never rendered (react-markdown escapes it by default); links open safely.
          a: ({ href, children: c }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">
              {c}
            </a>
          ),
          pre: ({ children: c }) => <>{c}</>,
          code: ({ className, children: c }) => {
            const match = /language-(\w+)/.exec(className || "");
            const text = String(c ?? "").replace(/\n$/, "");
            if (match || text.includes("\n")) return <CodeBlock language={match?.[1] ?? ""} code={text} />;
            return <code>{c}</code>;
          },
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

export const Markdown = memo(MarkdownImpl);
