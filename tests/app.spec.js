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

    test('muestra la miniatura al pasar por la barra', async ({ page }, info) => {
      test.skip(info.project.name !== 'escritorio' || !jellyfin, 'trickplay es de Jellyfin; basta con una pantalla');
      await entrar(page);
      await expect(page.locator('#app')).toBeVisible();
      await page.evaluate(async () => reproducir(await api(`/Users/${ses.user}/Items/p1`)));
      await page.waitForFunction(() => actual && actual.mini, null, { timeout: 15_000 });
      await page.evaluate(() => { history.back = () => {}; }); // el vídeo falso no se reproduce: que no se cierre
      // sin vídeo real la duración sale de la ficha; se fuerza para poder colocar la miniatura
      await page.evaluate(() => { $('cargando').hidden = true; $('pantCarga').classList.add('fuera'); despertar(); });
      const caja = await page.locator('#linea').boundingBox();
      await page.mouse.move(caja.x + 5, caja.y + caja.height / 2);
      await page.mouse.move(caja.x + caja.width * 0.5, caja.y + caja.height / 2);
      await expect(page.locator('#mini')).toBeVisible();
      await expect.poll(() => page.locator('#mini').evaluate((e) => e.style.backgroundImage)).toContain('blob:');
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

test('entrar con código (Quick Connect de Jellyfin) sin escribir contraseña', async ({ page }) => {
  await montar(page, { jellyfin: true });
  await page.goto('/');
  await page.locator('#srv').fill(SRV);
  await page.locator('#bCodigo').click();
  await expect(page.locator('#qcCod')).toHaveText('482913');
  await expect(page.locator('#pwd')).toBeHidden();
  await expect(page.locator('#app')).toBeVisible({ timeout: 15000 });
  await page.reload();
  await expect(page.locator('#app')).toBeVisible();
});

test('entrar con código en Emby explica que no existe', async ({ page }) => {
  await montar(page, { jellyfin: false });
  await page.goto('/');
  await page.locator('#srv').fill(SRV);
  await page.locator('#bCodigo').click();
  await expect(page.locator('#err')).toContainText('Emby no tiene');
  await expect(page.locator('#qc')).toBeHidden();
});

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

test('miniaturas al buscar: lee BIF de Emby y coloca el mosaico de Jellyfin', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(async () => {
    // BIF con 3 imágenes de 2, 3 y 1 bytes, una cada 5 s
    const imgs = [[1, 2], [3, 4, 5], [6]], cab = 64 + (imgs.length + 1) * 8;
    const buf = new ArrayBuffer(cab + 6), d = new DataView(buf), u8 = new Uint8Array(buf);
    [0x89, 0x42, 0x49, 0x46, 0x0d, 0x0a, 0x1a, 0x0a].forEach((x, i) => d.setUint8(i, x));
    d.setUint32(12, imgs.length, true); d.setUint32(16, 5000, true);
    let off = cab; imgs.forEach((im, i) => { d.setUint32(64 + i * 8, i, true); d.setUint32(68 + i * 8, off, true); u8.set(im, off); off += im.length; });
    d.setUint32(64 + imgs.length * 8, 0xffffffff, true); d.setUint32(68 + imgs.length * 8, off, true);
    const b = leerBif(buf);
    const segunda = [...new Uint8Array(b.buf.slice(b.idx[1], b.idx[2]))];
    // Jellyfin: mosaicos de 10×10, una miniatura cada 10 s; t=125 s → n.º 12 → columna 2, fila 1
    actual = { it: { Id: 'x', RunTimeTicks: 1e10 }, mini: { tipo: 'jf', w: 320, src: 'x', TileWidth: 10, TileHeight: 10, ThumbnailCount: 100, Interval: 10000, cache: { 0: Promise.resolve('data:,') } } };
    await miniEn(125);
    const pos = $('mini').style.backgroundPosition; actual = null;
    return { n: b.n, ms: b.ms, segunda, pos, malo: leerBif(new ArrayBuffer(80)) };
  });
  expect(r).toMatchObject({ n: 3, ms: 5000, segunda: [3, 4, 5], malo: null });
  expect(r.pos).toBe("22.2222% 11.1111%"); // columna 2 de 0..9, fila 1 de 0..9
});

test('el token va como ApiKey en Jellyfin y api_key en Emby', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    ses = { token: 'abc' }; JF = true; const jf = llave(); JF = false; const em = llave(); ses = null;
    return { jf, em };
  });
  expect(r).toEqual({ jf: 'ApiKey=abc', em: 'api_key=abc' });
});

