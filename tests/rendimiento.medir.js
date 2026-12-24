// Medición de rendimiento (no forma parte de la batería): npx playwright test -c tests/medir.config.js
import { test } from '@playwright/test';
import { montar, SRV } from './servidor-falso.js';
test('mide', async ({ page }) => {
  await page.route('**/config.js', (r) => r.fulfill({ status: 404 }));
  await montar(page, { jellyfin: true });
  await page.goto('/');
  await page.locator('#srv').fill(SRV); await page.locator('#usr').fill('ana'); await page.locator('#pwd').fill('buena');
  await page.locator('#bEntrar').click();
  await page.locator('#app').waitFor();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await cdp.send('Performance.enable');
  const fotogramas = (ms) => page.evaluate((ms) => new Promise((ok) => {
    const t = []; let a = performance.now(); const f = (n) => { t.push(n - a); a = n; if (t.length * 16 < ms) requestAnimationFrame(f); else ok(t); }; requestAnimationFrame(f);
  }), ms);
  const res = (n, t) => { t.sort((a, b) => a - b); const lentos = t.filter((x) => x > 25).length; console.log(`${n}: media ${(t.reduce((a, b) => a + b) / t.length).toFixed(1)} ms, p95 ${t[Math.floor(t.length * .95)].toFixed(1)} ms, lentos ${lentos}/${t.length}`); };
  const m0 = await cdp.send('Performance.getMetrics');
  // portada: desplazamiento
  const p1 = fotogramas(2500); for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(100); } res('portada (scroll)', await p1);
  await page.evaluate(() => scrollTo(0, 0));
  // reproductor con el panel abierto y mandos apareciendo/desapareciendo
  await page.evaluate(async () => reproducir(await api(`/Users/${ses.user}/Items/p1`)));
  await page.evaluate(() => { history.back = () => {}; $('cargando').hidden = true; $('pantCarga').classList.add('fuera'); });
  const p2 = fotogramas(2500); for (let i = 0; i < 6; i++) { await page.evaluate(() => rep.classList.toggle('quieto')); await page.waitForTimeout(200); }
  await page.evaluate(() => { $('panel').hidden = false; panel(); }); res('reproductor (mandos+panel)', await p2);
  const m1 = await cdp.send('Performance.getMetrics');
  const d = (k) => (m1.metrics.find((x) => x.name === k).value - m0.metrics.find((x) => x.name === k).value);
  console.log(`CPU: tareas ${(d('TaskDuration') * 1000).toFixed(0)} ms, estilo ${(d('RecalcStyleDuration') * 1000).toFixed(0)} ms, maquetado ${(d('LayoutDuration') * 1000).toFixed(0)} ms`);
});
