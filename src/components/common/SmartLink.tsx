import React from 'react';
import { useRouter } from '@/context/RouterContext';
import { isNonSpaProtocolUrl, resolveLinkProps } from '@/utils/links';

interface SmartLinkProps {
  to?: string;
  openInNewTab?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  title?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  children: React.ReactNode;
}

export const SmartLink: React.FC<SmartLinkProps> = ({
  to,
  openInNewTab = false,
  className,
  style,
  ariaLabel,
  title,
  onClick,
  children,
}) => {
  const { navigate } = useRouter();
  const resolved = resolveLinkProps(to, openInNewTab);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (resolved.href === '#') {
      e.preventDefault();
      return;
    }
    if (
      resolved.opensNewTab ||
      isNonSpaProtocolUrl(resolved.href) ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    navigate(resolved.href);
  };

  return (
    <a
      href={resolved.href}
      target={resolved.target}
      rel={resolved.rel}
      className={className}
      style={style}
      aria-label={ariaLabel}
      title={title}
      onClick={handleClick}
    >
      {children}
    </a>
  );
};
