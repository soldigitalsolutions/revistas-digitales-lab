# Checklist de Release — Laboratorio

Este documento describe verificaciones locales para el laboratorio. No usar como
evidencia de despliegue en producción hasta completar las pruebas y migrar el
cambio a una rama/repo de pruebas.

## Pruebas locales

- [ ] `/` (`index.html`): confirma que la vista pública sigue cargando catálogos,
  medios de pago y el botón "Compartir Kiosco"; comprueba que "Gestionar Kiosco"
  abre `./admin.html`.
- [ ] `/admin.html`: verifica carga inicial, CRUD, importación/exportación,
  borrador local, restauración desde JSON y estado de OneSignal.
- [ ] `data/catalogos.json`: valida JSON y revisa que las claves y enlaces sean
  esperados.
- [ ] `data/settings.json`: valida JSON y confirma que solo contiene ajustes
  públicos (sin contraseña, secretos o claves privadas).
- [ ] `js/admin-export.js`: prueba exportación `sol-admin-export.json`, importación
  válida e importación inválida; confirma que la contraseña legacy no se exporta.
- [ ] `js/admin-core.js`: prueba agregar, editar, eliminar, configuración,
  borrador `sol_admin_draft_v1` y "Restaurar desde JSON".
- [ ] `js/onesignal-config.js`: confirma que no carga SDK sin App ID válido;
  prueba UUID válido/inválido, query/memoria y que no hay REST API keys.
- [ ] OneSignal: la vista previa debe estar deshabilitada sin App ID y únicamente
  mostrar un payload local cuando haya un UUID válido; no se debe enviar nada
  desde esta pantalla.

### Corte final de OneSignal (cuando se use el dominio HTTPS definitivo)

1. Validar App ID, origen autorizado y configuración Web Push en OneSignal.
2. Crear/registrar `OneSignalSDKWorker.js` y `OneSignalSDKUpdaterWorker.js`
   únicamente en la raíz pública HTTPS definitiva.
3. Verificar HTTPS, permisos del navegador y scope `/`; después probar suscripción
   y baja sin enviar campañas reales.
4. No activar trabajadores ni push real desde el laboratorio hasta completar esos
   pasos en el dominio definitivo.

## Activos protegidos

Antes de cerrar el laboratorio, verifica que no tengan cambios:

- [ ] `banner-social.jpg`
- [ ] `banner-social.png`
- [ ] `manifest.json`
- [ ] `sw.js`

Confirma además que ambos banners siguen presentes y que las URLs públicas
responden HTTP 200. No renombrar ni eliminar activos sociales.

## Migración a rama/repo de pruebas

1. No trabajar directamente sobre `soldigitalsolutions/revistas-digitales`.
2. Crear una rama nueva en un fork o repo de pruebas (por ejemplo,
   `lab/release-verificacion`) y empujar allí los cambios.
3. Revisar `git diff --check`, `git diff --stat` y el diff completo antes de
   crear el commit.
4. Preparar el sitio de pruebas con el mismo nombre de rutas y ejecutar todos
   los puntos anteriores sobre HTTP/HTTPS.
5. Verificar caché/Service Worker y navegación privada; limpiar el registro solo
   si el entorno de pruebas lo requiere y no afecta al laboratorio.
6. Obtener aprobación y documentar diferencias entre laboratorio y producción;
   recién entonces crear una rama/PR hacia
   `soldigitalsolutions/revistas-digitales`.
7. Antes de tocar producción, confirmar App ID, origen autorizado, activos,
   configuración PWA y ausencia de secretos en el diff.
