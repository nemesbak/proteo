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
