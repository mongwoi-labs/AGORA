// Render the canonical web vector at each platform size, including legacy Windows DIBs.
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { Data } from 'resedit';
import assert from 'node:assert/strict';

const svg = readFileSync('../public/brand/logo-secondary.svg', 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage();
async function render(size, mac = false) {
  const side = mac ? Math.round(size * 0.82) : size;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    '<body style="margin:0;display:grid;place-items:center;height:100vh">' +
      svg.replace('<svg ', '<svg width="' + side + '" height="' + side + '" ') +
      '</body>',
  );
  return page.screenshot({ omitBackground: true });
}
async function bitmap(size, png) {
  const pixels = await page.evaluate(
    async ([size, source]) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + source;
      await img.decode();
      const ctx = new OffscreenCanvas(size, size).getContext('2d');
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(0, 0, size, size).data];
    },
    [size, png.toString('base64')],
  );
  const stride = Math.ceil(size / 32) * 4;
  const out = Buffer.alloc(40 + size * size * 4 + stride * size);
  out.writeUInt32LE(40);
  out.writeUInt32LE(size, 4);
  out.writeUInt32LE(size * 2, 8);
  out.writeUInt16LE(1, 12);
  out.writeUInt16LE(32, 14);
  out.writeUInt32LE(size * size * 4, 20);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const p = ((size - 1 - y) * size + x) * 4;
      const i = 40 + (y * size + x) * 4;
      out[i] = pixels[p + 2];
      out[i + 1] = pixels[p + 1];
      out[i + 2] = pixels[p];
      out[i + 3] = pixels[p + 3];
      if (!out[i + 3]) out[40 + size * size * 4 + stride * y + (x >> 3)] |= 128 >> (x % 8);
    }
  return Data.IconItem.from(size, size, out);
}
function chunk(type, data) {
  const header = Buffer.alloc(8);
  header.write(type);
  header.writeUInt32BE(data.length + 8, 4);
  return Buffer.concat([header, data]);
}
try {
  const ico = new Data.IconFile();
  for (const size of [16, 24, 32, 48, 64, 128, 256]) {
    const png = await render(size);
    const data =
      size === 256 ? Data.RawIconItem.from(png, size, size, 32) : await bitmap(size, png);
    ico.icons.push({ width: size, height: size, bitCount: 32, planes: 1, data });
  }
  const file = Buffer.from(ico.generate());
  assert.equal(Data.IconFile.from(file).icons.length, 7);
  writeFileSync('artwork/agora.ico', file);
  const formats = {
    icp4: 16,
    icp5: 32,
    icp6: 64,
    ic07: 128,
    ic08: 256,
    ic09: 512,
    ic10: 1024,
    ic11: 32,
    ic12: 64,
    ic13: 256,
    ic14: 512,
  };
  const images = [];
  for (const [type, size] of Object.entries(formats))
    images.push(chunk(type, await render(size, true)));
  writeFileSync('artwork/agora.icns', chunk('icns', Buffer.concat(images)));
} finally {
  await browser.close();
}
