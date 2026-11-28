import { CtaBoxTone } from '@/types';

const ALLOWED_TAGS = new Set([
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'P',
  'BR',
  'HR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'DEL',
  'MARK',
  'SPAN',
  'DIV',
  'SECTION',
  'BLOCKQUOTE',
  'UL',
  'OL',
  'LI',
  'A',
  'IMG',
  'FIGURE',
  'FIGCAPTION',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TH',
  'TD',
  'CODE',
  'PRE',
]);

const STRIP_COMPLETELY = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'FORM',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'BUTTON',
  'LINK',
  'META',
  'BASE',
  'SVG',
  'MATH',
]);

const ALLOWED_ATTRS = new Set([
  'class',
  'id',
  'href',
  'target',
  'rel',
  'src',
  'alt',
  'title',
  'dir',
  'style',
  'data-cta-box',
  'data-cta-tone',
]);

const SAFE_URL_REGEX = /^(?:https?:\/\/|\/|#|mailto:|tel:|data:image\/)/i;
const SAFE_STYLE_PROPS = new Set([
  'font-size',
  'color',
  'background-color',
  'text-align',
  'font-weight',
]);

function filterStyleAttr(raw: string): string {
  return raw
    .split(';')
    .map((rule) => rule.trim())
    .filter(Boolean)
    .map((rule) => {
      const idx = rule.indexOf(':');
      if (idx === -1) return '';
      const prop = rule.slice(0, idx).trim().toLowerCase();
      const val = rule.slice(idx + 1).trim();
      if (!SAFE_STYLE_PROPS.has(prop)) return '';
      if (/expression|url\(|javascript:/i.test(val)) return '';
      return `${prop}: ${val}`;
    })
    .filter(Boolean)
    .join('; ');
}

export function sanitizeRichHtml(input: string): string {
  if (!input || !input.trim()) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return input;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(input, 'text/html');

  const walkAndClean = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toUpperCase();
        if (STRIP_COMPLETELY.has(tag)) {
          el.remove();
          continue;
        }
        if (!ALLOWED_TAGS.has(tag)) {
          const frag = doc.createDocumentFragment();
          while (el.firstChild) frag.appendChild(el.firstChild);
          el.replaceWith(frag);
          walkAndClean(node);
          continue;
        }

        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || !ALLOWED_ATTRS.has(name)) {
            el.removeAttribute(attr.name);
            continue;
          }
          if ((name === 'href' || name === 'src') && !SAFE_URL_REGEX.test(attr.value.trim())) {
            el.removeAttribute(attr.name);
          } else if (name === 'style') {
            const safeStyle = filterStyleAttr(attr.value);
            if (safeStyle) el.setAttribute('style', safeStyle);
            else el.removeAttribute('style');
          }
        }

        if (tag === 'A' && el.getAttribute('target') === '_blank') {
          const existingRel = el.getAttribute('rel') || '';
          const parts = new Set(existingRel.split(/\s+/).filter(Boolean));
          parts.add('noopener');
          parts.add('noreferrer');
          el.setAttribute('rel', Array.from(parts).join(' '));
        }

        walkAndClean(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    }
  };

  walkAndClean(doc.body);
  return doc.body.innerHTML;
}

export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function containsHtmlMarkup(text: string): boolean {
  return /<(?:p|h[1-6]|div|ul|ol|li|strong|b|em|i|u|a|blockquote|img|br|hr|table|span|section)\b[^>]*>/i.test(
    text
  );
}

export function paragraphsToRichHtml(paragraphs: string[] = []): string {
  return paragraphs
    .filter((p) => p.trim().length > 0)
    .map((p) => (containsHtmlMarkup(p) ? p : `<p>${escapeHtmlText(p.trim())}</p>`))
    .join('\n');
}

export function extractParagraphsFromHtml(html: string): string[] {
  if (!html.trim()) return [];
  if (typeof DOMParser === 'undefined') return [html];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks = Array.from(doc.body.querySelectorAll('p, h2, h3, h4, blockquote, li'));
  const lines = blocks
    .map((el) => (el.textContent || '').trim())
    .filter((t) => t.length > 0);
  if (lines.length > 0) return lines;
  const fallback = (doc.body.textContent || '').trim();
  return fallback ? [fallback] : [];
}

export function extractPlainText(html: string): string {
  if (!html) return '';
  if (!containsHtmlMarkup(html) && !html.includes('<')) return html.trim();
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface ExtractedHeading {
  id: string;
  level: 'h2' | 'h3';
  text: string;
}

export function extractHeadingsAndPrepareHtml(html: string): {
  preparedHtml: string;
  headings: ExtractedHeading[];
} {
  const clean = sanitizeRichHtml(html);
  if (!clean || typeof DOMParser === 'undefined') {
    return { preparedHtml: clean, headings: [] };
  }
  const doc = new DOMParser().parseFromString(clean, 'text/html');
  const headings: ExtractedHeading[] = [];
  let idx = 1;
  for (const el of Array.from(doc.body.querySelectorAll('h2, h3'))) {
    const text = (el.textContent || '').trim();
    if (!text) continue;
    const id = el.id || `sec-h-${idx}`;
    el.id = id;
    el.classList.add('scroll-mt-24');
    headings.push({
      id,
      level: el.tagName.toLowerCase() === 'h3' ? 'h3' : 'h2',
      text,
    });
    idx += 1;
  }
  return { preparedHtml: doc.body.innerHTML, headings };
}

export interface CtaBoxBuilderInput {
  tone: CtaBoxTone;
  badge?: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonUrl: string;
  secondaryButtonText?: string;
  secondaryButtonUrl?: string;
}

export function buildCtaBoxHtml(input: CtaBoxBuilderInput): string {
  const safeTone: CtaBoxTone =
    input.tone === 'emerald' || input.tone === 'warm' || input.tone === 'dark'
      ? input.tone
      : 'brand';
  const badgeHtml = input.badge?.trim()
    ? `<span class="bl-cta-badge">${escapeHtmlText(input.badge.trim())}</span>`
    : '';
  const secondaryHtml =
    input.secondaryButtonText?.trim() && input.secondaryButtonUrl?.trim()
      ? `<a class="bl-cta-btn bl-cta-btn-secondary" href="${escapeHtmlText(
          input.secondaryButtonUrl.trim()
        )}">${escapeHtmlText(input.secondaryButtonText.trim())}</a>`
      : '';

  return `<div class="bl-cta-box bl-cta-${safeTone}" data-cta-box="true" data-cta-tone="${safeTone}">
  ${badgeHtml}
  <p class="bl-cta-title">${escapeHtmlText(input.title.trim() || 'فراخوان اقدام')}</p>
  ${
    input.subtitle.trim()
      ? `<p class="bl-cta-subtitle">${escapeHtmlText(input.subtitle.trim())}</p>`
      : ''
  }
  <div class="bl-cta-actions">
    <a class="bl-cta-btn bl-cta-btn-primary" href="${escapeHtmlText(
      input.buttonUrl.trim() || '/shop'
    )}">${escapeHtmlText(input.buttonText.trim() || 'مشاهده محصولات')}</a>
    ${secondaryHtml}
  </div>
</div><p><br></p>`;
}
