// Prints report/build/chopper_report.html to report/CHOPPER_Report.pdf with headless Microsoft Edge.
//   ml-service/.venv/Scripts/python report/build_docx.py   (writes the HTML)
//   node report/export_pdf.mjs
import { createRequire } from 'module';
import { pathToFileURL, fileURLToPath } from 'url';
import path from 'path';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '..', 'frontend', 'package.json'));
const { chromium } = require('@playwright/test');

const html = path.join(here, 'build', 'chopper_report.html');
const pdf = path.join(here, 'CHOPPER_Report.pdf');
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
await page.goto(pathToFileURL(html).href, { waitUntil: 'load' });
// Word-only marker -> printable contents heading list
await page.evaluate(() => {
  const marker = [...document.querySelectorAll('p')].find((p) => p.textContent.trim() === '[[TOC]]');
  if (!marker) return;
  const box = document.createElement('div');
  box.style.pageBreakBefore = 'always';
  box.innerHTML = '<p style="font-size:24pt;margin:0 0 12pt">Contents</p>';
  for (const h of document.querySelectorAll('h1, h2')) {
    const p = document.createElement('p');
    p.textContent = h.textContent;
    p.style.margin = h.tagName === 'H1' ? '8pt 0 2pt' : '0 0 1pt 18pt';
    p.style.fontWeight = h.tagName === 'H1' ? '600' : '400';
    p.style.fontSize = h.tagName === 'H1' ? '11pt' : '9.5pt';
    box.appendChild(p);
  }
  marker.replaceWith(box);
});
await page.pdf({
  path: pdf, format: 'A4', printBackground: true,
  margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
  displayHeaderFooter: true,
  headerTemplate: '<div style="font-size:7px;color:#888;width:100%;text-align:right;padding-right:20mm">CHOPPER — Second Year (Sem 3), Sprint 2 Class Project</div>',
  footerTemplate: '<div style="font-size:8px;color:#888;width:100%;text-align:center">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
});
await browser.close();
console.log('wrote', pdf);
