# Contribuir a Proteo

Gracias por pasarte. Unas pocas normas para que todo vaya fluido:

## Antes de programar

Abre un issue (o comenta en uno) contando qué quieres cambiar. Así evitamos que trabajes en algo que ya está en marcha o que choca con otra idea.

## El proyecto

- Todo el cliente vive en `src/index.html`: estilos, marcado y lógica. Es a propósito, para que se pueda desplegar copiando una carpeta.
- Sin frameworks ni paso de compilación. Si añades una dependencia, que sea porque de verdad compensa.
- Los textos de la interfaz están en castellano.

## Pruebas

```bash
npm install
npx playwright install chromium
npm test
```

Las pruebas usan un servidor Emby/Jellyfin simulado (`tests/servidor-falso.js`). Si tu cambio toca una llamada nueva a la API, añádela allí.

Si tocas la reproducción, pruébala también contra un servidor real e indícalo en el pull request. Hay pruebas preparadas para eso:

```bash
PROTEO_SRV=https://tu.servidor PROTEO_USER=usuario PROTEO_PASS=contraseña npx playwright test real
```

Usa una cuenta de pruebas que vea al menos un título con varias versiones. En el repositorio, el flujo «Servidores reales» las ejecuta cada noche si están configurados los secretos `PROTEO_EMBY_*` y `PROTEO_JELLYFIN_*`.

## Commits

Mensajes cortos, en castellano, en presente: «Recuerda el volumen entre episodios», no «cambios varios».

## Versiones

Seguimos [versionado semántico](https://semver.org/lang/es/). Los cambios se apuntan en [CHANGELOG.md](CHANGELOG.md).
