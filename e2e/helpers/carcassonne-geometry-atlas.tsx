import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TileArt, FeatureTint, Meeple } from '../../src/features/carcassonne/components/Artwork';
import { TILES, tileFeatures } from '../../src/features/carcassonne/model/catalog';
import { containsFeature, meeplePlacement } from '../../src/features/carcassonne/model/geometry';

const atlas = Object.keys(TILES).flatMap(type => [0, 1, 2, 3].flatMap(rot => {
  const tile = { type, rot, x: 0, y: 0 };
  return tileFeatures(tile).map(feature => {
    const p = meeplePlacement(tile, feature), height = p.size * 49 / 44;
    const tint = <FeatureTint x={0} y={0} width={100} height={100} tile={tile} feature={feature} />;
    const prefix = `${type}${rot}${feature.id.replace(':', '-')}-`;
    const svg = (children: React.ReactNode) => renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">{children}</svg>)
      .replace(/id="([^"]+)"/g, (_, id) => `id="${prefix}${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}${id})`);
    const samples: { inside: boolean; boundary: boolean }[] = [];
    if(feature.kind==='field') for(let y=3;y<98;y+=8)for(let x=3;x<98;x+=8){
      const p={x:x+.5,y:y+.5},inside=containsFeature(tile,feature,p);
      const boundary=[-.8,0,.8].some(dx=>[-.8,0,.8].some(dy=>containsFeature(tile,feature,{x:p.x+dx,y:p.y+dy})!==inside));
      samples.push({inside,boundary});
    }
    return { type, rot, feature, placement: p, samples, mask: svg(tint), art: svg(<><TileArt x={0} y={0} width={100} height={100} type={type} rot={rot} />{tint}<g transform={`translate(${p.x} ${p.y}) rotate(${feature.kind === 'field' ? 90 : 0})`}><Meeple x={-p.size / 2} y={-height / 2} width={p.size} height={height} /></g></>) };
  });
}));
process.stdout.write(JSON.stringify(atlas));
