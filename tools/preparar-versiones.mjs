#!/usr/bin/env node
// Prepara versiones alineadas de una película para el modo adaptativo de Proteo.
//
//   node tools/preparar-versiones.mjs "Pelicula (2024).mkv" [opciones]
//
// Deja junto al original:  Pelicula (2024) - 1080p.mkv, - 720p.mkv, - 480p.mkv
// y (con --renombrar) cambia el original a «Pelicula (2024) - 2160p.mkv».
//
// El truco: el original NO se recodifica. Se leen sus fotogramas clave y las
// versiones pequeñas se codifican con fotogramas clave en esos mismos instantes,
// así el servidor puede trocear todas igual y el cambio de calidad no da saltos.
//
// Opciones:
//   --alturas 1080,720,480   calidades a generar (solo las menores que el original)
//   --codec hevc|h264        códec de las versiones (hevc por defecto)
//   --encoder <nombre>       libx265, libx264, hevc_nvenc, h264_nvenc, hevc_qsv… (auto)
//   --crf <n>                calidad (por defecto 23 hevc / 21 h264)
//   --separacion <s>         separación mínima entre cortes (por defecto 0 = todos los del original;
//                            así cualquier servidor corta las versiones exactamente igual)
//   --renombrar              renombra el original con su calidad
//   --sobrescribir           rehace versiones que ya existan
//   --prueba                 solo muestra lo que haría
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, renameSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = { alturas: [1080, 720, 480], codec: 'hevc', encoder: null, crf: null, separacion: 0, renombrar: false, sobrescribir: false, prueba: false };
const archivos = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--alturas') opt.alturas = args[++i].split(',').map(Number).filter(Boolean).sort((x, y) => y - x);
  else if (a === '--codec') opt.codec = args[++i];
  else if (a === '--encoder') opt.encoder = args[++i];
  else if (a === '--crf') opt.crf = Number(args[++i]);
  else if (a === '--separacion') opt.separacion = Number(args[++i]);
  else if (a === '--renombrar') opt.renombrar = true;
  else if (a === '--sobrescribir') opt.sobrescribir = true;
  else if (a === '--prueba') opt.prueba = true;
  else if (a === '-h' || a === '--help') { console.log('Uso: node tools/preparar-versiones.mjs <archivo> [--alturas 1080,720,480] [--codec hevc|h264] [--encoder X] [--crf N] [--renombrar] [--prueba]'); process.exit(0); }
  else archivos.push(a);
}
if (!archivos.length) { console.error('Falta el archivo. Usa --help.'); process.exit(2); }

const ETIQUETA = h => (h >= 2000 ? 2160 : h >= 1300 ? 1440 : h >= 900 ? 1080 : h >= 650 ? 720 : h >= 500 ? 576 : 480);

function sonda(f) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name:format=duration', '-of', 'json', f], { encoding: 'utf8' });
  if (r.status) throw new Error('ffprobe no puede leer ' + f + '\n' + r.stderr);
  const j = JSON.parse(r.stdout);
  return { ...j.streams[0], duracion: Number(j.format.duration) };
}

// Instantes de los fotogramas clave del original (solo cabeceras: rápido).
function clavesDe(f) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-skip_frame', 'nokey', '-show_entries', 'frame=pts_time,best_effort_timestamp_time', '-of', 'csv=p=0', f], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status) throw new Error(r.stderr);
  return r.stdout.split(/\r?\n/).map(l => parseFloat(l.split(',').find(x => x && x !== 'N/A'))).filter(Number.isFinite);
}

// Se queda con cortes separados al menos `sep` segundos (lista corta y segmentos parejos).
function cortes(claves, sep) {
  const out = []; let ult = -Infinity;
  for (const t of claves) if (t - ult >= sep) { out.push(t); ult = t; }
  return out;
}

function encoderPor(codec) {
  if (opt.encoder) return opt.encoder;
  return codec === 'h264' ? 'libx264' : 'libx265';
}

