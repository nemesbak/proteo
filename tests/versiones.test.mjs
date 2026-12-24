// Prueba de tools/preparar-versiones.mjs con node:test y ffmpeg.
// Crea un vídeo con fotogramas clave irregulares y comprueba que las
// versiones generadas los tienen exactamente en los mismos instantes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const hay = spawnSync('ffmpeg', ['-version']).status === 0;
const HERRAMIENTA = path.resolve('tools/preparar-versiones.mjs');
const claves = f => spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-skip_frame', 'nokey',
  '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.replace(/,/g, '').trim()
  // El primer fotograma puede empezar un fotograma tarde según la versión de ffmpeg
  // (retardo del codificador en Matroska); lo que importa son los cortes de después.
  .split('\n').slice(1).join('\n');

test('las versiones copian los fotogramas clave del original', { skip: !hay && 'sin ffmpeg' }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'proteo-'));
  try {
    const src = path.join(dir, 'Prueba (2024).mkv');
    // GOP variable (scenecut + keyint_min) a 23,976 fps: el caso difícil.
    const g = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=24000/1001:d=20',
      '-f', 'lavfi', '-i', 'sine=d=20', '-c:v', 'libx264', '-g', '48', '-keyint_min', '12', '-c:a', 'aac', src]);
    assert.equal(g.status, 0, String(g.stderr));
    const r = spawnSync(process.execPath, [HERRAMIENTA, src, '--alturas', '480,360', '--codec', 'h264', '--renombrar'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const nombres = readdirSync(dir).sort();
    assert.deepEqual(nombres, ['Prueba (2024) - 360p.mkv', 'Prueba (2024) - 480p.mkv', 'Prueba (2024) - 720p.mkv']);
    const ref = claves(path.join(dir, 'Prueba (2024) - 720p.mkv'));
    assert.ok(ref.split('\n').length > 3);
    for (const n of nombres) assert.equal(claves(path.join(dir, n)), ref, n);
    // --prueba no toca nada
    const p = spawnSync(process.execPath, [HERRAMIENTA, path.join(dir, 'Prueba (2024) - 720p.mkv'), '--alturas', '240', '--prueba'], { encoding: 'utf8' });
    assert.equal(p.status, 0);
    assert.equal(readdirSync(dir).length, 3);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
