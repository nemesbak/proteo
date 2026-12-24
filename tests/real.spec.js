// Pruebas contra un servidor de verdad. Solo se ejecutan si hay credenciales:
//   PROTEO_SRV=https://tu.servidor PROTEO_USER=... PROTEO_PASS=... npx playwright test real
// La cuenta debería ver al menos un título con varias versiones (p. ej. 2160p y 1080p).
import { test, expect } from '@playwright/test';

const { PROTEO_SRV: SRV, PROTEO_USER: USR, PROTEO_PASS: PWD } = process.env;
test.skip(!SRV || !USR || !PWD, 'Sin credenciales de servidor real');
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => { await page.route('**/config.js', (r) => r.fulfill({ status: 404 })); });

async function entrar(page) {
  await page.goto('/');
  await page.locator('#srv').fill(SRV);
  await page.locator('#usr').fill(USR);
  await page.locator('#pwd').fill(PWD);
  await page.locator('#bEntrar').click();
  await expect(page.locator('#app')).toBeVisible({ timeout: 20_000 });
}

test('entra y carga la portada', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'basta con una pantalla');
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await entrar(page);
  await expect(page.locator('.c').first()).toBeVisible({ timeout: 20_000 });
  expect(errores).toEqual([]);
});

test('reproduce en modo adaptativo y cambia de calidad', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'basta con una pantalla');
  test.setTimeout(90_000);
  await entrar(page);
  // busca un título con varias versiones entre lo que ve la cuenta
  const id = await page.evaluate(async () => {
    // en los listados Emby no siempre junta las versiones: se mira la ficha de cada película
    const r = await api(`/Users/${ses.user}/Items?Recursive=true&IncludeItemTypes=Movie&Limit=50`);
    // la que tenga más versiones que este navegador sepa descodificar (Chromium de CI no tiene HEVC)
    let mejor = null, n = 0;
    for (const x of r.Items) {
      const d = await api(`/Users/${ses.user}/Items/${x.Id}`);
      const l = d.MediaSources || [], ok = versionesReproducibles(l).filter((m) => codecsVideo().split(',').includes(codecVid(m))).length;
      if (l.length > 1 && ok > n) { mejor = d.Id; n = ok; }
    }
    return mejor;
  });
  test.skip(!id, 'La cuenta no ve ningún título con varias versiones que este navegador pueda descodificar');
  const registro = [];
  // los registros de CI son públicos: nunca dejar el token de sesión
  const limpio = (t) => t.replace(/(api_?key|token)([=:"\s]+)[^&\s"]+/gi, '$1$2***');
  page.on('console', (m) => registro.push(limpio(`[${m.type()}] ${m.text()}`).slice(0, 300)));
  page.on('pageerror', (e) => registro.push(limpio(`[pageerror] ${e.message}`)));
  const t0 = Date.now(), corto = (u) => { try { const x = new URL(u); return x.pathname + ' ' + [...x.searchParams.keys()].filter((k) => !/key|token/i.test(k)).map((k) => k + '=' + x.searchParams.get(k).slice(0, 40)).join('&').slice(0, 200); } catch { return u.slice(0, 80); } };
  page.on('response', (r) => { if (/videos|PlaybackInfo|\.m3u8|blob:/i.test(r.url()) || r.status() >= 400) registro.push(`[${Date.now() - t0}ms http ${r.status()}] ${corto(r.url())}`); });
  page.on('requestfailed', (q) => registro.push(`[${Date.now() - t0}ms fallo ${q.failure() && q.failure().errorText}] ${corto(q.url())}`));
  const estado = () => page.evaluate(() => ({ modo: actual && actual.modo, niveles: hls && hls.levels && hls.levels.map((l) => `${l.height}p ${l.codecSet || l.videoCodec || ''}`),
    t: v.currentTime, alto: v.videoHeight, error: v.error && v.error.code }));
  try {
  await page.evaluate(async (id) => { reproducir(await api(`/Users/${ses.user}/Items/${id}`)); }, id);
  // espera a que haya algo cargado (varias calidades, o una sola si el navegador no descodifica HEVC)
  await page.waitForFunction(() => v.readyState >= 1 || (typeof hls !== 'undefined' && hls && hls.levels && hls.levels.length > 0), null, { timeout: 30_000 });
  await page.evaluate(() => { v.muted = true; return v.play().catch(() => {}); });
  await page.waitForFunction(() => v.currentTime > 3 && v.videoHeight > 0, null, { timeout: 30_000 });
  const varias = await page.evaluate(() => !!(hls && hls.levels && hls.levels.length > 1));
  console.log('Calidades disponibles en este navegador:', JSON.stringify(await estado()));
  // miniaturas al buscar: si el servidor las tiene, al pasar por la barra se ve la imagen
  const hayMini = await page.evaluate(() => !!(actual && actual.mini));
  if (hayMini) {
    const caja = await page.locator('#linea').boundingBox(), x = caja.x + caja.width * 0.5, y = caja.y + caja.height / 2;
    await page.mouse.move(x - 40, y); // el primer movimiento despierta los controles
    await page.mouse.move(x, y);
    console.log('Bajo el ratón:', await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.id || e.className || e.tagName); }, [x, y]));
    await expect(page.locator('#mini')).toBeVisible();
    await expect.poll(() => page.locator('#mini').evaluate((e) => e.style.backgroundImage)).toContain('blob:');
  }
  console.log('Miniaturas:', hayMini ? 'sí, y se ven al pasar por la barra' : 'el servidor no tiene para este título');
  if (!varias) return; // un solo nivel compatible: con reproducir ya vale
  // cambio manual a la calidad más baja: tiene que notarse en pocos segundos
  const baja = await page.evaluate(() => { const hs = hls.levels.map((l) => l.height); hls.currentLevel = hs.indexOf(Math.min(...hs)); return Math.min(...hs); });
  await page.waitForFunction((h) => v.videoHeight === h, baja, { timeout: 20_000 });
  const antes = await page.evaluate(() => v.currentTime);
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => v.currentTime)).toBeGreaterThan(antes);
  } catch (e) {
    console.log('Fallo en:', String(e.message).split('\n')[0]);
    console.log('Estado del reproductor:', JSON.stringify(await estado().catch(() => null)));
    console.log(registro.join('\n'));
    throw e;
  } finally {
    await page.goBack().catch(() => {}); // cierra el reproductor y avisa al servidor
    await page.waitForTimeout(1500);
  }
});