test('descarta las versiones que el aparato no puede descodificar', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    const v = (c, h) => ({ Id: h, MediaStreams: [{ Type: 'Video', Codec: c, Height: h }] });
    const l = [v('hevc', 2160), v('hevc', 1080), v('h264', 480)];
    const ok = codecsVideo().split(',');
    return { ok, quedan: versionesReproducibles(l).map((m) => m.Id), ninguna: versionesReproducibles([v('vvc', 1)]).length };
  });
  expect(r.quedan).toEqual(r.ok.includes('hevc') ? [2160, 1080, 480] : [480]);
  expect(r.ninguna).toBe(1); // si no hay ninguna compatible, se intenta igualmente
});

test('reproductor: mandos al estilo Netflix y efectos de salto y pausa', async ({ page }, info) => {
  await montar(page, { jellyfin: true });
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(async () => reproducir(await api(`/Users/${ses.user}/Items/p1`)));
  await page.evaluate(() => { history.back = () => {}; $('cargando').hidden = true; $('pantCarga').classList.add('fuera'); despertar(true); });
  // arriba solo volver y título; la calidad y la red van en el panel
  await expect(page.locator('.sup .etq')).toHaveCount(0);
  await expect(page.locator('#panel #eq')).toBeAttached();
  // abajo: play a la izquierda, pantalla completa a la derecha, tiempo restante junto a la barra
  const pp = await page.locator('#pp').boundingBox(), pc = await page.locator('#pc').boundingBox();
  expect(pp.x).toBeLessThan(pc.x);
  await page.evaluate(() => marca(60));
  expect(await page.locator('#tiempo').textContent()).toMatch(/^−/);
  await page.screenshot({ path: `test-results/reproductor-${info.project.name}.png` });
  await page.locator('#alante').click();
  await expect(page.locator('#sDer')).toHaveClass(/va/);
  await page.locator('#pp').click();
  await expect(page.locator('#pulso')).toHaveClass(/va/);
  await page.locator('#ajustes').click();
  await expect(page.locator('#panel')).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `test-results/reproductor-panel-${info.project.name}.png` });
});

test('explorar: filtra por género, ordena, oculta lo visto y abre colecciones', async ({ page }) => {
  await montar(page, {});
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(() => ver('explorar'));
  const titulos = () => page.locator('#rejilla .c').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label')));
  await expect(page.locator('#rejilla .c')).toHaveCount(3);
  await page.screenshot({ path: `test-results/explorar-${test.info().project.name}.png` });
  await page.locator('#xOrden').selectOption('SortName|Ascending');
  await expect.poll(titulos).toEqual(['Hora Azul', 'La Tormenta', 'Mar de Fondo']);
  await page.locator('#xGen').selectOption('Drama');
  await expect.poll(titulos).toEqual(['La Tormenta']);
  await page.locator('#xGen').selectOption('');
  await page.locator('.interr').click();
  await expect.poll(titulos).toEqual(['La Tormenta', 'Mar de Fondo']);
  await page.locator('#xTipo').selectOption('BoxSet');
  await expect(page.locator('#xGen')).toBeHidden();
  await page.locator('#rejilla .c').first().click();
  await expect(page.locator('#pTit')).toHaveText('Saga del Mar');
  await expect.poll(titulos).toEqual(['Mar de Fondo', 'Hora Azul']);
  await page.goBack();
  await expect(page.locator('#pTit')).toHaveText('Explorar');
  await expect(page.locator('#filtros')).toBeVisible();
});

