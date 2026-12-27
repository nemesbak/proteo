// Simula lo justo de la API de Emby o Jellyfin para probar la app sin servidor real.
// Lo usan las pruebas (montar) y el modo demo local (npm run falso).
export const SRV = 'http://servidor.test';

const pelis = [
  { Id: 'p1', Name: 'La Tormenta', Type: 'Movie', ProductionYear: 2024, RunTimeTicks: 72e9, Overview: 'Un faro, una noche, un secreto.', Genres: ['Drama'], CommunityRating: 8.1, UserData: { PlaybackPositionTicks: 0, Played: false, IsFavorite: true }, ImageTags: { Primary: 'a' }, BackdropImageTags: ['b'] },
  { Id: 'p2', Name: 'Mar de Fondo', Type: 'Movie', ProductionYear: 2023, RunTimeTicks: 60e9, Overview: 'Dos hermanos y un barco.', Genres: ['Aventura'], CommunityRating: 7.4, UserData: { PlaybackPositionTicks: 12e9, Played: false }, ImageTags: { Primary: 'a' }, BackdropImageTags: ['b'] },
  { Id: 'p3', Name: 'Hora Azul', Type: 'Movie', ProductionYear: 2022, RunTimeTicks: 66e9, Overview: 'Una ciudad que solo existe al amanecer.', Genres: ['Fantasía'], CommunityRating: 7.9, UserData: { PlaybackPositionTicks: 0, Played: true }, ImageTags: { Primary: 'a' }, BackdropImageTags: ['b'] }
];

// Colores para los carteles de prueba (SVG generado, sin imágenes reales)
const tonos = { p1: ['#1d3557', '#457b9d'], p2: ['#2a9d8f', '#264653'], p3: ['#6d597a', '#e56b6f'] };
function cartel(id, tipo) {
  const [a, b] = tonos[id] || ['#333', '#555'];
  const ancho = tipo === 'Primary' ? 400 : 1280, alto = tipo === 'Primary' ? 600 : 720;
  const nombre = (pelis.find((x) => x.Id === id) || {}).Name || '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${tipo === 'Primary' ? `<text x="50%" y="88%" fill="#fff" font-family="sans-serif" font-size="38" font-weight="700" text-anchor="middle">${nombre}</text>` : ''}</svg>`;
}

let qcVeces = 0;

