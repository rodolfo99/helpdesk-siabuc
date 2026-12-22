# SIABUC Helpdesk 1.9.4

Esta actualización conserva los dos portales, el esquema V34 y la selección de correo de 1.9.3. No requiere convertir volúmenes ni cambiar las cuentas. No se reincorporan los módulos retirados.

## Cambios

- La imagen de PostgreSQL 17 recompila `gosu` con Go 1.27.5. El [escaneo de la base anterior](https://github.com/rodolfo99/helpdesk-siabuc/actions/runs/50910722656/job/157154420011) detectó cinco alertas altas en la biblioteca estándar de Go 1.27.3. La versión propuesta en el [PR 57](https://github.com/rodolfo99/helpdesk-siabuc/pull/57) no alcanzaba la corrección. El comando de compilación Docker ahora prepara también la imagen de base de datos.
- Angular y compiler-cli pasan a 22.3.3, con build y CLI 22.3.1, TypeScript 6.0.3 y tslib 2.9.1. El [PR 70](https://github.com/rodolfo99/helpdesk-siabuc/pull/70) ya había integrado las actualizaciones de los PR 68 y 69. Se corrige el [conflicto del PR 74](https://github.com/rodolfo99/helpdesk-siabuc/actions/runs/49779932541/job/153360238179) sin forzar npm. Dependabot separa TypeScript del grupo Angular y admite parches de 6.0. Revisar el límite al cambiar el compilador.
- Spring Boot 4.2.0, Java 17 y Maven 3.9. Las compilaciones Docker y de CI reintentan descargas Maven ante [límites HTTP 429](https://github.com/rodolfo99/helpdesk-siabuc/actions/runs/50968299377/job/157347193907) y otros errores de transporte temporales. Esperan 15 y 45 segundos y se detienen al tercer fallo. Los errores de compilación y de pruebas detienen la ejecución. Node 24.24.0 construye el cliente y Nginx 1.30.9 lo sirve. Sigue vigente la redirección relativa a `/poliza`. No se actualiza a PostgreSQL 19, Java 27, Node 26 ni TypeScript 7.
- Mailpit 1.35.1 sigue siendo opcional. Playwright 1.66.0 incorpora un [recorrido de soporte con servicios reales](../tests/e2e/README.md#soporte-con-api-real). CI usa setup-node 6 y setup-python 7.
- El empaquetador comprueba las versiones de npm y Maven, el nombre del JAR, los archivos de instalación, el CRC y el contenido de los fuentes.

## Actualización desde 1.9.3

1. Comprueba el SHA-256 del ZIP y descomprímelo en una carpeta nueva. Conserva la carpeta anterior y una copia de recuperación de tus datos antes de intervenir.
2. Copia tu archivo privado `.env` a la nueva carpeta `siabuc-helpdesk`. Conserva `COMPOSE_PROJECT_NAME`, los volúmenes y `MAIL_CONFIG_KEY`. Si no definiste esa clave, conserva `DB_PASSWORD`, de la que depende el cifrado del perfil SMTP.
3. Desde la nueva carpeta, ejecuta `bash compilar.sh --docker` o `compilar.bat`. Si falla, conserva la instalación anterior en servicio.
4. Detén la versión anterior desde su carpeta con `bash detener.sh` o `detener.bat`. En la nueva, ejecuta `bash iniciar.sh` o `iniciar.bat`. No borres volúmenes ni inicies dos versiones sobre la misma base.
5. Abre `/poliza/admin` y `/poliza` en el puerto de tu instalación. Verifica un ticket existente, sus adjuntos y el origen SMTP en Notificaciones antes de reanudar el servicio.

Si necesitas volver a 1.9.3, detén la nueva instalación y reconstruye e inicia la anterior con la misma configuración y sus volúmenes. Volver a la imagen anterior también recupera sus riesgos conocidos. Para instalaciones anteriores a 1.9.3 revisa [el alcance](ALCANCE-ACTUAL.md) y [los cambios SMTP](VERSION-1.9.3.md).

## Validación y distribución

En la preparación local se ejecutaron 6 pruebas unitarias Java y 165 de integración con Java 17 y PostgreSQL 17.12, 36 de operación, 14 SMTP y 9 del cliente. También se compiló Angular, se verificó el proxy de desarrollo y se ejecutaron las dos suites de navegador con API simulada (4 y 7 escenarios). Las dos auditorías npm informaron cero vulnerabilidades en esa ejecución.

El recorrido adicional en Chromium con Angular de desarrollo, el JAR 1.9.4 y PostgreSQL 17.12 verificó los perfiles de acceso, el ciclo del ticket, los bytes del adjunto, la cita, la invalidación de sesión al restablecer la contraseña y el selector SMTP. Se usaron registros ficticios, sin entrega externa. Al iniciar el JAR 1.9.4 sobre una base de prueba creada con 1.9.3, Flyway mantuvo V34 sin nuevas migraciones. Se verificaron la cuenta administrativa, el ticket, el historial, los saldos y el perfil web con autenticación SMTP y envío desactivado.

Para Nginx, contenedores, Trivy y Windows consulta las comprobaciones de GitHub del commit que vayas a instalar.

Desde un checkout Git, ejecuta `python3 scripts/release-1.9.4.py --package --output release-output`. El paquete conjunto contiene fuentes para Linux y Windows, seis pares de lanzadores y el manifiesto de archivos. No incluye `.env`, datos de usuarios, dependencias descargadas ni imágenes precompiladas.
