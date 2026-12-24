# El modo adaptativo, en detalle

## Qué necesita

- Un título con **dos o más versiones** de vídeo (archivos con sufijo `- 2160p`, `- 1080p`, etc. en la misma carpeta).
- Un navegador con Media Source Extensions (todos los de escritorio y Android; no Safari en iPhone).

Si falta cualquiera de las dos cosas, Proteo reproduce una sola versión como cualquier otro cliente.

## Por qué tienen que estar alineadas

El cambio de calidad ocurre entre segmentos. El servidor corta cada versión en trozos de unos 6 segundos, siempre en un fotograma clave. Si las versiones tienen los fotogramas clave en sitios distintos, los trozos no coinciden y el salto produce un pequeño tirón o repite un instante.

Con un intervalo fijo (`keyint=min-keyint`, `scenecut=0`) todas las versiones cortan en el mismo sitio. Un valor de 2 segundos (48 a 24 fps) es un buen equilibrio.

## Cómo elige el audio

1. Toma el idioma de la pista que el servidor marca por defecto.
2. Entre las pistas de ese idioma, prefiere las que el aparato reproduce sin conversión y, dentro de esas, la de más canales (hasta 5.1).
3. Busca la pista equivalente en cada versión, porque no todas tienen las pistas en el mismo orden.

El máximo es 5.1 a propósito: algunos navegadores se atascan con AAC 7.1 convertido al vuelo.

## Cambiar a mano

En el panel del reproductor puedes fijar una calidad. El cambio es inmediato: se descarta lo que ya estaba cargado y se pide la nueva versión desde el punto actual. «Automática» devuelve el control al reproductor.

## Preparar las versiones con `tools/preparar-versiones.mjs`

Para que el cambio de calidad sea limpio, todas las versiones deben tener los fotogramas clave en los mismos instantes. La herramienta lo consigue **sin recodificar el original**: lee dónde están sus fotogramas clave y codifica las versiones pequeñas forzando cortes justo ahí.

```bash
npm run versiones -- "/media/peliculas/Pelicula (2024)/Pelicula (2024).mkv" --renombrar
# → Pelicula (2024) - 2160p.mkv (el original, renombrado)
#   Pelicula (2024) - 1080p.mkv, - 720p.mkv, - 480p.mkv
```

Opciones útiles: `--alturas 1080,720` para elegir calidades, `--codec h264` para aparatos antiguos, `--encoder hevc_nvenc` (o `hevc_qsv`, `hevc_vaapi`) para usar la gráfica, y `--prueba` para ver qué haría sin tocar nada. El audio y los subtítulos se copian tal cual.

Necesita `ffmpeg` y `ffprobe` en el PATH.

> **Comprobado con Jellyfin:** con los fotogramas clave idénticos, las cuatro versiones salen con la misma lista de trozos (mismos cortes al milisegundo). Si tras copiar las versiones Jellyfin devuelve una lista de un solo trozo, aún no ha analizado los archivos: lanza «Actualizar metadatos → búsqueda completa» sobre la película.
