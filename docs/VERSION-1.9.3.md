# SIABUC Helpdesk 1.9.3

Distribución conjunta para Linux y Windows con configuración SMTP desde Notificaciones y selección persistente del origen de sus parámetros.

## Configuración de correo

- Una instalación nueva utiliza `.env` y mantiene el envío desactivado por defecto. Actualizar desde 1.9.2 conserva el entorno existente.
- El administrador puede guardar un perfil web y elegir una sola modalidad: SMTP externo o Postfix interno (`smtp:25`).
- Guardar no activa el perfil. El check **Utilizar configuración web** lo activa; desmarcarlo vuelve a `.env` sin borrar los valores ni la contraseña guardada. La elección persiste al reiniciar.
- Las contraseñas externas se guardan cifradas con AES-GCM y no se devuelven en la API. Dejar la contraseña vacía conserva la anterior únicamente cuando coinciden servidor, puerto, usuario y seguridad.
- `MAIL_ENABLED`, pausa, reintentos y frecuencia mantienen su función. Postfix debe estar iniciado y su hostname/relay continúa administrándose mediante `.env` y los scripts.

La [guía SMTP web](SMTP-WEB.md) describe la activación, las claves de cifrado y la prueba al correo del propio administrador. El alcance funcional de 1.9.2 se conserva: los módulos retirados siguen excluidos.

## Actualización

Conserve `.env`, `COMPOSE_PROJECT_NAME` y los volúmenes. Compile el código nuevo y detenga la instalación anterior antes de arrancar 1.9.3. Flyway añade V33 (perfil SMTP) y V34 (selector del origen), sin reescribir migraciones anteriores. V34 conserva la selección web en instalaciones que ya hubieran utilizado V33.

Conserve estable `MAIL_CONFIG_KEY` y guárdela de forma privada junto con la configuración de recuperación. Si no se define, se utiliza `DB_PASSWORD`; cambiar esa clave puede impedir descifrar el perfil web. La versión corrige la selección del constructor de `MailConfig` durante el arranque de Spring y mantiene la prueba histórica de V32 acotada a esa migración.

## Distribución y validación

El ZIP se genera con `python3 scripts/release-1.9.3.py --package --output release-output`. Incluye fuentes, documentación, seis pares de lanzadores `.sh`/`.bat`, ejemplos de configuración y un manifiesto SHA-256. Excluye `.env`, dependencias instaladas, bases de datos y archivos de ejecución. Se acompaña de su suma de verificación.

La [PR #62](https://github.com/rodolfo99/helpdesk-siabuc/pull/62) registra el SHA validado y los resultados de Java 17/PostgreSQL 17, operaciones y SMTP, frontend, navegador con API simulada, lanzadores nativos Windows, imágenes y actualización de contenedores. Las pruebas de envío usan un servidor SMTP local de prueba; no acreditan entrega final con una cuenta real de Gmail o con el relay de la instalación.