test('reproductor: velocidad y temporizador; ficha: marcar como visto', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'basta con una pantalla');
  await montar(page, { jellyfin: true });
  const pedidas = [];
  page.on('request', (r) => pedidas.push(r.method() + ' ' + new URL(r.url()).pathname));
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(async () => abrirFicha(await api(`/Users/${ses.user}/Items/p1`)));
  await page.locator('#fVisto').click();
  await expect(page.locator('#fVisto')).toHaveClass(/on/);
  expect(pedidas.some((x) => /^POST .*\/PlayedItems\/p1$/.test(x))).toBe(true);
  await page.evaluate(async () => reproducir(await api(`/Users/${ses.user}/Items/p1`)));
  await page.evaluate(() => { history.back = () => {}; $('cargando').hidden = true; $('pantCarga').classList.add('fuera'); despertar(true); });
  await page.locator('#ajustes').click();
  await page.locator('#pm button', { hasText: '1,5×' }).click();
  expect(await page.evaluate(() => v.playbackRate)).toBe(1.5);
  await page.locator('#pm button', { hasText: 'Al terminar' }).click();
  await expect(page.locator('#pm button', { hasText: 'Al terminar' })).toHaveClass(/on/);
  expect(await page.evaluate(() => modoDormir)).toBe('fin');
  await page.evaluate(() => cerrar());
  await expect(page.locator('#rep')).toBeHidden();
  expect(await page.evaluate(() => [modoDormir, v.playbackRate])).toEqual([0, 1]);
});

test('retraso de subtítulos: mueve las frases ya cargadas', async ({ page }) => {
  await page.goto('/');
  const r = await page.evaluate(() => {
    const tr = document.createElement('video').addTextTrack('subtitles');
    tr.addCue(new VTTCue(10, 12, 'hola'));
    desfasar(tr, 0.5); const a = [tr.cues[0].startTime, tr.cues[0].endTime];
    desfasar(tr, -11); return a.concat([tr.cues[0].startTime]);
  });
  expect(r).toEqual([10.5, 12.5, 0]);
});

test('envía a la tele con Chromecast y los mandos la controlan', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'basta con una pantalla');
  await page.addInitScript(() => {
    window.chrome = window.chrome || {};
    const log = (window.__cast = { cargado: null, ordenes: [] });
    class MediaInfo { constructor(u, t) { this.contentId = u; this.contentType = t; } }
    class LoadRequest { constructor(m) { this.media = m; } }
    chrome.cast = { media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'X', MediaInfo, LoadRequest, GenericMediaMetadata: class {}, HlsSegmentFormat: {}, HlsVideoSegmentFormat: {} }, AutoJoinPolicy: {}, Image: class {} };
    const sesion = { loadMedia: async (p) => { log.cargado = p; }, getCastDevice: () => ({ friendlyName: 'Salón' }) };
    window.cast = { framework: {
      CastContext: { getInstance: () => ({ setOptions() {}, requestSession: async () => {}, getCurrentSession: () => sesion, endCurrentSession: () => log.ordenes.push('fin') }) },
      RemotePlayer: class { constructor() { this.currentTime = 30; this.duration = 7200; this.isConnected = true; } },
      RemotePlayerController: class { addEventListener() {} playOrPause() { log.ordenes.push('pp'); } seek() { log.ordenes.push('seek'); } },
      RemotePlayerEventType: {} } };
  });
  await montar(page, { jellyfin: true });
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(async () => reproducir(await api(`/Users/${ses.user}/Items/p1`)));
  await page.waitForFunction(() => actual && actual.urlTele, null, { timeout: 15_000 });
  await page.evaluate(() => { history.back = () => {}; $('cargando').hidden = true; $('pantCarga').classList.add('fuera'); despertar(true); });
  await expect(page.locator('#bTele')).toBeVisible();
  await page.locator('#bTele').click();
  await expect(page.locator('#enTele')).toBeVisible();
  await expect(page.locator('#etNom')).toHaveText('Salón');
  await page.screenshot({ path: 'test-results/tele.png' });
  const c = await page.evaluate(() => window.__cast.cargado);
  expect(c.media.contentId).toContain('main.m3u8');
  await page.locator('#pp').click();
  await page.locator('#alante').click();
  expect(await page.evaluate(() => tele.rp.currentTime)).toBe(40);
  await page.locator('#etFin').click();
  await expect(page.locator('#enTele')).toBeHidden();
  expect(await page.evaluate(() => window.__cast.ordenes)).toEqual(['pp', 'seek', 'fin']);
});

