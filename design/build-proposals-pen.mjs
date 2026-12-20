#!/usr/bin/env node
// Builds the three Healing Drops proposal canvases (.pen, pen.dev schema v2.28).
//   node design/build-proposals-pen.mjs            -> writes design/0*.pen
//   node design/build-proposals-pen.mjs --render   -> also exports every board to design/renders/*.png
//   node design/build-proposals-pen.mjs --render --only=02   -> one proposal
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build as p01 } from './scripts/p01-apothecary-daylight.mjs';
import { build as p02 } from './scripts/p02-botanical-atelier.mjs';
import { build as p03 } from './scripts/p03-living-sketchbook.mjs';
import { build as p04 } from './scripts/p04-pouring-spots.mjs';
import { build as p05 } from './scripts/p05-about-and-video.mjs';
import { build as p06 } from './scripts/p06-hero-stories-treatments.mjs';
import { build as p07 } from './scripts/p07-healing-stories.mjs';
import { build as p08 } from './scripts/p08-stories-sketchbook-v2.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').split('=')[1];
const boardFilter = (args.find((a) => a.startsWith('--boards=')) || '').split('=')[1];

const proposals = [
  ['01', '01-apothecary-daylight', p01],
  ['02', '02-botanical-atelier', p02],
  ['03', '03-living-sketchbook', p03],
  ['04', '04-pouring-diagram-spots', p04],
  ['05', '05-about-and-video-proposals', p05],
  ['06', '06-hero-stories-and-treatments-proposals', p06],
  ['07', '07-healing-stories-proposals', p07],
  ['08', '08-stories-sketchbook-v2', p08],
];

for (const [code, slug, build] of proposals) {
  if (only && only !== code) continue;
  const { doc, renders } = build();
  const ids = new Set();
  const walk = (n) => {
    if (ids.has(n.id)) throw new Error(`${slug}: duplicate id ${n.id}`);
    ids.add(n.id);
    (n.children || []).forEach(walk);
  };
  doc.children.forEach(walk);
  const out = path.join(DIR, `${slug}.pen`);
  fs.writeFileSync(out, JSON.stringify(doc, null, 2) + '\n');
  console.log(`wrote ${path.relative(process.cwd(), out)}  nodes=${ids.size}  boards=${renders.length}`);

  if (args.includes('--render')) {
    for (const nodeId of renders) {
      const boardCode = nodeId.split('-').pop();
      if (boardFilter && !boardFilter.split(',').includes(boardCode)) continue;
      const png = path.join(DIR, 'renders', `${code}-board-${boardCode}.png`);
      const res = execFileSync(path.join(DIR, 'scripts', 'render.sh'), [out, nodeId, png, '1'], { encoding: 'utf8' });
      process.stdout.write(res);
    }
  }
}
