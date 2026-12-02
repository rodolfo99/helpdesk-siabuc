# Alcance actual del sistema

Adaptación solicitada el 1 de diciembre de 2026 sobre 1.9.1. La migración V32 se agrega sin modificar V1–V31. La versión 1.9.2 incorpora esta adaptación. La instalación se actualiza al arrancar el código nuevo con la configuración y los volúmenes existentes.

## Funciones retiradas

| Función | Retirada efectiva |
| --- | --- |
| Cronómetro | Medición, pausa, reanudación y confirmación automática del tiempo. |
| Cobranza y validación de pagos | Registro/anulación de pagos, comprobantes, solicitudes, aprobación/rechazo, acreditación por pago y recibos. |
| Parcialidades | Calendario, compromisos, abonos y avisos de vencimiento. |
| Conciliación bancaria | Importación CSV y asociación de movimientos con pagos. |
| Portal financiero y estados de cuenta | Acceso del cliente a pagos, comprobantes y recibos; estados de cuenta y exportación PDF. |
| Reportes operativos y de cobranza | Consultas y exportaciones de atención, horas, responsables e importes. |
| Encuestas de satisfacción | Captura y consulta administrativa de calificaciones/comentarios. |
| Respaldos y recuperación | Servicio Docker, calendario, retención, historial operativo, copia manual y restauración mediante la aplicación o sus lanzadores. |

Las páginas, componentes, controladores y servicios correspondientes se retiran. Las familias de API antiguas se bloquean expresamente para todos los roles. El sistema no ofrece exportaciones financieras. Google Analytics y los archivos de reportes del catálogo de recursos SIABUC son conceptos distintos de los reportes operativos retirados; este cambio no agrega Google Analytics.

## Funciones conservadas

Acceso separado de clientes y personal, administración de usuarios e instituciones, licencias y saldos por canal, pólizas, paquetes y tarifas, cotizaciones y renovaciones. Tickets con cinco estados, atenciones manuales, adjuntos, agenda remota, SLA, vistas guardadas, avisos de soporte y saldo bajo, conocimientos, recursos oficiales, plantillas, incidencias y auditoría.

El rol interno `BILLING` se conserva por compatibilidad de cuentas y se muestra como **Comercialización** para pólizas, cotizaciones, paquetes y renovaciones. No habilita operaciones de pago.

## Horas y atención

1. ADMIN configura horas predeterminadas y registra la licencia.
2. ADMIN puede agregar horas por canal desde **Licencias → Agregar horas**, con motivo e identificador que impide duplicar un reintento.
3. Crear o renovar una póliza no acredita horas. La asignación corresponde al paso anterior.
4. El personal captura manualmente los minutos al registrar una atención. Se descuentan de la licencia y del total institucional; una anulación autorizada devuelve esos minutos una sola vez.
5. La agenda remota mantiene reservas y confirmaciones. Agendar una sesión no consume minutos.

## Datos anteriores y actualización

Se conservan tablas, archivos de evidencia guardados en la base, comentarios, pólizas, auditoría y saldos. Las pólizas con pagos o parcialidades históricas quedan de solo lectura para evitar alterar contratos cuyos movimientos ya no se gestionan desde la aplicación. El resto de las pólizas conserva sus operaciones habituales.

V32 pausa los cronómetros activos conservando el tiempo acumulado sin cobrarlo, desactiva acceso financiero y avisos de parcialidades, cancela trabajos pendientes/en curso de respaldos y suprime envíos pendientes de avisos de pago. Los avisos financieros históricos tampoco pueden reintentarse. Los estados de cuenta emitidos y su historial siguen inmutables, pero dejan de capturarse nuevas versiones financieras.

Para actualizar:

1. Prepara el código nuevo en una carpeta separada. Conserva `.env`, el mismo `COMPOSE_PROJECT_NAME` y los volúmenes existentes.
2. Compila las imágenes. Detén el proyecto anterior antes de arrancar la nueva versión, para detener también su proceso de respaldos. No uses `down -v`.
3. Arranca con `iniciar.sh` o `iniciar.bat`. Flyway aplica V32; Compose utiliza `--remove-orphans` para retirar servicios antiguos del mismo proyecto, sin borrar sus volúmenes ni los archivos de copias existentes.
4. Si administras Compose directamente, usa `docker compose up -d --build --remove-orphans --wait` con la configuración privada del mismo proyecto. Una copia antigua ejecutándose en otro proyecto debe detenerse desde su instalación.
5. Verifica accesos, licencias, saldo y tickets. No ejecutes un backend anterior sobre la base ya migrada.

Las variables antiguas `BACKUP_DIRECTORY`, `BACKUP_UID`, `BACKUP_GID` y `REPORTING_TIME_ZONE` se toleran al leer `.env` por compatibilidad, pero ya no tienen efecto. No se distribuyen `respaldar` ni `restaurar`. Los seis lanzadores conservados tienen versiones `.sh` y `.bat`.

## Pruebas específicas

`RetiredModulesIntegrationIT` verifica rechazo de rutas para los cuatro roles, conservación del saldo, atención manual y protección de pólizas históricas. `RetiredModulesMigrationIntegrationIT` migra una base aislada de V31 a V32 y compara registros y saldos, además de comprobar la cancelación de tareas. La regresión de navegador verifica ausencia de menús/componentes y rechaza peticiones inesperadas mediante API simulada.
