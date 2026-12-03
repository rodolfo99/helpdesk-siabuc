CREATE TABLE smtp_configuration (
    id INTEGER PRIMARY KEY CHECK (id=1),
    host VARCHAR(253) NOT NULL,
    port INTEGER NOT NULL CHECK (port BETWEEN 1 AND 65535),
    username VARCHAR(320) NOT NULL,
    credential TEXT NOT NULL,
    auth BOOLEAN NOT NULL,
    security VARCHAR(8) NOT NULL CHECK (security IN ('STARTTLS','SSL','NONE')),
    from_address VARCHAR(254) NOT NULL,
    from_name VARCHAR(200) NOT NULL,
    reply_to VARCHAR(254) NOT NULL,
    CHECK (NOT auth OR (security <> 'NONE' AND credential <> '' AND username <> ''))
);
