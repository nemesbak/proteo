# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado [semántico](https://semver.org/lang/es/).

## [0.16.2] - 2026-12-29

### Arreglado
- En «Administrar servidor», la lista de aparatos se refresca cada pocos segundos y borraba el mensaje que se estaba escribiendo. Ahora se conservan el texto y el cursor.

## [0.16.1] - 2026-12-27

### Arreglado
- En una tele 1080p el código de Quick Connect quedaba fuera de la pantalla. Ahora, mientras se ve el código, se ocultan el usuario y la contraseña, y aparece un botón para cancelar.
- Cada APK salía firmado con una clave distinta, así que Android no dejaba instalar una versión encima de otra. A partir de esta versión todas llevan la misma firma. Quien tenga instalada una anterior tiene que desinstalarla una última vez.

## [0.16.0] - 2026-12-27

### Añadido
- Entrar con código en Jellyfin (Quick Connect). La tele enseña seis cifras y se aprueban desde el móvil o el navegador donde ya tienes la sesión abierta. Así no hace falta escribir la contraseña con el mando. Emby no tiene esta función y lo avisa.

## [0.15.1] - 2026-12-26

### Arreglado
- En las películas descargadas no se podía adelantar ni atrasar bien. El servidor interno de Capacitor no salta a la posición pedida y con archivos de más de 2 GB calcula mal el tamaño. Ahora la app sirve sus descargas con peticiones por rangos completas.

## [0.15.0] - 2026-12-25

### Añadido
- **Activar y desactivar cuentas** desde Administrar servidor. Desactivar pide un segundo toque. Solo cambia ese ajuste y deja igual el resto de permisos de la cuenta. Ni las cuentas de administrador ni la tuya propia se pueden desactivar.

## [0.14.1] - 2026-12-25

### Añadido
- Lo que ves sin conexión cuenta en el servidor en cuanto vuelve la red: la posición para seguir en otro aparato y, si lo terminaste, marcado como visto.

### Arreglado
- Si cerrabas el reproductor justo al abrirlo, la pantalla completa entraba un instante después y la app dejaba de responder a los toques.

## [0.14.0] - 2026-12-25

### Añadido
- **Descargas para ver sin conexión** (app de Android): botón de descarga en la ficha de las películas y junto a cada episodio.
  - El servidor solo reempaqueta a MP4, sin recodificar el vídeo. Se baja la mejor versión que el móvil sabe reproducir hasta la calidad elegida (720p, 1080p o máxima), con el audio en tu idioma, tus subtítulos y el cartel.
  - Usa el gestor de descargas de Android: sigue con la app cerrada, se reanuda sola y avisa al terminar.
  - Por defecto solo baja con wifi; se puede permitir usar datos móviles. Antes de empezar comprueba que hay sitio.
  - Página **Descargas** con el progreso, ver o seguir por donde ibas, y borrar.
  - Si abres la app sin conexión, va directa a tus descargas.

## [0.13.0] - 2026-12-25

### Añadido
- **Aparatos y mando** (menú de la cuenta): tus otros aparatos abiertos (tele, móvil, app oficial…), con lo que están viendo. Desde aquí se pausan, se adelantan o atrasan 10 s y se paran. Se refresca cada 5 s solo mientras la página está a la vista.
- **Administrar servidor** (solo cuentas de administrador):
  - quién está viendo ahora en todo el servidor, con mensajes a cualquier aparato y el mismo mando a distancia;
  - bibliotecas: buscar archivos nuevos en todas o escanear una;
  - tareas programadas: estado, última ejecución, ejecutar o detener;
  - usuarios ordenados por última actividad.

## [0.12.0] - 2026-12-25

### Añadido
- **Ver en la tele**:
  - **Chromecast** desde navegadores Chrome. Envía la película por donde va y los mandos de Proteo (pausa, ±10 s, barra) controlan la tele. La pieza de Google para Cast solo se descarga al pulsar el botón.
  - **AirPlay** desde Safari, con el selector del sistema.
- Mientras se envía, la pantalla muestra «Viendo en …» con «Dejar de enviar», que devuelve la reproducción al aparato en el mismo punto.

## [0.11.0] - 2026-12-25

### Añadido
- **Marcar como visto o no visto** desde la ficha (en una serie, la serie entera).
- En el panel del reproductor:
  - **velocidad** de 0,75× a 2×, que se mantiene al pasar al siguiente episodio;
  - **tamaño de los subtítulos** (pequeños, normales, grandes), que se recuerda;
  - **retraso de subtítulos** en pasos de medio segundo, para cuando van desfasados;
  - **temporizador**: 15, 30 o 60 minutos, o «al terminar» (no pasa al siguiente episodio).
- Al salir del reproductor la velocidad vuelve a normal y el temporizador se quita.

## [0.10.0] - 2026-12-25

### Añadido
- **Explorar**: todo el catálogo en una rejilla. Se elige qué ver (películas, series, colecciones o listas), el género y el orden (recientes, A-Z, más nuevas, mejor valoradas o al azar), y hay un interruptor para ver solo lo que no has visto. Carga por páginas de 60 mientras bajas, así que aguanta bibliotecas de miles de títulos.
- Las colecciones y las listas de reproducción se abren como una página propia, también por páginas, y «atrás» devuelve a Explorar con los filtros como estaban.

## [0.9.1] - 2026-12-25

### Mejorado
- **Menos consumo en teles y móviles modestos**: fuera todos los desenfoques de fondo (`backdrop-filter`), que son de lo más caro de dibujar encima del vídeo; los paneles usan fondos casi opacos y se ven igual.
- La barra de progreso se mueve con escalados en vez de cambiar tamaños, y no se redibuja mientras los mandos están ocultos.
- Las tarjetas que cargan laten con opacidad en vez de repintar un degradado.
- `npm run medir`: mide fotogramas y CPU de la portada y el reproductor con la CPU frenada ×6.