function argsVersion(src, dst, alto, lista) {
  const enc = encoderPor(opt.codec);
  const crf = opt.crf ?? (opt.codec === 'h264' ? 21 : 23);
  const v = ['-c:v', enc];
  if (/^lib/.test(enc)) {
    v.push('-crf', String(crf), '-preset', 'medium');
    if (enc === 'libx265') v.push('-x265-params', 'scenecut=0:open-gop=0:log-level=error');
    else v.push('-sc_threshold', '0');
  } else if (/nvenc/.test(enc)) v.push('-rc', 'vbr', '-cq', String(crf), '-b:v', '0', '-forced-idr', '1', '-no-scenecut', '1');
  else if (/qsv|vaapi|amf/.test(enc)) v.push('-global_quality', String(crf));
  if (opt.codec === 'hevc') v.push('-tag:v', 'hvc1');
  return ['-hide_banner', '-nostdin', '-y', '-i', src,
    '-map', '0:v:0', '-map', '0:a?', '-map', '0:s?', '-map_metadata', '0', '-map_chapters', '0',
    '-vf', `scale=-2:${alto}:flags=lanczos`, '-pix_fmt', opt.codec === 'hevc' ? 'yuv420p10le' : 'yuv420p',
    ...v, '-force_key_frames', lista.map(t => Math.max(0, t - 0.002).toFixed(3)).join(','),
    '-c:a', 'copy', '-c:s', 'copy', dst];
}

function ejecutar(bin, a, dur) {
  return new Promise((ok, mal) => {
    const p = spawn(bin, ['-progress', 'pipe:1', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    p.stdout.on('data', d => { const m = /out_time_us=(\d+)/.exec(String(d)); if (m && dur) process.stdout.write(`\r   ${(Math.min(100, m[1] / 1e4 / dur)).toFixed(1)} %   `); });
    p.stderr.on('data', d => { err = (err + d).slice(-4000); });
    p.on('close', c => { process.stdout.write('\n'); c ? mal(new Error(err)) : ok(); });
  });
}

async function preparar(f) {
  const info = sonda(f);
  const etq = ETIQUETA(info.height);
  const dir = path.dirname(f), ext = path.extname(f);
  const base = path.basename(f, ext).replace(/\s+-\s+\d{3,4}p$/i, '');
  console.log(`\n${path.basename(f)}: ${info.width}x${info.height} ${info.codec_name}, ${(info.duracion / 60).toFixed(0)} min → original = ${etq}p`);
  const alturas = opt.alturas.filter(h => h < info.height - 40);
  if (!alturas.length) { console.log('   nada que generar: el original ya es la calidad más baja pedida'); return; }
  const claves = clavesDe(f);
  const lista = cortes(claves, opt.separacion);
  const huecos = lista.slice(1).map((t, i) => t - lista[i]);
  console.log(`   ${claves.length} fotogramas clave en el original; ${lista.length} cortes comunes (máx. ${Math.max(...huecos, 0).toFixed(1)} s entre cortes)`);
  if (Math.max(...huecos, 0) > 12) console.log('   aviso: el original tiene huecos largos sin fotograma clave; los segmentos serán desiguales');
  for (const h of alturas) {
    const dst = path.join(dir, `${base} - ${h}p${ext}`);
    if (existsSync(dst) && !opt.sobrescribir) { console.log(`   ${h}p ya existe, se deja (usa --sobrescribir)`); continue; }
    console.log(`   ${h}p → ${path.basename(dst)}`);
    if (opt.prueba) continue;
    const tmp = dst + '.parcial' + ext;
    await ejecutar('ffmpeg', argsVersion(f, tmp, h, lista), info.duracion);
    renameSync(tmp, dst);
  }
  const nuevo = path.join(dir, `${base} - ${etq}p${ext}`);
  if (opt.renombrar && path.resolve(nuevo) !== path.resolve(f)) {
    console.log(`   original → ${path.basename(nuevo)}`);
    if (!opt.prueba) renameSync(f, nuevo);
  }
}

for (const f of archivos) {
  try { await preparar(f); } catch (e) { console.error(`   error con ${f}: ${e.message}`); process.exitCode = 1; }
}
