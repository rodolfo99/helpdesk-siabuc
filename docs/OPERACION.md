# Instalación, compilación y operación · 1.9.5

**Portales de acceso:** clientes en `/poliza`; la cuenta inicial y el personal interno ingresan en `/poliza/admin`, con el usuario y la contraseña configurados en el sistema. La raíz `/` redirige al portal de clientes.

En Linux se usan los scripts Bash `.sh`. En Windows se usan los `.bat` desde CMD o PowerShell con Docker Desktop y contenedores Linux; consulte [WINDOWS.md](WINDOWS.md). El desarrollo nativo se ejecuta en Linux o dentro de WSL2. Utilice JDK 25 LTS, Maven 3.10.2 y Node.js 26.15.1 LTS (ver `.nvmrc`) con su npm; los scripts comprueban Java 25 o posterior y Node 24 desde 24.15 o Node de la rama 26. Las imágenes Docker fijan Java 25, Maven 3.10.2 y Node 26.15.1. El despliegue Docker sólo requiere Python 3.10+, el motor Docker y Docker Compose con soporte para `up --wait` en el anfitrión.

## Instalación y primer arranque

1. Instale Docker Engine y el complemento `docker compose` mediante el procedimiento oficial de su sistema. Confirme que `docker info` funciona con su usuario. Si requiere privilegios, configure el acceso a Docker conforme a las políticas de su equipo.
2. Descomprima el proyecto. Desde su carpeta, ejecute `chmod +x ./*.sh` si hace falta.
3. Ejecute `./configurar.sh`. Abra `.env` con un editor y ajuste los puertos antes de iniciar. Mantenga el archivo fuera del control de versiones.
4. Ejecute `./iniciar.sh`. Compose compila las imágenes, arranca PostgreSQL y, solo con `SMTP_HOST=smtp`, Postfix; espera la salud de PostgreSQL, inicia Spring con migraciones Flyway y finalmente sirve Angular con Nginx.
5. Abra el puerto `FRONTEND_PORT` del anfitrión. Por defecto es `http://127.0.0.1:4200`.
6. Inicie sesión como `ADMIN_USERNAME` usando `ADMIN_PASSWORD` y cambie la contraseña desde Mi cuenta.

Para elegir la contraseña PostgreSQL antes del primer arranque, ejecute `./configurar.sh --password-bd`: solicita la clave con entrada oculta y confirmación y actualiza `DB_PASSWORD` en `.env`. Debe tener al menos 12 caracteres; se admiten letras, números y `. _ / : @ % + = , - !`, sin espacios, comillas, `$` ni `#`. La opción sólo modifica la configuración local; no altera una base existente. En ese caso siga el procedimiento de cambio con `\password` que se indica más adelante.

La cuenta administrativa se inicializa cuando no existe un administrador activo. Durante la operación normal siempre debe conservar al menos uno. No existe un usuario invitado ni una contraseña fija para la instalación. Las contraseñas de demostraciones o pruebas automatizadas no se usan en este flujo.

Desde 1.9.3 no hay migraciones nuevas. Conserva el mismo proyecto, los volúmenes, el archivo `.env` y la clave de cifrado SMTP. Reconstruye las imágenes antes de iniciar 1.9.5. Consulta [la guía de actualización](VERSION-1.9.5.md).

Para actualizar desde 1.9.2 conserva `.env`, el nombre del proyecto y sus volúmenes. Flyway añade V33 y V34 para el perfil SMTP y su selector. Desde 1.9.1 también aplica V32; consulta [Alcance y actualización](ALCANCE-ACTUAL.md).

Una configuración nueva preselecciona Gmail directo con `MAIL_ENABLED=false`, sin usuario, contraseña ni remitente. Un `.env` anterior conserva su proveedor y activación; si no incluía correo, sigue desactivado. `./configurar.sh --gmail-directo` configura Gmail sin Postfix; no prueba autenticación ni envía mensajes. Al reactivar se respetará también la pausa administrativa guardada en PostgreSQL.

Configure el Postfix integrado con `./configurar.sh --smtp-interno` según [SMTP-INTERNO.md](SMTP-INTERNO.md). Para conectar Spring directamente a otro servidor, use `./configurar.sh --correo`; el asistente solicita SMTP, autenticación y remitente, conserva el secreto fuera de logs y sólo guarda el archivo. Reinicie para aplicar. Para nombres o secretos con espacios, `$` o `#`, el archivo admite comillas simples literales; no admite apóstrofes internos, controles ni barra inversa al final. No ejecute `.env` con `source`. Los detalles de proveedores, límites OAuth y sumidero Mailpit están en [CORREO.md](CORREO.md).

El origen inicial del correo es `.env`. En **Notificaciones**, guardar un perfil web no cambia el origen; el check **Utilizar configuración web** activa ese perfil y conserva su elección al reiniciar. Desmarcarlo vuelve a `.env` sin borrar lo guardado. `MAIL_ENABLED` sigue bajo control del servidor. Consulta [SMTP desde la web](SMTP-WEB.md).

