# Uso del sistema

Este manual corresponde al [alcance actual](ALCANCE-ACTUAL.md). Los manuales extendidos numerados describen versiones anteriores.

## Preparación administrativa

1. Entra en `/poliza/admin` con la cuenta interna.
2. Configura horas predeterminadas y reglas de soporte desde **Configuración de soporte**.
3. Registra instituciones, usuarios cliente y licencias. Los clientes entran en `/poliza` y ven solo su institución.
4. ADMIN asigna horas adicionales desde **Licencias**, indicando el motivo. Correo y remoto tienen bolsas independientes.
5. Si se necesita documentar un contrato, registra la póliza y su licencia. Paquetes, cotizaciones y renovaciones ayudan a definir el servicio; no acreditan horas ni registran pagos.

## Atender una solicitud

1. En **Casos de soporte**, crea el caso con institución, licencia, canal, título y descripción. El canal debe tener saldo disponible.
2. El personal toma o recibe el caso y añade respuestas, adjuntos o notas internas según sus permisos.
3. Para registrar trabajo consumido, captura manualmente sus minutos y canal. Revisa el saldo de la licencia antes de confirmar. No hay cronómetro.
4. Usa los estados Recibido, En atención, Requiere respuesta del cliente, Resuelto y Cerrado. El cliente puede aportar información cuando corresponde.
5. Para una cita remota, propone horario y espera confirmación del cliente. Una reprogramación requiere nueva confirmación y no descuenta minutos por sí sola.
6. Ante un error de captura, solicita al personal autorizado la anulación de la atención con motivo; conserva el historial y devuelve su saldo una sola vez.

## Configurar correo

El administrador abre **Notificaciones > Editar configuración SMTP**, elige SMTP externo o Postfix interno y guarda los parámetros. La instalación nueva usa `.env`; marcar **Utilizar configuración web** activa el perfil guardado y desmarcarlo restaura el uso de `.env` sin borrar ese perfil. La contraseña no se muestra. El envío requiere que el servidor tenga `MAIL_ENABLED=true` y que no esté pausado. Consulte la [guía de correo web](SMTP-WEB.md) para completar la configuración y enviar una prueba a su propia cuenta administrativa.

## Seguimiento

Las notificaciones, los avisos de saldo bajo, el SLA y las vistas guardadas ayudan a seguir solicitudes. Se conservan base de conocimientos, descargas y recursos oficiales, plantillas e incidencias relacionadas. El administrador interno restablece contraseñas; no hay recuperación automática por correo.

Las operaciones retiradas y el tratamiento de datos anteriores se detallan en [Alcance actual](ALCANCE-ACTUAL.md).
