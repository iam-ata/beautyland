import React, { useEffect, useState } from 'react';
import { resolveApiAssetUrl } from '@/services/apiClient';
import { getHostedMediaUrl } from '@/utils/links';
import { prefersReducedMotion } from '@/utils/storefrontMotion';

interface OriginalsMediaProps {
  poster: string;
  url?: string;
  type?: 'video' | 'gif';
}

const mediaClass = 'absolute inset-0 block h-full w-full object-cover object-right md:object-[85%_center]';

export const OriginalsMedia: React.FC<OriginalsMediaProps> = ({ poster, url, type }) => {
  const [failed, setFailed] = useState(false);
  const [reduce, setReduce] = useState(prefersReducedMotion);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  const motionSource = !reduce && !failed && type ? getHostedMediaUrl(url) : undefined;
  if (motionSource && type === 'video') {
    return (
      <video
        className={mediaClass}
        src={resolveApiAssetUrl(motionSource)}
        poster={resolveApiAssetUrl(poster)}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      className={mediaClass}
      src={resolveApiAssetUrl(motionSource || poster)}
      alt=""
      loading="lazy"
      onError={motionSource ? () => setFailed(true) : undefined}
    />
  );
};