`./iniciar.sh --solo-bd` inicia únicamente PostgreSQL. Es útil para desarrollo, mantenimiento y pruebas.

## Qué hace cada compilación

### Docker

```bash
./compilar.sh --docker
```

El Dockerfile del servidor utiliza Maven 3.10.2 con JDK 25 y ejecuta `mvn package`; empaqueta un JAR que luego corre en una imagen de JRE 25 con usuario sin privilegios. El Dockerfile del cliente utiliza Node 26.15.1, `npm ci` y `npm run build`; copia el resultado a Nginx. PostgreSQL utiliza `db/Dockerfile`, derivado de la imagen oficial 17 Alpine, con `gosu` recompilado con Go corregido y el mismo arranque/volumen. `smtp/Dockerfile` construye el SMTP Postfix desde Alpine 3.25.1, con configuración propia, sin buzones ni servicio web.

La primera descarga requiere conexión a Maven Central, npm y al registro de imágenes. La compilación no requiere que haya una base de datos en ejecución. Las pruebas de integración PostgreSQL se ejecutan explícitamente por separado.

El comando compila `db`, `backend` y `frontend`, además de `smtp` si está seleccionado. Esto permite preparar el cambio de imagen de PostgreSQL antes de detener el servicio anterior. `iniciar.sh` construye los servicios que va a arrancar.

### Nativa

```bash
./compilar.sh
```

O, por componente:

```bash
cd backend
mvn -B -ntp package
```

En otra terminal, desde la raíz:

```bash
cd frontend
npm ci
npm run build
npm test
```

Artefactos: `backend/target/siabuc-helpdesk-1.9.5.jar` y `frontend/dist/helpdesk/browser/`. `npm ci` utiliza el archivo `package-lock.json` entregado. No sustituya `npm ci` por actualizaciones de dependencias durante una instalación reproducible.

`mvn package` compila también las clases de prueba y ejecuta pruebas unitarias si existen. Los archivos `*IT.java` se ejecutan únicamente con el perfil `postgres-it`. Una compilación satisfactoria no significa por sí sola que se ejecutaron esas pruebas de integración.

## Desarrollo: PostgreSQL, Postfix opcional, Spring y Angular locales

Después de instalar las herramientas nativas:

```bash
./configurar.sh
./iniciar-dev.sh
```

El script inicia los servicios Docker necesarios. Si `SMTP_HOST=smtp`, lo adapta a `127.0.0.1:SMTP_INTERNAL_PORT` para Spring local. Mantiene la terminal ocupada, ejecuta `mvn package` y `npm ci` e inicia los dos procesos locales. La recarga de Angular funciona con cambios de sus fuentes; para cambios de Java, detenga con Ctrl+C y vuelva a iniciar para recompilar. Los registros están en `.runtime/backend.log` y `.runtime/frontend.log`. Los puertos de Java y Angular deben estar libres.

El proxy `frontend/proxy.conf.cjs` reenvía `/api` hacia el `SERVER_PORT` de `.env`. No requiere CORS porque el navegador sólo conversa con el origen Angular. En este modo `COOKIE_SECURE` debe ser `false` por usar HTTP local.

**Ctrl+C** termina Java y Angular; `./detener.sh` detiene posteriormente PostgreSQL y Postfix sin borrar sus volúmenes. Si una interrupción abrupta dejó un archivo `.runtime/dev.pid`, primero confirme que no quedan procesos del desarrollo anteriores antes de retirarlo. El script limpia automáticamente un marcador de proceso que ya no existe.

## Instalación completamente nativa, sin Docker

### 1. Crear la base en PostgreSQL 17

Instale y arranque PostgreSQL 17 según su sistema. Abra `psql` como una cuenta administradora y cree el usuario y base, ajustando los identificadores si cambió `.env`:

```sql
CREATE ROLE siabuc LOGIN;
\password siabuc
CREATE DATABASE siabuc_helpdesk OWNER siabuc;
```

`\password` solicita interactivamente la contraseña sin escribirla como parte de una sentencia SQL en el historial. Introduzca el mismo valor configurado en `DB_PASSWORD`. Ajuste la autenticación local de PostgreSQL para conexiones TCP con contraseña y confirme su puerto; el ejemplo usa `5432`.

### 2. Configurar y compilar

```bash
./configurar.sh
nano .env
./compilar.sh
```

Sin Docker configure un SMTP accesible desde el anfitrión mediante `./configurar.sh --correo`, o establezca `MAIL_ENABLED=false` hasta disponer de él; el nombre `smtp` sólo resuelve dentro de Docker. El servidor usa `DB_HOST=127.0.0.1` en los siguientes ejemplos. `DB_PORT`, nombre de base, usuario y contraseña deben coincidir con su instalación PostgreSQL.

### 3. Ejecutar Spring

Desde la raíz del proyecto, este comando lee `.env` con el mismo analizador seguro de los scripts y pasa los secretos por el entorno, sin imprimirlos:

```bash
python3 - <<'PY'
import os
import subprocess
from scripts.manage import ROOT, config
env = os.environ.copy()
env.update(config())
env.update(DB_HOST="127.0.0.1", SERVER_ADDRESS="127.0.0.1")
subprocess.run(["java", "-jar", str(ROOT / "backend/target/siabuc-helpdesk-1.9.5.jar")], env=env, check=True)
PY
```

Flyway crea automáticamente las tablas; no necesita ejecutar el archivo SQL de migración manualmente. `/api/health` debe devolver `{"status":"UP"}` cuando Spring y la base respondan.

### 4. Ejecutar Angular

En otra terminal, desde la raíz del proyecto:

```bash
python3 - <<'PY'
import os
import subprocess
from scripts.manage import ROOT, config
env = os.environ.copy()
values = config()
env.update(values)
subprocess.run(["npm", "start", "--", "--host", "127.0.0.1", "--port", values["FRONTEND_PORT"]], cwd=ROOT / "frontend", env=env, check=True)
PY
```

Abra `http://127.0.0.1:FRONTEND_PORT` sustituyendo el puerto elegido. Detenga cada proceso con Ctrl+C; administre PostgreSQL mediante su servicio del sistema.

Para servir la compilación estática fuera de Docker, configure un servidor HTTP que sirva `frontend/dist/helpdesk/browser`, regrese `index.html` para las rutas del cliente y reenvíe `/api/` a Spring. `frontend/nginx.conf` es la referencia Docker; adapte la dirección `backend:8080` y retire el resolver `127.0.0.11` para un Nginx instalado en el anfitrión.

## Pruebas de integración en una base aislada

Nunca apunte el perfil `postgres-it` a una base de datos operativa. Utilice una base exclusiva y vacía en su primer uso: la suite debe crear allí su administrador `testadmin`, sin otra cuenta administrativa preexistente. Las pruebas crean cuentas y registros y ejercitan operaciones de actualización, baja y consumo. No limpian las tablas al terminar; sus datos de prueba permanecen para conservar y verificar la trazabilidad.

1. Inicie PostgreSQL con `./iniciar.sh --solo-bd`.
2. Cree una base nueva de prueba y ejecute Maven leyendo la configuración sin imprimir contraseñas:

   ```bash
   python3 - <<'PY'
   import os
   import subprocess
   from scripts.manage import ROOT, compose, config
   values = config()
   test_name = "siabuc_helpdesk_test"
   compose(values, "exec", "-T", "db", "createdb", "-U", values["DB_USER"], test_name)
   env = os.environ.copy()
   env.update(values)
   env.update(DB_HOST="127.0.0.1", DB_NAME=test_name)
   subprocess.run(["mvn", "-B", "-ntp", "-Ppostgres-it", "verify"], cwd=ROOT / "backend", env=env, check=True)
   PY
   ```

   Si la base ya existe de una ejecución anterior de esta misma suite, use otro nombre de prueba o ejecute únicamente el paso Maven conservando `DB_NAME=siabuc_helpdesk_test` y su administrador `testadmin`. No reutilice una base inicializada previamente por la aplicación normal.

3. Revise `backend/target/failsafe-reports/`. Consulta los resultados de la solicitud de cambios actual. [VALIDACION.md](VALIDACION.md) conserva evidencia histórica de entregas anteriores.

## Persistencia y mantenimiento de credenciales

Los datos viven en el volumen Docker `<COMPOSE_PROJECT_NAME>_postgres_data`. Cambiar el nombre del proyecto hace que Compose use otro volumen: puede parecer que los datos desaparecieron, aunque permanezcan en el volumen original. Mantenga estable ese nombre.

`detener.sh` no elimina volúmenes. Actualizar o reconstruir imágenes tampoco elimina los datos. El borrado de volúmenes es una operación destructiva y no está incluido en los scripts de operación.

PostgreSQL aplica `POSTGRES_PASSWORD`, `POSTGRES_DB` y `POSTGRES_USER` únicamente cuando inicializa un directorio de datos vacío. Para cambiar la contraseña de una base ya creada:

1. Detenga los servicios Spring/Angular que la utilizan.
2. Abra una sesión PostgreSQL en el contenedor: `docker compose exec db psql -U siabuc -d siabuc_helpdesk`, adaptando los nombres a su configuración.
3. Ejecute `\password siabuc` y establezca la nueva contraseña.
4. Ejecute `./configurar.sh --password-bd` e introduzca el mismo valor para actualizar `DB_PASSWORD` en `.env`, o edítelo manualmente. Después ejecute `./iniciar.sh`.

La opción `--password-bd` no sustituye el paso de PostgreSQL: si cambia sólo `.env` cuando la base ya existe, Spring no podrá autenticarse con la nueva contraseña hasta que ambas coincidan.

Para restablecer una contraseña de usuario del helpdesk, utilice otra cuenta administradora y edite ese usuario. Cambiar `.env` no restablece una cuenta ya creada. Mantenga más de un administrador autorizado si necesita recuperación operativa.

## Alcance de esta adaptación

El sistema ya no incluye copia ni restauración de datos. El historial anterior permanece intacto. Consulta [Alcance y actualización](ALCANCE-ACTUAL.md) para retirar el contenedor antiguo antes del arranque.