test('aparatos y administración: mando a distancia, mensajes, escaneo y tareas', async ({ page }, info) => {
  test.skip(info.project.name !== 'escritorio', 'basta con una pantalla');
  await montar(page, { jellyfin: true });
  const posts = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && r.method() !== 'OPTIONS') posts.push(r.method() + ' ' + new URL(r.url()).pathname + new URL(r.url()).search); });
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  // usuario normal: solo sus aparatos
  await page.evaluate(() => ver('aparatos'));
  await expect(page.locator('#gSes .apa')).toHaveCount(1);
  await expect(page.locator('#gSes')).toContainText('Tele del salón');
  await page.locator('#gSes button[aria-label="Adelante 10 segundos"]').click();
  await page.locator('#gSes button', { hasText: 'Parar' }).click();
  await expect.poll(() => posts.join('\n')).toContain('/Sessions/s1/Playing/Seek?SeekPositionTicks=30100000000');
  expect(posts.join('\n')).toContain('/Sessions/s1/Playing/Stop');
  // administrador: todos los aparatos, mensajes, bibliotecas, tareas y usuarios
  await expect(page.locator('#bAdmin')).toBeAttached();
  await page.evaluate(() => ver('admin'));
  await expect(page.locator('#gSes .apa')).toHaveCount(2);
  await page.locator('#gSes .apa').first().locator('input').fill('Reinicio en 5 minutos');
  // la lista se refresca sola: lo escrito (y el foco) tiene que seguir ahí
  await page.evaluate(() => refrescaGest());
  await expect(page.locator('#gSes .apa').first().locator('input')).toHaveValue('Reinicio en 5 minutos');
  await expect(page.locator('#gSes .apa').first().locator('input')).toBeFocused();
  await page.locator('#gSes .apa').first().locator('button', { hasText: 'Enviar' }).click();
  await page.locator('#gLib button', { hasText: 'Buscar archivos nuevos' }).click();
  await page.locator('#gTar button', { hasText: 'Ejecutar' }).click();
  await expect(page.locator('#gUsr .apa')).toHaveCount(2);
  // la cuenta propia (administradora) no se puede desactivar; la de Luis sí, con un segundo toque y sin tocar más permisos
  await expect(page.locator('#gUsr .apa').first().locator('button')).toHaveCount(0);
  const pol = [];
  await page.route(SRV + '/**/Users/u2/Policy', (r) => { pol.push(r.request().postDataJSON()); r.fulfill({ status: 204 }); });
  const des = page.locator('#gUsr .apa', { hasText: 'Luis' }).locator('button');
  await des.click();
  await expect(des).toHaveText('Toca otra vez para desactivar');
  expect(pol.length).toBe(0);
  await des.click();
  await expect(page.locator('#gUsr .apa', { hasText: 'Luis' })).toContainText('Desactivado');
  expect(pol).toEqual([{ IsDisabled: true }]);
  await page.locator('#gUsr .apa', { hasText: 'Luis' }).locator('button', { hasText: 'Activar cuenta' }).click();
  await expect.poll(() => pol.length).toBe(2);
  expect(pol[1]).toEqual({ IsDisabled: false });
  await expect.poll(() => posts.join('\n')).toContain('POST /ScheduledTasks/Running/t1');
  await expect.poll(() => posts.join('\n')).toContain('POST /Sessions/s1/Message');
  await expect.poll(() => posts.join('\n')).toContain('POST /Library/Refresh');
  await page.screenshot({ path: 'test-results/admin.png', fullPage: true });
  await page.evaluate(() => ver('inicio'));
  await expect(page.locator('#gestion')).toBeHidden();
});

