import { devices, expect, test as base } from '@playwright/test';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { MeeplePlacement } from '../src/features/carcassonne/model/geometry';
import type { Feature } from '../src/features/carcassonne/model/types';

type AtlasEntry = { type: string; rot: number; feature: Feature; placement: MeeplePlacement; samples: { inside: boolean; boundary: boolean }[]; mask: string; art: string };
let directory: string, atlas: AtlasEntry[];
base.beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), 'carca-feature-geometry-'));
  const require = createRequire(import.meta.url), viteRequire = createRequire(require.resolve('vite'));
  const esbuild = viteRequire('esbuild') as { buildSync: (options: unknown) => void };
  const entry = path.resolve('e2e/helpers/carcassonne-geometry-atlas.tsx'), bundle = path.join(directory, 'atlas.cjs');
  esbuild.buildSync({ entryPoints: [entry], outfile: bundle, bundle: true, platform: 'node', format: 'cjs', loader: { '.webp': 'dataurl' }, logLevel: 'silent' });
  atlas = JSON.parse(execFileSync('node', [bundle], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));

});
base.afterAll(() => { if (directory) rmSync(directory, { recursive: true, force: true }); });

for (const browserName of ['chromium', 'webkit'] as const) {
  const test = base.extend({ page: async ({ playwright, baseURL }, use) => {
    const browser = await playwright[browserName].launch(browserName === 'webkit' && process.env.WEBKIT_EXECUTABLE_PATH ? { executablePath: process.env.WEBKIT_EXECUTABLE_PATH } : {});
    const context = await browser.newContext({ baseURL, deviceScaleFactor: 1, hasTouch: true, isMobile: true, userAgent: browserName === 'webkit' ? devices['iPhone 13'].userAgent : devices['Pixel 5'].userAgent });
    try { await use(await context.newPage()); } finally { await browser.close(); }
  } });
  test.describe(`${browserName} feature geometry`, () => {
    test('all rotated farms paint their complete interior and exclude other regions', async ({ page }, info) => {
      await page.goto('/');
      const fields = atlas.filter(row => row.feature.kind === 'field');
      const pixels = await page.evaluate(async entries => {
        const canvas = document.createElement('canvas'); canvas.width = 100; canvas.height = 100; const ctx = canvas.getContext('2d')!;
        const rows: { alpha: number[]; center: number }[] = [];
        for (const entry of entries) {
          const url = URL.createObjectURL(new Blob([entry.mask], { type: 'image/svg+xml' }));
          try {
            const img = new Image(); await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('Region SVG did not paint')); img.src = url; });
            ctx.clearRect(0, 0, 100, 100); ctx.drawImage(img, 0, 0); const rgba = ctx.getImageData(0, 0, 100, 100).data, alpha: number[] = [];
            for (let y = 3; y < 98; y += 8) for (let x = 3; x < 98; x += 8) alpha.push(rgba[(y * 100 + x) * 4 + 3]);
            rows.push({ alpha, center: rgba[(Math.floor(entry.placement.y) * 100 + Math.floor(entry.placement.x)) * 4 + 3] });
          } finally { URL.revokeObjectURL(url); }
        }
        return rows;
      }, fields);
      const failures: string[] = [];
      fields.forEach((entry, index) => {
        let sample = 0;
        expect(pixels[index].center, `${entry.type}/${entry.rot}/${entry.feature.id} anchor`).toBeGreaterThan(30);
        for (let y = 3; y < 98; y += 8) for (let x = 3; x < 98; x += 8) {
          const { inside, boundary } = entry.samples[sample];
          const painted = pixels[index].alpha[sample++] > 20;
          if (!boundary && painted !== inside) failures.push(`${entry.type}/${entry.rot}/${entry.feature.id}@${x},${y}`);
        }
      });
      expect(failures).toEqual([]);
      // Review the user's rotated junction and both opposite farms next to the corrected marker.
      const examples = atlas.filter(row => row.feature.kind === 'field' && (row.type === 'L' && row.rot === 1 || row.type === 'W' && row.rot === 0 || row.type === 'F' && row.rot === 0));
      await page.setContent(`<main style="display:grid;grid-template-columns:repeat(3,180px);gap:20px;padding:20px;background:#f7f5ee">${examples.map(row => `<article><p>${row.type} / ${row.rot} / ${row.feature.id}</p>${row.art.replace('width="100" height="100"', 'width="180" height="180"')}</article>`).join('')}</main>`);
      await page.setViewportSize({ width: 640, height: 900 }); await page.screenshot({ path: info.outputPath('feature-atlas.png') });
    });
  });
}
