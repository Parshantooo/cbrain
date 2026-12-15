import ReactMarkdown from 'react-markdown';

// No rehype-raw: raw HTML in model output is shown as text, never rendered (XSS protection).
export default function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:border-b [&_h3]:border-slate-100 [&_h3]:pb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_h3]:uppercase [&_h3]:tracking-wide [&_h3]:text-slate-500 [&_h3:first-child]:mt-0 [&_li]:ml-4 [&_ol]:list-decimal [&_strong]:text-slate-900 [&_table]:text-xs [&_td]:border [&_td]:px-1 [&_th]:border [&_th]:px-1 [&_ul]:list-disc">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">{children}</a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
