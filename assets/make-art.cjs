const { chromium } = require('playwright');
const fs = require('fs');
// Draws the app icon and splash art into assets/ (run: node assets/make-art.cjs, then npm run app:icons).
const path = require('path');
const OUT = __dirname;
const FONT = path.join(__dirname, '../node_modules/@fontsource/fredoka/files/fredoka-latin-700-normal.woff2');
const font = fs.readFileSync(FONT).toString('base64');

// sunflower centred at (cx, cy), scale s (petal ring radius ~ 150*s)
function flower(cx, cy, s) {
  let p = '';
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360;
    p += `<ellipse cx="0" cy="-118" rx="34" ry="78" fill="${i % 2 ? '#ffc21a' : '#ffd84a'}" stroke="#e59e00" stroke-width="4" transform="rotate(${a})"/>`;
  }
  let seeds = '';
  for (let r = 14; r < 78; r += 15) for (let k = 0; k < Math.round(r / 5); k++) {
    const a = (k / Math.round(r / 5)) * Math.PI * 2 + r;
    seeds += `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="5" fill="#3d2210" opacity="0.55"/>`;
  }
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    ${p}
    <circle r="86" fill="#7a4520" stroke="#5a3012" stroke-width="6"/>
    <circle r="86" fill="url(#seedShade)"/>
    ${seeds}
    <circle cx="-26" cy="-30" r="18" fill="#fff" opacity="0.18"/>
  </g>`;
}
function stem(x1, y1, x2, y2, w) {
  return `<path d="M${x1} ${y1} C ${x1 + 10} ${(y1 + y2) / 2}, ${x2 - 20} ${(y1 + y2) / 2 + 40}, ${x2} ${y2}" stroke="#3f8f2c" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
}
function leaf(x, y, rot, s) {
  return `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0 C 40 -60, 140 -60, 180 0 C 140 50, 40 50, 0 0 Z" fill="#56b03a" stroke="#3a8a28" stroke-width="5"/>
          <path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M10 0 L 165 0" stroke="#3a8a28" stroke-width="4"/>`;
}
function barn(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <polygon points="-120,0 120,0 120,-130 0,-210 -120,-130" fill="#d8402f" stroke="#8e2418" stroke-width="7" stroke-linejoin="round"/>
    <polygon points="-140,-122 0,-232 140,-122 120,-110 0,-200 -120,-110" fill="#6b3a2a" stroke="#4a2418" stroke-width="5" stroke-linejoin="round"/>
    <rect x="-48" y="-96" width="96" height="96" fill="#fff4e0" stroke="#8e2418" stroke-width="6"/>
    <path d="M-48 -96 L48 0 M48 -96 L-48 0" stroke="#d8402f" stroke-width="10"/>
    <rect x="-24" y="-170" width="48" height="40" fill="#fff4e0" stroke="#8e2418" stroke-width="5"/>
  </g>`;
}
const DEFS = `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc9ff"/><stop offset="1" stop-color="#d4f1ff"/></linearGradient>
  <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd162"/><stop offset="1" stop-color="#6cb848"/></linearGradient>
  <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cbf47"/><stop offset="1" stop-color="#4d9e34"/></linearGradient>
  <radialGradient id="seedShade" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#a0602c"/><stop offset="1" stop-color="#5a3012"/></radialGradient>
  <radialGradient id="sunGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient>
</defs>`;
const BG = `<rect width="1024" height="1024" fill="url(#sky)"/>
  <circle cx="820" cy="210" r="190" fill="url(#sunGlow)"/>
  <ellipse cx="300" cy="190" rx="120" ry="34" fill="#fff" opacity="0.85"/><ellipse cx="360" cy="168" rx="80" ry="34" fill="#fff" opacity="0.85"/>
  <path d="M0 640 C 220 560, 420 560, 640 620 C 820 670, 940 640, 1024 600 L1024 1024 L0 1024 Z" fill="url(#hill1)"/>
  <path d="M0 790 C 260 720, 560 740, 1024 800 L1024 1024 L0 1024 Z" fill="url(#hill2)"/>
  <g opacity="0.25" stroke="#2f7a22" stroke-width="10" stroke-linecap="round">
    <path d="M60 880 L140 860"/><path d="M60 930 L180 905"/><path d="M60 980 L220 950"/>
  </g>`;
// foreground: barn + sunflower kept inside the adaptive-icon safe circle (r ≈ 340 around the centre)
const FG = `${barn(300, 668, 0.95)}
  ${stem(615, 960, 615, 560, 34)}
  ${leaf(613, 800, -150, 0.85)}${leaf(619, 740, -25, 0.8)}
  ${flower(615, 440, 1.32)}`;
const svg = (body, w = 1024, h = 1024) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1024 1024">${DEFS}${body}</svg>`;

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  const shot = async (html, file, w, h, transparent) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><head><style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font})} html,body{margin:0;background:transparent}</style></head><body>${html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, omitBackground: !!transparent });
  };
  await shot(svg(BG + FG), path.join(OUT, 'icon-only.png'), 1024, 1024);
  await shot(svg(BG), path.join(OUT, 'icon-background.png'), 1024, 1024);
  await shot(svg('<g transform="translate(512 540) scale(0.8) translate(-512 -540)">' + FG + '</g>'), path.join(OUT, 'icon-foreground.png'), 1024, 1024, true);
  // splash: green field, the icon art in a rounded tile, the name underneath
  const splash = (bg) => `<div style="width:2732px;height:2732px;background:${bg};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:90px">
    <div style="width:760px;height:760px;border-radius:170px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.25)">${svg(BG + FG).replace('width="1024" height="1024"', 'width="760" height="760"')}</div>
    <div style="font-family:F;font-size:230px;color:#fff;text-shadow:0 10px 0 rgba(0,0,0,.18)">Sunny Acres</div></div>`;
  await shot(splash('#7cc456'), path.join(OUT, 'splash.png'), 2732, 2732);
  await shot(splash('#3f7a2c'), path.join(OUT, 'splash-dark.png'), 2732, 2732);
  // store art: a 512×512 Play icon and the 1024×500 Play feature graphic
  require('fs').mkdirSync(path.join(OUT, 'store'), { recursive: true });
  await shot(svg(BG + FG).replace('width="1024" height="1024"', 'width="512" height="512"'), path.join(OUT, 'store', 'play-icon-512.png'), 512, 512);
  const feature = `<div style="position:relative;width:1024px;height:500px;overflow:hidden">
    <div style="position:absolute;left:0;top:-262px">${svg(BG).replace('width="1024" height="1024"', 'width="1024" height="1024"')}</div>
    <div style="position:absolute;left:560px;top:44px">${svg(FG).replace('width="1024" height="1024"', 'width="500" height="500"')}</div>
    <div style="position:absolute;left:64px;top:150px;font-family:F;color:#fff;text-shadow:0 6px 0 rgba(0,0,0,.2)">
      <div style="font-size:96px;line-height:1">Sunny Acres</div>
      <div style="font-size:38px;margin-top:22px;opacity:.95">Grow · Raise · Bake · Decorate</div></div></div>`;
  await shot(feature, path.join(OUT, 'store', 'feature-graphic-1024x500.png'), 1024, 500);
  await b.close();
})();
