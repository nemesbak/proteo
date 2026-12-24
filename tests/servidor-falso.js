// Simula lo justo de la API de Emby o Jellyfin para probar la app sin servidor real.
export const SRV = 'http://servidor.test';

const pelis = [
  { Id: 'p1', Name: 'La Tormenta', Type: 'Movie', ProductionYear: 2024, RunTimeTicks: 72e9, Overview: 'Un faro, una noche, un secreto.', Genres: ['Drama'], CommunityRating: 8.1, UserData: { PlaybackPositionTicks: 0, Played: false, IsFavorite: true }, ImageTags: { Primary: 'a' }, BackdropImageTags: ['b'] },
  { Id: 'p2', Name: 'Mar de Fondo', Type: 'Movie', ProductionYear: 2023, RunTimeTicks: 60e9, Overview: 'Dos hermanos y un barco.', Genres: ['Aventura'], CommunityRating: 7.4, UserData: { PlaybackPositionTicks: 12e9, Played: false }, ImageTags: { Primary: 'a' }, BackdropImageTags: ['b'] }
];

export async function montar(page, { jellyfin = false } = {}) {
  await page.route(`${SRV}/**`, async (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname.replace(/^\/emby/, '');
    const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(d) });

    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } });
    if (p.includes('/Images/')) return route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' } });
    if (p === '/System/Info/Public') {
      if (!jellyfin && !url.pathname.startsWith('/emby')) return route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' } });
      return json({ Id: 'srv1', ServerName: 'Casa', ProductName: jellyfin ? 'Jellyfin Server' : 'Emby Server', Version: '4.9' });
    }
    if (p === '/Users/AuthenticateByName') {
      const cuerpo = JSON.parse(route.request().postData() || '{}');
      if (cuerpo.Pw !== 'buena') return route.fulfill({ status: 401, headers: { 'Access-Control-Allow-Origin': '*' } });
      return json({ AccessToken: 't0k3n', User: { Id: 'u1', Name: 'Ana' } });
    }
    if (p === '/Users/u1') return json({ Id: 'u1', Name: 'Ana', Policy: {} });
    if (/\/Views$/.test(p)) return json({ Items: [{ Id: 'lib1', Name: 'Películas', CollectionType: 'movies' }] });
    if (/\/Items\/p\d$/.test(p)) return json(pelis.find((x) => p.endsWith(x.Id)));
    if (/Items|Latest|NextUp|Resume|Similar/.test(p)) {
      const lista = url.searchParams.get('Filters')?.includes('IsResumable') || p.includes('Resume') ? [pelis[1]] : pelis;
      return p.endsWith('/Latest') ? json(lista) : json({ Items: lista, TotalRecordCount: lista.length });
    }
    return json({ Items: [], TotalRecordCount: 0 });
  });
}
