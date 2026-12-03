# Configuración SMTP desde Notificaciones

Administradores: Notificaciones > Editar configuración SMTP. Se selecciona una modalidad: SMTP externo o Postfix interno (smtp:25). Guardar conserva una única configuración en PostgreSQL y no cambia .env. Se aplica a los siguientes envíos; los ya iniciados pueden terminar con la configuración anterior.

Sin configuración web se usan las variables existentes. Restaurar configuración .env elimina la modificación web. MAIL_ENABLED, pausa, reintentos y frecuencia se conservan; si MAIL_ENABLED=false no se activa el correo desde la web. Las claves SMTP externas se cifran con AES-GCM usando MAIL_CONFIG_KEY (se recomienda un secreto aleatorio de 32 bytes fuera de la BD); si no existe, se utiliza DB_PASSWORD. Mantenga la clave estable y respáldela por separado. Si se pierde, restaure .env y vuelva a introducir la contraseña. En producción utilice HTTPS.

Gmail: smtp.gmail.com, 587, STARTTLS, cuenta y clave de aplicación. No se devuelve la clave en la API. Dejarla vacía solo conserva la clave si servidor, puerto, seguridad y usuario coinciden.

Postfix: requiere que el servicio smtp esté iniciado (docker compose --profile local-smtp up -d smtp). La configuración del hostname y relay de Postfix continúa mediante .env y configurar.sh --smtp-interno; la selección web cambia únicamente la ruta del backend. No se monta el socket de Docker ni se ejecutan comandos desde la web. Postfix puede conservar mensajes previamente aceptados en su cola aun al cambiar de modalidad.

Prueba: encolar correo al propio administrador desde Notificaciones. SMTP aceptado no implica entrega final. No modificar .env mientras se espere que sus valores sustituyan una modificación web sin antes restaurarla.
