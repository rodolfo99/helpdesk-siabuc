-- Retire runtime behavior while retaining all historical records and existing balances.
UPDATE backup_settings SET enabled=FALSE,updated_at=NOW() WHERE id=1;
UPDATE backup_runs SET status='CANCELLED',finished_at=NOW(),retry_at=NULL,
    last_error='Funcionalidad de respaldos retirada del sistema.'
WHERE status IN ('QUEUED','RETRYING','RUNNING');
UPDATE backup_attempts SET status='FAILED',finished_at=NOW(),
    error='Funcionalidad de respaldos retirada del sistema.' WHERE status='RUNNING';
UPDATE backup_runtime SET lock_owner=NULL,lock_until=NULL WHERE id=1;
UPDATE client_finance_access SET enabled=FALSE,updated_at=NOW() WHERE enabled;
UPDATE installment_settings SET enabled=FALSE WHERE id=1;

-- Keep issued statements immutable, but stop collecting new financial snapshots.
DROP TRIGGER statement_institution_version ON institutions;
DROP TRIGGER statement_policy_version ON support_policies;
DROP TRIGGER statement_payment_version ON payments;
UPDATE work_timers SET status='PAUSED',
    elapsed_millis=elapsed_millis+GREATEST(0,FLOOR(EXTRACT(EPOCH FROM (NOW()-segment_started_at))*1000)::BIGINT),
    segment_started_at=NULL,updated_at=NOW() WHERE status='RUNNING';
UPDATE notification_outbox SET status='SUPPRESSED',claim_token=NULL,claimed_until=NULL,
    last_error='Aviso financiero conservado sin envío: funcionalidad retirada.'
WHERE (payment_id IS NOT NULL OR event_type IN ('CREATE_PAYMENT','VOID_PAYMENT'))
    AND status IN ('PENDING','SENDING','FAILED','SKIPPED');
INSERT INTO audit_log(actor,action,entity_type,entity_id,details)
VALUES ('SYSTEM','RETIRE_OPTIONAL_MODULES','SYSTEM',NULL,
    'Retiro de cronómetro, pagos, parcialidades, conciliación, portal financiero, reportes, satisfacción y respaldos. Se conservan datos históricos y saldos.');
