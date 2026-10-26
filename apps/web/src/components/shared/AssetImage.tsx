import { useState, type ImgHTMLAttributes, type ReactNode } from 'react';

/** Keep the surrounding layout and a relevant symbol when an optional asset fails. */
export function AssetImage({ src, fallback, ...props }: ImgHTMLAttributes<HTMLImageElement> & { fallback: ReactNode }) {
  const [failedSource, setFailedSource] = useState<string>();
  return src && src !== failedSource
    ? <img {...props} key={src} src={src} onError={() => setFailedSource(src)} />
    : <>{fallback}</>;
}
