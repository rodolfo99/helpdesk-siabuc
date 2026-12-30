# SIABUC Helpdesk 1.9.5

Actualización de mantenimiento y seguridad con Java 25 LTS y Node.js 26 LTS. Conserva los portales, funcionalidades, cuentas, adjuntos, configuración y el esquema de base de datos V34 de 1.9.4. No reincorpora módulos retirados.

## Cambios

- Spring Boot 4.2.1 (PR [#77](https://github.com/rodolfo99/helpdesk-siabuc/pull/77)). El [escaneo del 28 de diciembre de 2026](https://github.com/rodolfo99/helpdesk-siabuc/actions/runs/52411847783/job/162125561641) detectó CVE-2026-118028 en Tomcat 11.0.27, clasificada crítica por Trivy. La versión 11.0.29 corrige esa vulnerabilidad según el [aviso de Apache](https://lists.apache.org/thread/jkny14sj62px2hswp7fjk1s5889m5d5r). En el [CI del PR 77](https://github.com/rodolfo99/helpdesk-siabuc/actions/runs/50970206772/job/157353479821) Spring Boot 4.2.1 resolvió Tomcat 11.0.30. CI verifica la versión de Tomcat en el JAR nuevo y vuelve a escanear la imagen final; no se omite ninguna alerta. La transición del contrato JSON con Jackson 2 se conserva.
- Java 25 LTS en la compilación, imagen final y CI; Maven 3.10.2 en la imagen constructora. No se adopta Java 27 del PR 76. Los lanzadores de desarrollo nativo requieren un JDK 25 o posterior.
- Angular y compiler-cli 22.3.4; build y CLI 22.3.2 (PR [#80](https://github.com/rodolfo99/helpdesk-siabuc/pull/80)), con TypeScript 6.0.3 y tslib 2.9.1. Node.js 26.15.1 LTS en Docker y .nvmrc; el control de versión del constructor compara ambos. Node 24.15+ de la rama 24 también se admite para desarrollo. Nginx permanece en 1.30.9 y conserva la redirección relativa a /poliza.
- Playwright 1.66.1 (PR [#81](https://github.com/rodolfo99/helpdesk-siabuc/pull/81)) y setup-node 7 en los workflows vigentes. Se conserva setup-python 7.
- SMTP Postfix opcional en Alpine 3.25.1; las pruebas verifican el arranque y la red con datos desechables, sin enviar a cuentas reales. Mailpit 1.35.1 permanece opcional.
- PostgreSQL se conserva en 17 Alpine, con el mismo directorio de datos y gosu recompilado con Go 1.27.5. Dependabot no debe proponer automáticamente saltos mayores de PostgreSQL: exigen una migración de datos planificada. El [PR 78](https://github.com/rodolfo99/helpdesk-siabuc/pull/78) falló al sustituir la imagen por 19 con el volumen anterior.

## Actualización desde 1.9.4

1. Verifica el SHA-256 del ZIP y descomprime en una carpeta nueva. Conserva la carpeta anterior y una copia de recuperación de tus datos.
2. Copia tu archivo privado `.env` a la nueva carpeta `siabuc-helpdesk`; conserva `COMPOSE_PROJECT_NAME`, volúmenes y `MAIL_CONFIG_KEY`. Si no definiste esta clave, conserva `DB_PASSWORD`, de la que depende el cifrado SMTP.
3. Ejecuta `bash compilar.sh --docker` o `compilar.bat` para reconstruir las imágenes. Si falla, conserva la versión anterior en servicio.
4. Detén la versión anterior desde su carpeta y arranca la nueva con sus lanzadores. No borres volúmenes ni inicies dos versiones contra la misma base.
5. Comprueba `/poliza/admin`, `/poliza`, un ticket existente, adjuntos, saldos, agenda, configuración SMTP y su selector. El correo real requiere verificar las credenciales del proveedor.
6. En desarrollo nativo, instala JDK 25 y configura JAVA_HOME; el JAR anterior apuntaba a Java 17. No necesitas instalar Java o Node en el anfitrión si utilizas Docker.

Para volver a 1.9.4, detén la nueva versión y reconstruye/inicia la anterior con la misma configuración y los volúmenes conservados. El retroceso también recupera los riesgos conocidos de la imagen anterior. Para versiones anteriores a 1.9.3 consulta [Alcance actual](ALCANCE-ACTUAL.md) y [SMTP web](VERSION-1.9.3.md).

## Validación y distribución

Las comprobaciones de las actualizaciones individuales no sustituyen las de la combinación 1.9.5. Consulta los checks del PR de esta versión para conocer sus resultados: Java/PostgreSQL real, pruebas de Angular, recorridos de navegador con API simulada y con servicios reales, escaneo de imágenes y npm, migración de datos desechables y lanzadores Linux/Windows. Los resultados documentados en [1.9.4](VERSION-1.9.4.md) son históricos.

Desde un checkout Git, ejecuta `python3 scripts/release-1.9.5.py --package --output release-output`. El ZIP conjunto contiene fuentes para Linux y Windows, los seis pares de lanzadores y el manifiesto de archivos. No incluye .env, datos de usuarios, dependencias descargadas ni imágenes precompiladas.