/** Responde a una petición: devuelve { status, type, body } */
export function responder(metodo, url, cuerpo, { jellyfin = false } = {}) {
  const p = url.pathname.replace(/^\/emby/, '');
  const json = (d) => ({ status: 200, type: 'application/json', body: JSON.stringify(d) });
  if (metodo === 'OPTIONS') return { status: 204 };
  const img = p.match(/\/Items\/(\w+)\/Images\/(\w+)/);
  if (img) return { status: 200, type: 'image/svg+xml', body: cartel(img[1], img[2]) };
  if (p === '/System/Info/Public') {
    if (!jellyfin && !url.pathname.startsWith('/emby')) return { status: 404 };
    return json({ Id: 'srv1', ServerName: 'Casa', ProductName: jellyfin ? 'Jellyfin Server' : 'Emby Server', Version: '4.9' });
  }
  if (p === '/Users/AuthenticateByName') {
    if (JSON.parse(cuerpo || '{}').Pw !== 'buena') return { status: 401 };
    return json({ AccessToken: 'falso', User: { Id: 'u1', Name: 'Ana' } });
  }
  // Quick Connect: el código queda aprobado a la segunda consulta
  if (p === '/QuickConnect/Enabled') return json(true);
  if (p === '/QuickConnect/Initiate' && metodo === 'POST') { qcVeces = 0; return json({ Secret: 'sec', Code: '482913' }); }
  if (p === '/QuickConnect/Connect') return json({ Secret: 'sec', Code: '482913', Authenticated: ++qcVeces >= 2 });
  if (p === '/Users/AuthenticateWithQuickConnect' && metodo === 'POST') {
    if (JSON.parse(cuerpo || '{}').Secret !== 'sec') return { status: 401 };
    return json({ AccessToken: 'falso', User: { Id: 'u1', Name: 'Ana' } });
  }
  if (p === '/Users/u1') return json({ Id: 'u1', Name: 'Ana', Policy: { IsAdministrator: true } });
  if (/^\/Users\/\w+\/Policy$/.test(p) && metodo === 'POST') return { status: 204 };
  if (p === '/Users') return json([{ Id: 'u1', Name: 'Ana', Policy: { IsAdministrator: true }, LastActivityDate: new Date().toISOString() }, { Id: 'u2', Name: 'Luis', Policy: {} }]);
  if (p === '/Sessions') return json([
    { Id: 's1', DeviceId: 'tele', DeviceName: 'Tele del salón', Client: 'Emby Android TV', UserId: 'u1', UserName: 'Ana', SupportsRemoteControl: true,
      NowPlayingItem: { Name: 'Mar de Fondo', RunTimeTicks: 60e9 }, PlayState: { PositionTicks: 30e9, IsPaused: false } },
    { Id: 's2', DeviceId: 'movil', DeviceName: 'Móvil de Luis', Client: 'Jellyfin iOS', UserId: 'u2', UserName: 'Luis', LastActivityDate: new Date().toISOString() }]);
  if (/^\/Sessions\/\w+\/(Playing\/\w+|Message)$/.test(p) && metodo === 'POST') return { status: 204 };
  if (p === '/Library/VirtualFolders') return json([{ Name: 'Películas', ItemId: 'lib1', CollectionType: 'movies', Locations: ['/media/pelis'] }]);
  if (p === '/Library/Refresh' || /^\/ScheduledTasks\/Running\//.test(p)) return { status: 204 };
  if (p === '/ScheduledTasks') return json([{ Id: 't1', Name: 'Escanear bibliotecas', Category: 'Biblioteca', State: 'Idle', LastExecutionResult: { Status: 'Completed', EndTimeUtc: new Date().toISOString() } }]);
  if (/\/Views$/.test(p)) return json({ Items: [{ Id: 'lib1', Name: 'Películas', CollectionType: 'movies' }] });
  // Reproducción: p1 tiene dos versiones. Jellyfin devuelve un vídeo continuo (/stream) como hace el real;
  // Emby devuelve su master.m3u8.
  const info = p.match(/\/Items\/(p\d)\/PlaybackInfo$/);
  if (info) {
    const ms = url.searchParams.get('MediaSourceId');
    const fuente = (id, alto) => ({ Id: id, Name: alto + 'p', Container: 'mkv', Bitrate: alto * 4000, SupportsDirectPlay: false, SupportsTranscoding: true,
      TranscodingUrl: jellyfin ? `/videos/${info[1]}/stream?MediaSourceId=${id}` : `/emby/videos/${info[1]}/master.m3u8?MediaSourceId=${id}`,
      MediaStreams: [{ Type: 'Video', Index: 0, Codec: 'h264', Width: Math.round(alto * 16 / 9), Height: alto }, { Type: 'Audio', Index: 1, Codec: 'aac', Channels: 2, Language: 'spa', IsDefault: true }], DefaultAudioStreamIndex: 1 });
    const todas = [fuente('v1080', 1080), fuente('v480', 480)];
    return json({ PlaySessionId: 'ps-' + (ms || 'x'), MediaSources: ms ? todas.filter((m) => m.Id === ms) : todas });
  }
  if (/master\.m3u8$/.test(p)) return { status: 200, type: 'application/vnd.apple.mpegurl', body: '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1000000\nmain.m3u8?MediaSourceId=' + url.searchParams.get('MediaSourceId') + '\n' };
  if (/main\.m3u8$/.test(p)) return { status: 200, type: 'application/vnd.apple.mpegurl', body: '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:6\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:6.0,\nseg0.ts\n#EXT-X-ENDLIST\n' };
  if (/\/stream$/.test(p)) return { status: 200, type: 'video/x-matroska', body: '' };
  // miniaturas «trickplay» de Jellyfin: mosaicos de 10×10, una cada 10 s
  if (/\/Trickplay\/\d+\/\d+\.jpg$/.test(p)) return { status: 200, type: 'image/svg+xml', body: cartel('tp', 'Thumb') };
  const uno = p.match(/\/Items\/(p\d)$/);
  if (uno) {
    const it = pelis.find((x) => x.Id === uno[1]);
    return json(jellyfin && it ? { ...it, Trickplay: { v1080: { 320: { Width: 320, Height: 180, TileWidth: 10, TileHeight: 10, ThumbnailCount: 600, Interval: 10000 } } } } : it);
  }
  if (/\/Genres$/.test(p)) return json({ Items: [{ Name: 'Drama' }, { Name: 'Aventura' }, { Name: 'Fantasía' }] });
  const tipos = url.searchParams.get('IncludeItemTypes');
  if (tipos === 'BoxSet') return json({ Items: [{ Id: 'c1', Name: 'Saga del Mar', Type: 'BoxSet', ImageTags: { Primary: 'a' } }], TotalRecordCount: 1 });
  if (url.searchParams.get('ParentId') === 'c1') return json({ Items: [pelis[1], pelis[2]], TotalRecordCount: 2 });
  if (/\/Items$/.test(p) && url.searchParams.get('SortBy') && tipos === 'Movie' && url.searchParams.has('StartIndex')) {
    let l = pelis.slice();
    const g = url.searchParams.get('Genres'); if (g) l = l.filter((x) => x.Genres.includes(g));
    if (url.searchParams.get('IsPlayed') === 'false') l = l.filter((x) => !x.UserData.Played);
    if (url.searchParams.get('SortBy') === 'SortName') l.sort((x, y) => x.Name.localeCompare(y.Name));
    return json({ Items: l, TotalRecordCount: l.length });
  }
  if (/Items|Latest|NextUp|Resume|Similar/.test(p)) {
    const lista = url.searchParams.get('Filters')?.includes('IsResumable') || p.includes('Resume') ? [pelis[1]] : pelis;
    return p.endsWith('/Latest') ? json(lista) : json({ Items: lista, TotalRecordCount: lista.length });
  }
  return json({ Items: [], TotalRecordCount: 0 });
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };

export async function montar(page, opciones = {}) {
  await page.route(`${SRV}/**`, async (route) => {
    const r = responder(route.request().method(), new URL(route.request().url()), route.request().postData(), opciones);
    await route.fulfill({ status: r.status, contentType: r.type, headers: CORS, body: r.body });
  });
}
