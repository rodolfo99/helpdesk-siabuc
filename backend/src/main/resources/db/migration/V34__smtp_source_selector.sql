ALTER TABLE smtp_configuration ADD COLUMN web_active BOOLEAN NOT NULL DEFAULT FALSE;
-- Preserve the active choice for deployments that already applied V33.
UPDATE smtp_configuration SET web_active=TRUE WHERE id=1;
