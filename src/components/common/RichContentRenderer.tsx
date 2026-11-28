import React, { useMemo } from 'react';
import { useRouter } from '@/context/RouterContext';
import { DynamicFormRenderer } from '@/components/common/DynamicFormRenderer';
import {
  containsHtmlMarkup,
  sanitizeRichHtml,
} from '@/utils/sanitizeRichHtml';

interface RichContentRendererProps {
  content: string;
  className?: string;
  preparedHtml?: string;
}

const FORM_SHORTCODE_RE = /\[form:([a-zA-Z0-9_-]+)\]/g;

export const RichContentRenderer: React.FC<RichContentRendererProps> = ({
  content,
  className = '',
  preparedHtml,
}) => {
  const { navigate } = useRouter();
  const source = preparedHtml !== undefined ? preparedHtml : content;
  const hasShortcode = /\[form:([a-zA-Z0-9_-]+)\]/.test(source);

  const sanitized = useMemo(() => {
    if (preparedHtml !== undefined) return preparedHtml;
    if (!containsHtmlMarkup(content)) return null;
    return sanitizeRichHtml(content);
  }, [content, preparedHtml]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement)?.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (href.startsWith('/') && anchor.getAttribute('target') !== '_blank') {
      e.preventDefault();
      navigate(href);
    }
  };

  if (!content.trim() && !preparedHtml) return null;

  if (hasShortcode) {
    const rawParts = source.split(FORM_SHORTCODE_RE);
    return (
      <div className="space-y-4">
        {rawParts.map((part, idx) => {
          if (idx % 2 === 1) {
            return <DynamicFormRenderer key={`sc-${idx}-${part}`} formSlug={part} compact />;
          }
          if (!part.trim()) return null;
          if (containsHtmlMarkup(part) || preparedHtml !== undefined) {
            return (
              <div
                key={`html-${idx}`}
                onClick={handleClick}
                className={`bl-rich-content text-right ${className}`}
                dangerouslySetInnerHTML={{
                  __html: preparedHtml !== undefined ? part : sanitizeRichHtml(part),
                }}
              />
            );
          }
          return (
            <div
              key={`txt-${idx}`}
              className={`text-xs sm:text-sm text-[#595452] leading-[2] whitespace-pre-line ${className}`}
            >
              {part}
            </div>
          );
        })}
      </div>
    );
  }

  if (sanitized !== null) {
    return (
      <div
        onClick={handleClick}
        className={`bl-rich-content text-right ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    );
  }

  return (
    <div className={`text-xs sm:text-sm text-[#595452] leading-[2] whitespace-pre-line ${className}`}>
      {content}
    </div>
  );
};
