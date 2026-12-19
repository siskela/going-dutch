// Renders hapjes/public/favicon.svg to PNG app icons using the preinstalled Playwright Chromium.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const svg = fs.readFileSync(path.join(__dirname, '../hapjes/public/favicon.svg'), 'utf8');
  const b = await chromium.launch();
  for (const size of [192, 512]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `).replace('rx="22"', 'rx="0"')}</body></html>`);
    await p.screenshot({ path: path.join(__dirname, `../hapjes/public/icon-${size}.png`) });
  }
  await b.close();
})();
