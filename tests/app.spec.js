import { test, expect } from '@playwright/test';
import { montar, SRV } from './servidor-falso.js';

// Las pruebas nunca usan el config.js local de quien las ejecuta
test.beforeEach(async ({ page }) => { await page.route('**/config.js', (r) => r.fulfill({ status: 404 })); });

async function entrar(page, pw = 'buena') {
  await page.goto('/');
  await page.locator('#srv').fill(SRV);
  await page.locator('#usr').fill('ana');
  await page.locator('#pwd').fill(pw);
  await page.locator('#bEntrar').click();
}

for (const jellyfin of [false, true]) {
  const nombre = jellyfin ? 'Jellyfin' : 'Emby';

  test.describe(nombre, () => {
    test.beforeEach(async ({ page }) => { await montar(page, { jellyfin }); });

    test('entra y muestra la portada', async ({ page }) => {
      const errores = [];
      page.on('pageerror', (e) => errores.push(e.message));
      await entrar(page);
      await expect(page.locator('#app')).toBeVisible();
      await expect(page.getByText('La Tormenta').first()).toBeAttached();
      expect(errores).toEqual([]);
    });

    test('avisa si la contraseña es incorrecta', async ({ page }) => {
      await entrar(page, 'mala');
      await expect(page.locator('#err')).toHaveText(/incorrectos/);
      await expect(page.locator('#app')).toBeHidden();
    });

    test('junta las versiones en una sola emisión adaptativa', async ({ page }, info) => {
      test.skip(info.project.name !== 'escritorio', 'basta con una pantalla');
      const pedidas = [];
      page.on('request', (r) => pedidas.push(new URL(r.url()).pathname));
      await entrar(page);
      await expect(page.locator('#app')).toBeVisible();
      await page.evaluate(async () => reproducir(await api(`/Users/${ses.user}/Items/p1`)));
      await page.waitForFunction(() => typeof hls !== 'undefined' && hls && hls.levels && hls.levels.length === 2, null, { timeout: 15_000 });
      expect(await page.evaluate(() => hls.levels.map((l) => l.height).sort((a, b) => a - b))).toEqual([480, 1080]);
      expect(pedidas.filter((x) => x.endsWith('master.m3u8')).length).toBe(2);
      expect(pedidas.some((x) => x.endsWith('/stream'))).toBe(false);
    });

    test('recuerda la sesión al recargar', async ({ page }) => {
      await entrar(page);
      await expect(page.locator('#app')).toBeVisible();
      await page.reload();
      await expect(page.locator('#app')).toBeVisible();
      await expect(page.locator('#acceso')).toBeHidden();
    });
  });
}

test('sin config.js la entrada pide la dirección del servidor', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#srvs')).toBeHidden();
  await expect(page.locator('#srv')).toBeVisible();
});

test('recuerda el idioma de audio y subtítulos de cada serie', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    const ms = { DefaultAudioStreamIndex: 1, MediaStreams: [
      { Type: 'Audio', Index: 1, Codec: 'aac', Channels: 2, Language: 'spa' },
      { Type: 'Audio', Index: 2, Codec: 'aac', Channels: 2, Language: 'jpn' },
      { Type: 'Audio', Index: 3, Codec: 'aac', Channels: 6, Language: 'jpn' }] };
    const ep = { Id: 'e2', SeriesId: 'serie1' }, otra = { Id: 'x', SeriesId: 'serie2' }, peli = { Id: 'p' };
    actual = { it: ep }; const antes = audioElegido(ms);
    guardaPrefSerie(ep, { a: 'jpn' }); guardaPrefSerie(ep, { s: 'spa' });
    const despues = audioElegido(ms), pref = prefSerie({ SeriesId: 'serie1' });
    actual = { it: otra }; const otraSerie = audioElegido(ms);
    guardaPrefSerie(peli, { a: 'jpn' }); actual = null;
    return { antes, despues, pref, otraSerie, peli: Object.keys(localStorage).filter(k => k.startsWith('pref:')) };
  });
  expect(r.antes).toBe(1);
  expect(r.despues).toBe(3);            // japonés, y de las japonesas la 5.1
  expect(r.pref).toEqual({ a: 'jpn', s: 'spa' });
  expect(r.otraSerie).toBe(1);          // otra serie no hereda nada
  expect(r.peli).toEqual(['pref:serie1']); // las películas no guardan memoria por serie
});
