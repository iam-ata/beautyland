export const isUnsafeUrl = (url?: string): boolean => {
  if (!url) return false;
  return /^(javascript:|data:|vbscript:)/i.test(url.replace(/\s+/g, ''));
};

export const isExternalHttpUrl = (url?: string): boolean => {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
};

export const isNonSpaProtocolUrl = (url?: string): boolean => {
  if (!url) return false;
  return /^(mailto:|tel:|sms:)/i.test(url.trim());
};

export interface ResolvedLinkProps {
  href: string;
  target?: '_blank';
  rel?: string;
  isExternal: boolean;
  opensNewTab: boolean;
}

export const resolveLinkProps = (
  rawUrl?: string,
  openInNewTab?: boolean
): ResolvedLinkProps => {
  const cleaned = (rawUrl || '').trim();
  const href = !cleaned || isUnsafeUrl(cleaned) ? '#' : cleaned;
  const isExternal = isExternalHttpUrl(href);
  const opensNewTab = Boolean(openInNewTab) || isExternal;
  return {
    href,
    target: opensNewTab ? '_blank' : undefined,
    rel: opensNewTab ? 'noopener noreferrer' : undefined,
    isExternal,
    opensNewTab,
  };
};


export function getHostedMediaUrl(value?: string) {
  const url = value?.trim() || '';
  return (isExternalHttpUrl(url) || (url.startsWith('/') && !/^(?:\/\/|\/\\)/.test(url))) ? url : '';
}