test('descargas (app de Android): baja en MP4 sin recodificar, se ve sin conexión y se borra', async ({ page }, info) => {
  test.skip(info.project.name !== 'movil', 'es cosa del móvil');
  await page.addInitScript(() => {
    const reg = (window.__desc = { bajadas: [], borradas: [] });
    window.Capacitor = {
      isPluginAvailable: (n) => n === 'Descargas',
      convertFileSrc: (r) => 'http://localhost/_capacitor_file_' + r,
      Plugins: { Descargas: {
        bajar: async (o) => { reg.bajadas.push(o); return { id: reg.bajadas.length, ruta: '/datos/' + o.nombre }; },
        estado: async ({ ids }) => ({ lista: ids.map((id) => ({ id, estado: 'lista', bajado: 9e8, total: 9e8 })) }),
        borrar: async (o) => { reg.borradas.push(o); },
        espacio: async () => ({ libre: 64e9 }) } } };
  });
  await montar(page, { jellyfin: true });
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('#tabs button[data-v="descargas"]')).toBeAttached();
  await page.evaluate(async () => abrirFicha(await api(`/Users/${ses.user}/Items/p1`)));
  await page.locator('#fBajar').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.descargas || '[]').length)).toBe(1);
  const v = await page.evaluate(() => window.__desc.bajadas[0]);
  expect(v.url).toContain('/stream.mp4?');
  expect(v.url).toContain('VideoCodec=copy');
  expect(v.nombre).toMatch(/\.mp4$/);
  expect(v.datos).toBe(false); // por defecto, solo con wifi
  // sin conexión: al abrir la app va directa a Descargas
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.route('**/config.js', (r) => r.fulfill({ status: 404 }));
  await page.route(SRV + '/**', (r) => r.abort());
  await page.reload();
  await expect(page.locator('#pTit')).toHaveText('Descargas');
  await expect(page.locator('#gDesc .apa')).toHaveCount(1);
  await page.locator('#gDesc button', { hasText: 'Ver' }).click();
  await expect.poll(() => page.evaluate(() => v.src)).toContain('/_proteo_/');
  await page.evaluate(() => cerrar());
  await expect(page.locator('#rep')).toBeHidden();
  await page.locator('#gDesc button', { hasText: 'Borrar' }).click();
  await expect(page.locator('#gDesc .apa')).toHaveCount(0);
  expect(await page.evaluate(() => window.__desc.borradas.length)).toBeGreaterThan(0);
});

test('descargas: lo visto sin conexión se cuenta al servidor al volver la red', async ({ page }, info) => {
  test.skip(info.project.name !== 'movil', 'es cosa del móvil');
  await page.addInitScript(() => {
    window.Capacitor = { isPluginAvailable: (n) => n === 'Descargas', Plugins: { Descargas: {
      estado: async ({ ids }) => ({ lista: ids.map((id) => ({ id, estado: 'lista' })) }), espacio: async () => ({ libre: 1e9 }) } } };
  });
  await montar(page, { jellyfin: true });
  const enviados = [];
  await page.route(SRV + '/**/Sessions/Playing/Stopped', (r) => { enviados.push(r.request().postDataJSON()); r.fulfill({ status: 204 }); });
  await entrar(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(() => {
    localStorage.descargas = JSON.stringify([{ id: 'p1', srv: EMBY, user: ses.user, t: 'Mar de Fondo', pos: 0, estado: 'lista' }]);
    guardaPosLocal('p1', 125);
  });
  await page.evaluate(() => sincDesc());
  expect(enviados).toEqual([expect.objectContaining({ ItemId: 'p1', PositionTicks: 1250000000 })]);
  expect(await page.evaluate(() => JSON.parse(localStorage.descargas)[0].pend)).toBeUndefined();
  await page.evaluate(() => sincDesc()); // ya no queda nada pendiente
  expect(enviados.length).toBe(1);
});
