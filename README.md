<div align="center">

<img src="src/icon.svg" width="88" alt="">

# Proteo

**Un cliente para Emby y Jellyfin que cambia de calidad solo, como Netflix.**

[![Pruebas](https://github.com/nemesbak/proteo/actions/workflows/ci.yml/badge.svg)](https://github.com/nemesbak/proteo/actions/workflows/ci.yml)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue)
![Sin dependencias](https://img.shields.io/badge/instalaci%C3%B3n-un%20HTML-ff4f5a)

</div>

---

En la mitología griega, Proteo era un dios del mar que cambiaba de forma a voluntad. Este cliente hace algo parecido con tus películas: si la conexión va bien, ves 4K; si baja, pasa a 1080p o a 720p **sin cortar la reproducción**; y cuando la red se recupera, vuelve a subir. Tú no tocas nada.

Emby y Jellyfin ya permiten tener [varias versiones de una misma película](https://jellyfin.org/docs/general/server/media/movies/#multiple-versions) (`Película - 2160p.mkv`, `Película - 1080p.mkv`…), pero sus apps te obligan a elegir una antes de darle a reproducir y a quedarte con ella. Proteo las usa todas a la vez.

## Lo que lo hace distinto

- **Calidad adaptativa de verdad.** Junta todas las versiones de un título en una sola emisión y deja que el reproductor salte entre ellas según tu conexión. Sin pausas ni pantallazos negros.
- **El audio correcto, sin preguntar.** Elige la mejor pista que tu aparato puede reproducir *sin convertir*: si tu navegador no entiende AC3 o E-AC3, coge AAC 5.1 en tu idioma antes que pedirle al servidor que recodifique.
- **Emby y Jellyfin, la misma app.** Escribe la dirección y Proteo averigua solo qué servidor es. Puedes guardar varias cuentas, de uno y otro, y cambiar entre ellas sin volver a escribir la contraseña.
- **Se siente como una app de streaming.** Portada con cabecera que rota, «Seguir viendo», Mi lista, fichas con tráiler de fondo, saltar intro y créditos, siguiente episodio con cuenta atrás, «Estás viendo…» al pausar.
- **Pensada para cualquier pantalla.** Ratón, táctil (doble toque para saltar 10 s) y mando a distancia con navegación por flechas.
- **Ligera.** Es un único archivo HTML. Se instala como app (PWA), abre al instante y no guarda nunca ni vídeo ni datos de tu servidor.

## Compatibilidad

| | Emby | Jellyfin |
|---|:---:|:---:|
| Entrar, portada, buscar, fichas, series | ✅ | ✅ |
| Seguir viendo y progreso sincronizado | ✅ | ✅ |
| Mi lista (favoritos) y Me gusta | ✅ | ✅ |
| Saltar intro y créditos | ✅ capítulos con marcador¹ | ✅ segmentos de medios |
| Tráileres locales | ✅ | ✅ |
| Subtítulos de texto | ✅ | ✅ |
| **Calidad adaptativa entre versiones** | ✅ probado | ✅ comprobado en el servidor |

¹ Los que crean complementos como *Credits Marker* o *Intro Skipper*.

| Aparato | Funciona | Adaptativo |
|---|:---:|:---:|
| Chrome, Edge, Firefox (PC y Mac) | ✅ | ✅ |
| Android (Chrome) | ✅ | ✅ |
| **App de Android** (móvil) | ✅ | ✅ |
| **App de Android TV** (mando) | ✅ | 🧪 |
| iPhone e iPad (Safari) | ✅ | ❌ una sola versión² |
| Smart TV con navegador moderno | 🧪 | 🧪 |

² Safari en iOS no deja montar la emisión a medida que necesita el cambio de calidad, así que allí se reproduce la mejor versión que el aparato aguanta.

**Lo que conviene saber antes de quejarse** (lo digo por experiencia):

- Los navegadores de escritorio no decodifican AC3, E-AC3, DTS ni TrueHD en su mayoría. Proteo lo detecta y elige otra pista; si no hay ninguna compatible, el servidor la convierte a AAC (eso sí gasta CPU).
- Un remux 4K HDR de 60 Mb/s puede atascar al decodificador del navegador aunque la red vaya sobrada. Proteo lo detecta y te lo dice en vez de quedarse girando. La solución es tener también una versión 1080p: el modo adaptativo bajará a ella.

## Probarlo

**Ya montado:** abre la [demo](https://nemesbak.github.io/proteo/) y escribe la dirección de tu servidor. Tu servidor tiene que permitir peticiones desde otro dominio (CORS): Jellyfin lo hace por defecto; en Emby depende de la configuración de tu proxy.

**App de Android y Android TV:** descarga la APK de la [última versión](https://github.com/nemesbak/proteo/releases/latest) e instálala. En la tele aparece en el lanzador con su propio banner y se maneja entera con el mando: las flechas mueven el foco, OK abre y «atrás» cierra la ficha o el reproductor antes de salir.

**En tu propio servidor** (recomendado): copia la carpeta `src/` a cualquier web estática, por ejemplo junto a tu Emby o Jellyfin detrás del mismo proxy. Así no hay CORS que configurar.

```bash
git clone https://github.com/nemesbak/proteo.git
cd proteo
npm install
npm start          # http://localhost:4173
npm run falso      # servidor Emby simulado en :8097 (contraseña «buena»)
npm run android    # compila la APK (necesita el SDK de Android y JDK 21)
```

### Preconfigurarlo para tu gente

Copia `src/config.example.js` como `src/config.js` y pon tus servidores. Aparecerán como botones en la pantalla de entrada, para que tus usuarios no tengan que escribir ninguna dirección. `config.js` no se sube al repositorio.

```js
window.PROTEO = {
  servers: [
    { name: 'Emby', url: 'https://emby.tudominio.com' },
    { name: 'Jellyfin', url: 'https://jellyfin.tudominio.com' }
  ],
  hidePaths: 'pruebas|interno',   // oculta lo que esté en estas carpetas
  hideLibraries: 'música'         // bibliotecas que no salen en la portada
};
```

## Preparar tus películas para el modo adaptativo

No hace falta nada especial en el servidor: solo varias versiones con el nombre que indica la guía oficial.

```
Películas/
└── Dune (2021)/
    ├── Dune (2021) - 2160p.mkv
    ├── Dune (2021) - 1080p.mkv
    ├── Dune (2021) - 720p.mkv
    └── Dune (2021) - 480p.mkv
```

Para que el salto sea perfecto, **las versiones deben tener los fotogramas clave en los mismos instantes**. Si las generas tú, fija el intervalo:

```bash
ffmpeg -i original.mkv -map 0 -c:a copy -c:s copy \
  -c:v libx265 -vf scale=-2:1080 -crf 22 \
  -x265-params "keyint=48:min-keyint=48:scenecut=0" \
  "Dune (2021) - 1080p.mkv"
```

Más detalles en [docs/adaptativo.md](docs/adaptativo.md).

## Cómo funciona por dentro

1. Proteo pide al servidor la información de reproducción de **cada versión** y una emisión HLS en la que el vídeo se copia tal cual (sin recodificar).
2. Con eso construye en el navegador una lista maestra HLS propia, con el ancho de banda, la resolución y los códecs de cada versión.
3. [hls.js](https://github.com/video-dev/hls.js) reproduce esa lista y mide la red constantemente. Como los segmentos de todas las versiones empiezan en el mismo segundo, puede cambiar de una a otra entre segmento y segmento.

Así el servidor no tiene que preparar nada ni gastar CPU en vídeo: solo empaqueta.

## Hoja de ruta

Las ideas grandes viven en los [issues](https://github.com/nemesbak/proteo/issues). Lo próximo:

- Vista previa en la barra de tiempo (miniaturas del servidor).
- Recordar idioma y subtítulos por serie.
- Herramienta para generar las versiones alineadas desde el servidor.
- Probar a fondo el modo adaptativo en Jellyfin.

## Contribuir

Las propuestas y los fallos son bienvenidos; lee [CONTRIBUTING.md](CONTRIBUTING.md). Si algo no te funciona, abre un issue con tu servidor, tu aparato y el archivo: con eso casi siempre se encuentra.

## Licencia

[MIT](LICENSE). Proteo no está afiliado a Emby ni a Jellyfin; solo habla con ellos.
