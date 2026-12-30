# SIABUC Helpdesk

Centro de soporte SIABUC: Spring Boot, Angular y PostgreSQL. La versión **1.9.5** actualiza Spring Boot/Tomcat, Angular, Java 25 LTS, Node 26 LTS y SMTP; conserva PostgreSQL 17. Conserva la selección de correo entre la web y `.env`. Consulta [Notas de versión](docs/VERSION-1.9.5.md) y [Configuración SMTP web](docs/SMTP-WEB.md).

## Alcance vigente

Se conservan instituciones, usuarios, licencias con bolsas independientes de correo y escritorio remoto, pólizas, paquetes y tarifas, cotizaciones y renovaciones. La atención utiliza tickets, registro manual de minutos, adjuntos, agenda remota, clasificación, SLA, avisos, conocimientos, recursos oficiales, plantillas e incidencias.

Se retiran cronómetro, cobranza y validación de pagos, parcialidades, conciliación bancaria, portal financiero y estados de cuenta, reportes operativos/de cobranza, encuestas de satisfacción y respaldos/restauración. Se eliminan pantallas, controladores, tareas y lanzadores correspondientes. Las rutas retiradas rechazan el acceso también a administradores.

Los datos anteriores y los saldos se conservan. Consulta [Alcance y actualización](docs/ALCANCE-ACTUAL.md), [Manual de uso](docs/MANUAL-USUARIO.md) e [Índice de documentación](docs/README.md).

## Instalación

Necesitas Docker con Compose y Python 3.10 o posterior. Desde la carpeta completa del proyecto:

```bash
./configurar.sh
./iniciar.sh
```

En Windows usa `configurar.bat` e `iniciar.bat` con Docker Desktop en modo contenedores Linux. Consulta [Windows](docs/WINDOWS.md). El servidor publica por defecto `http://127.0.0.1:4200`; el puerto y la interfaz se configuran en `.env`.

- Clientes: `/poliza`.
- Personal interno y cuenta inicial: `/poliza/admin`.
- La contraseña inicial se configura en `.env`; no hay contraseña pública predeterminada.
- Una instalación nueva utiliza `.env` como origen del correo; guardar un perfil web no lo activa. El correo inicia desactivado. Configura SMTP y habilítalo solo al completar la instalación; consulta [Correo](docs/CORREO.md) y [Gmail](docs/GMAIL-UCOL.md).

Para detener sin borrar datos usa `./detener.sh` o `detener.bat`. Los seis pares de lanzadores son configurar, configurar-gmail, compilar, iniciar, iniciar-dev y detener. [Operación y desarrollo](docs/OPERACION.md) detalla la ejecución nativa y las pruebas.

## Actualización desde una instalación anterior

Conserva `.env`, `COMPOSE_PROJECT_NAME` y los volúmenes. Compila la nueva carpeta, detén la instalación anterior y arranca con los nuevos lanzadores. No ejecutes ambas versiones sobre la misma base. Desde 1.9.3 se conserva el esquema V34 y la clave SMTP. Al actualizar desde versiones antiguas, V32 desactiva los procesos retirados y conserva el historial; el arranque retira contenedores huérfanos del mismo proyecto sin borrar volúmenes. Revisa [Alcance y actualización](docs/ALCANCE-ACTUAL.md) antes de operar.

## Validación

```bash
python3 -m unittest discover -s tests/ops
python3 -m unittest discover -s tests/smtp
cd frontend
npm ci
npm test
npm run build
```

Desde `backend`, `mvn -Ppostgres-it verify` ejecuta pruebas HTTP con sesión/CSRF y PostgreSQL real. Configura una base exclusiva de pruebas mediante `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASSWORD`. El [recorrido de soporte](tests/e2e/README.md#soporte-con-api-real) usa Chromium, Angular, Spring y una base vacía desechable. Las regresiones de estados y licencias usan una API simulada.

Los workflows validan Java 25, PostgreSQL 17, interfaz, permisos, migración, lanzadores y empaquetado. Consulta sus resultados en la solicitud de cambios correspondiente. Los [resultados de versiones anteriores](docs/historico/README-1.9.1.md) son evidencia histórica, no validación de esta adaptación.
