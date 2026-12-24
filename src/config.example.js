// Copia este archivo como config.js (junto a index.html) para preconfigurar tu instalación.
// config.js no se sube al repositorio: es solo tuyo.
window.PROTEO = {
  // Botones de servidor en la pantalla de entrada. Siempre se añade «Otro» para escribir una dirección.
  servers: [
    { name: 'Emby', url: 'https://emby.example.com' },
    { name: 'Jellyfin', url: 'https://jellyfin.example.com' }
  ],
  // Expresión regular: se ocultan los elementos cuya ruta en disco coincida (carpetas internas, pruebas…).
  hidePaths: '',
  // Expresión regular extra: bibliotecas que no salen en la portada.
  hideLibraries: ''
};
