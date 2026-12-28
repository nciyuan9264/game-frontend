import { useId, useState } from 'react';
import { Home } from 'lucide-react';
import { playProperty, propertyArtwork } from './play-properties';
import styles from './play.module.css';
export function PlayArtwork({ value, small = false }: { value: number; small?: boolean }) {
  const art = propertyArtwork(value), id = useId().replace(/:/g, '');
  const [loaded, setLoaded] = useState<string>(), [failed, setFailed] = useState<string>();
  const ready = loaded === art.url;
  return <div className={`${styles.artwork} ${small ? styles.smallArtwork : ''}`} data-fs-artwork={value} data-art-ready={ready}>
    <svg viewBox="0 0 512 512" aria-hidden="true"><defs><clipPath id={id}><rect width="512" height={512 * (1 - art.trimBottom)} /></clipPath></defs>
      <image key={art.url} href={art.url} x={-(art.slot % art.cols) * 512} y={-(Math.floor(art.slot / art.cols) + art.shiftY) * 512}
        width={art.cols * 512} height={art.rows * 512} clipPath={`url(#${id})`} onLoad={() => setLoaded(art.url)} onError={() => setFailed(art.url)} /></svg>
    {!ready && <span className={styles.artPlaceholder}><Home size={small ? 18 : 42} />{!small && <small>{failed === art.url ? `${playProperty(value).name} · 插画暂未载入` : '房产插画载入中'}</small>}</span>}
  </div>;
}
