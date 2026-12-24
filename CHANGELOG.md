# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado [semántico](https://semver.org/lang/es/).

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
