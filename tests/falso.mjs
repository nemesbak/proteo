// Servidor Emby simulado para probar la app a mano (emulador, móvil en la red local…).
// npm run falso → http://localhost:8097  (usuario cualquiera, contraseña «buena»)
import { createServer } from 'node:http';
import { responder } from './servidor-falso.js';

const puerto = Number(process.env.PORT) || 8097;
const jellyfin = process.argv.includes('--jellyfin');
createServer((req, res) => {
  let cuerpo = '';
  req.on('data', (c) => (cuerpo += c));
  req.on('end', () => {
    const r = responder(req.method, new URL(req.url, 'http://x'), cuerpo, { jellyfin });
    res.writeHead(r.status, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', ...(r.type ? { 'Content-Type': r.type } : {}) });
    res.end(r.body);
  });
}).listen(puerto, () => console.log(`${jellyfin ? 'Jellyfin' : 'Emby'} simulado en http://localhost:${puerto}`));
