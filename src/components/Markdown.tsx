import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// No rehype-raw: raw HTML in model output is shown as text, never rendered (XSS protection).
export default function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:border-b [&_h3]:border-slate-100 [&_h3]:pb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_h3]:uppercase [&_h3]:tracking-wide [&_h3]:text-slate-500 [&_h3:first-child]:mt-0 [&_li]:ml-4 [&_ol]:list-decimal [&_strong]:text-slate-900 [&_ul]:list-disc">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-right text-xs">{children}</table></div>
          ),
          th: ({ children }) => <th className="bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 first:text-left">{children}</th>,
          td: ({ children }) => <td className="border-t border-slate-100 px-2.5 py-1.5 font-mono text-slate-800 first:text-left first:font-sans">{children}</td>,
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
