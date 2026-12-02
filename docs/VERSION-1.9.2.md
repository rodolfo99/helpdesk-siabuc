# SIABUC Helpdesk 1.9.2

Versión del 2 de diciembre de 2026. Distribución conjunta para Linux y Windows con seis pares de lanzadores `.sh`/`.bat`.

## Alcance

Se retiran cronómetro, cobranza y validación de pagos, parcialidades, conciliación bancaria, portal financiero y estados de cuenta, reportes operativos y de cobranza, encuestas de satisfacción y respaldos/restauración. Se eliminan las pantallas, API, tareas y lanzadores correspondientes. Consulta [Alcance actual](ALCANCE-ACTUAL.md) para el detalle completo.

Se mantienen tickets, registro manual de atención, licencias y bolsas por canal, asignación administrativa de horas, pólizas, paquetes, cotizaciones, renovaciones, agenda remota, SLA, avisos, conocimientos, recursos oficiales, plantillas, incidencias y auditoría.

## Actualización

V32 es una migración aditiva respecto del historial V1–V31: conserva registros y saldos, desactiva las funciones retiradas y detiene la captura de nuevas versiones financieras. Las pólizas con pagos o parcialidades anteriores quedan de solo lectura. Los cronómetros pendientes se pausan sin descontar tiempo. Las copias existentes no se eliminan.

Conserva `.env`, `COMPOSE_PROJECT_NAME` y los volúmenes. Compila el código nuevo y detén la instalación anterior antes de iniciar 1.9.2. El nuevo arranque usa `--remove-orphans` para retirar el contenedor antiguo de respaldos. No ejecutes ambas versiones sobre la misma base ni uses `down -v`. Sigue [Operación](OPERACION.md) o [Windows](WINDOWS.md).

## Herramientas de compilación

La aplicación conserva Angular 21 y sus builders. `npm start` y `npm run build` ejecutan los targets de `angular.json` mediante `@angular-devkit/architect-cli` 0.2102.30. Se retira `@angular/cli` del paquete de desarrollo, junto con su cadena de adquisición de paquetes que incluía las dependencias vulnerables `cross-spawn` y `tar`. No se fuerza tar 8 sobre consumidores de tar 7, cuyas API son incompatibles.

Los comandos de generación y actualización de proyectos de `ng` no forman parte de esta distribución. El inicio de desarrollo, proxy de API, compilación de producción y Docker conservan los comandos documentados. Las comprobaciones de seguridad mantienen sus umbrales.

## Distribución y validación

El ZIP se genera con `python3 scripts/release-1.9.2.py --package --output release-output`, incluye un manifiesto SHA-256 y se acompaña de su suma de verificación. Contiene fuentes, configuración de ejemplo, documentación y lanzadores para construir y arrancar el sistema; excluye `.env`, bases de datos, dependencias instaladas y archivos de ejecución.

La PR #60 registra la revisión exacta, las pruebas Java/PostgreSQL, los escenarios de navegador con API simulada, las comprobaciones nativas de lanzadores Windows, los ensayos de imágenes Docker y las auditorías. Los documentos de validaciones anteriores conservan su alcance histórico. La ejecución de lanzadores en CI no equivale a un despliegue completo en Docker Desktop del equipo final.