## [0.9.0] - 2026-12-25

### Cambiado
- **Reproductor al estilo Netflix**: barra con el tiempo restante a la derecha; debajo, reproducir, ±10 s y volumen a la izquierda, y siguiente, audio/subtítulos y pantalla completa a la derecha. Ya no hay botones encima de la imagen.
- Arriba solo quedan volver y el título; la calidad en uso y la red se ven en el panel de ajustes.
- El volumen se despliega al pasar el ratón.

### Añadido
- Efectos cortos (unos 200 ms): los mandos aparecen deslizándose, un icono confirma la pausa, una onda marca cada salto de 10 s (también con doble toque en el móvil) y el panel de ajustes entra suave. Se desactivan si el sistema pide reducir el movimiento.

## [0.8.2] - 2026-12-24

### Arreglado
- **Aparatos sin HEVC** (muchos móviles, teles antiguas, navegadores sin aceleración): Proteo intentaba la versión 4K en HEVC y el vídeo se quedaba parado. Ahora solo usa las versiones que el aparato sabe descodificar y, si no hay ninguna, avisa en vez de quedarse esperando.
- Los errores de reproducción ya no se reintentan sin fin: dos intentos y aviso.

### Pruebas
- Las pruebas nocturnas contra un Emby y un Jellyfin reales ya están activas: entran, reproducen en modo adaptativo, cambian de calidad y comprueban las miniaturas. Los registros públicos tapan cualquier token.

## [0.8.1] - 2026-12-24

### Arreglado
- **Jellyfin 10.11+ y el token en la dirección.** Jellyfin ya no acepta el antiguo `api_key`; Proteo usa `ApiKey` en vídeo, subtítulos y tráileres (Emby sigue con `api_key`).
- **Modo adaptativo en Jellyfin con HEVC y AV1:** los trozos se piden en fMP4 en lugar de MPEG-TS, que no admite AV1; el vídeo se sigue copiando sin recodificar.
- Si el servidor responde con un error al pedir una calidad, esa calidad se descarta en vez de romper la reproducción.

## [0.8.0] - 2026-12-24

### Añadido
- **Memoria por serie.** Si en un episodio cambias el audio (por ejemplo a versión original) o los subtítulos, el resto de episodios de esa serie empiezan igual. Cada serie recuerda lo suyo; las películas siguen la preferencia general.
- **Miniaturas al buscar.** Al pasar por la barra de tiempo aparece la imagen de ese momento: con Emby lee su archivo BIF y con Jellyfin sus mosaicos «trickplay». Solo si el servidor las ha generado (en Emby: «Miniaturas de vista previa» de la biblioteca; en Jellyfin: tarea «Generar imágenes trickplay»). También al saltar con las flechas o el mando.
- **`tools/preparar-versiones.mjs`** (`npm run versiones`): crea las versiones 1080p/720p/480p de una película con los fotogramas clave en los mismos instantes que el original, sin recodificarlo: copia todos sus fotogramas clave, así cualquier servidor trocea las versiones igual. Copia audio y subtítulos, y admite codificación por gráfica.

## [0.7.1] - 2026-12-24

### Arreglado
- **Modo adaptativo en Jellyfin.** Jellyfin 10.11+ devolvía un vídeo continuo en lugar de HLS para cada versión, y el cambio de calidad no podía funcionar. Ahora Proteo pide directamente su `master.m3u8` con copia de vídeo. Comprobado en un servidor real: las cuatro versiones salen alineadas (767 segmentos de 6 s en cada una) y sin recodificar.

### Cambiado
- Botones con más presencia: el foco del mando los ilumina, se hunden al pulsar y «Entrar» muestra un círculo de carga.

### Añadido
- Prueba automática que monta la emisión adaptativa en Emby y en Jellyfin simulados.
- Pruebas nocturnas contra servidores reales (se activan con secretos del repositorio).

## [0.7.0] - 2026-12-24

### Añadido
- App de Android y Android TV (Capacitor): icono y banner propios, barras del sistema oscuras, entrada en el lanzador de la tele.
- El botón atrás del móvil o del mando cierra el reproductor y la ficha antes de salir de la app.
- La APK se compila sola en cada cambio y se adjunta a cada versión.
- `npm run falso`: servidor Emby/Jellyfin simulado para probar a mano.

### Arreglado
- Con el mando, la fila enfocada queda siempre centrada en pantalla.
- En Android, las imágenes de servidores `http` de la red local ya no se bloquean.

## [0.6.0] - 2026-12-24

Primera versión pública con el nombre Proteo.

### Añadido
- Configuración opcional `config.js` para preconfigurar servidores y ocultar carpetas o bibliotecas.
- Pruebas automáticas con un servidor Emby/Jellyfin simulado, en escritorio y móvil.
- Demo publicada en GitHub Pages.

### Cambiado
- Elegir una calidad a mano cambia al instante, sin esperar a lo que ya estaba cargado.

## [0.5.0] - 2026-12-23

### Añadido
- Soporte de Jellyfin, con detección automática del tipo de servidor.
- Varias cuentas por aparato y cambio rápido entre ellas.
- Tráiler local de fondo en la ficha.
- Pantalla de carga, controles centrados e «Estás viendo…» al pausar.
- Instalable como app (PWA).

### Arreglado
- El audio se limita a 5.1: AAC 7.1 convertido por el servidor atascaba la reproducción.

## [0.4.0] - 2026-12-23

### Añadido
- Motor adaptativo con las versiones múltiples de Emby.
