import { Component, ElementRef, OnDestroy, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, PageState, errorMessage } from './api.service';

export type NotificationStatus = 'PENDING' | 'SENDING' | 'SENT' | 'FAILED' | 'SKIPPED' | 'SUPPRESSED';

export interface Notification {
  id: number;
  caseId: number | null;
  paymentId: number | null;
  eventType: string;
  recipient: string | null;
  subject: string;
  status: NotificationStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  sentAt: string | null;
}

export interface NotificationDetail extends Notification {
  body: string;
  internal: boolean;
  recipientType: 'INSTITUTION' | 'USER';
  recipientEntityId: number | null;
}

export interface MailConfig {
  enabled: boolean;
  configuredEnabled: boolean;
  paused: boolean;
  host: string;
  port: number;
  username: string;
  fromAddress: string;
  fromName: string;
  security: 'STARTTLS' | 'SSL' | 'NONE';
  auth: boolean;
  replyTo: string;
  pendingCount: number;
  failedCount: number;
  source: 'ENV' | 'WEB';
  credentialConfigured: boolean;
  webConfigured: boolean;
}

type SmtpProfile = Pick<MailConfig, 'host' | 'port' | 'username' | 'fromAddress' | 'fromName' | 'security' | 'auth' | 'replyTo' | 'credentialConfigured'>;

interface SmtpForm {
  mode: 'EXTERNAL' | 'POSTFIX'; host: string; port: number; username: string; password: string;
  auth: boolean; security: MailConfig['security']; fromAddress: string; fromName: string; replyTo: string;
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .table-scroll { position: relative; }
    .history-record { cursor: pointer; }
    a.back-link { display: inline-block; }
    .notification-detail dd, .notification-detail h1 { overflow-wrap: anywhere; }
    .notification-body { padding: 0 24px 24px; }
    .notification-body p { font-size: 13px; margin-bottom: 0; }
  `],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (!detail()) {
    <div class="page-heading">
      <div><div class="eyebrow">COMUNICACIÓN</div><h1>Correo y notificaciones</h1><p>Supervisa los avisos de soporte y revisa su entrega.</p></div>
      @if (isAdmin()) {<button class="btn secondary" (click)="load()" [disabled]="busy()">{{busy() ? 'Procesando…' : '↻ Actualizar'}}</button>}
    </div>
    }
    @if (error()) {<div class="notice error" role="alert">{{error()}}</div>}
    @if (success()) {<div class="notice success" role="status">{{success()}}</div>}
    @if (isAdmin()) {
      @if (detail(); as item) {
        <div class="notification-detail">
          <a class="back-link" href="#historial-notificaciones" (click)="backToHistory($event)">← Volver al historial</a>
          <div class="page-heading"><div><div class="eyebrow">HISTORIAL DE NOTIFICACIONES</div><h1 id="notification-detail-title" tabindex="-1">Detalle de notificación #{{item.id}}</h1><p>{{reference(item)}}</p></div><span class="badge" [class.open]="item.status === 'SENT'" [class.void]="item.status === 'FAILED'" [class.internal]="item.status === 'SKIPPED' || item.status === 'SUPPRESSED'">{{statusLabel(item.status)}}</span></div>
          <section class="panel" aria-labelledby="notification-record-title">
            <div class="panel-heading"><h2 id="notification-record-title">Información del aviso</h2></div>
            <dl class="detail-list form-grid">
              <div class="span-2"><dt>Asunto</dt><dd>{{item.subject}}</dd></div>
              <div><dt>Destinatario</dt><dd>{{item.recipient || 'Sin destinatario registrado'}}</dd></div>
              <div><dt>Tipo de destinatario</dt><dd>{{item.recipientType === 'INSTITUTION' ? 'Institución cliente' : 'Cuenta de usuario'}}{{item.recipientEntityId !== null ? ' #' + item.recipientEntityId : ' · sin asignación'}}</dd></div>
              <div><dt>Evento</dt><dd>{{item.eventType}}</dd></div>
              <div><dt>Visibilidad</dt><dd>{{item.internal ? 'Interna · solo administración' : 'Pública'}}</dd></div>
              <div><dt>Fecha de registro</dt><dd>{{item.createdAt | date:'dd/MM/yyyy, HH:mm:ss'}}</dd></div>
              <div><dt>Fecha de aceptación SMTP</dt><dd>{{item.sentAt ? (item.sentAt | date:'dd/MM/yyyy, HH:mm:ss') : 'Sin aceptación registrada'}}</dd></div>
              <div><dt>Intentos realizados</dt><dd>{{item.attempts}}</dd></div>
              <div><dt>Referencia</dt><dd>{{reference(item)}}</dd></div>
              <div class="span-2"><dt>Último error o motivo</dt><dd class="preserve-lines">{{item.lastError || 'Sin error registrado'}}</dd></div>
            </dl>
            <div class="notification-body"><h2>Contenido completo del correo</h2><p class="preserve-lines">{{item.body}}</p></div>
            <div class="table-footer">Se muestra el contenido guardado al generar el aviso. Consultarlo no envía correos ni modifica su estado. Enviada indica aceptación por SMTP, sin confirmar recepción ni lectura.</div>
          </section>
        </div>
      } @else {
      @if (config(); as mail) {
        <div class="metric-grid">
          <section class="metric"><div class="metric-icon mint" aria-hidden="true">✉</div><div class="metric-label">Envío de correo</div><strong class="small-value">{{mail.enabled ? 'Activado' : mail.configuredEnabled ? 'En pausa' : 'Desactivado en servidor'}}</strong><small>{{mail.enabled ? 'Envío automático de nuevos avisos' : mail.paused ? 'Avisos registrados sin envío posterior' : 'Cola detenida por configuración del servidor'}}</small></section>
          <section class="metric"><div class="metric-icon blue" aria-hidden="true">◷</div><div class="metric-label">Pendientes en la cola</div><strong>{{mail.pendingCount}}</strong><small>Conteo general del servidor</small></section>
          <section class="metric"><div class="metric-icon orange" aria-hidden="true">!</div><div class="metric-label">Envíos fallidos</div><strong>{{mail.failedCount}}</strong><small>Revisa su motivo antes de reintentar</small></section>
          <section class="metric"><div class="metric-icon purple" aria-hidden="true">≡</div><div class="metric-label">Notificaciones visibles</div><strong>{{items().length}}</strong><small>Hasta los últimos 500 registros</small></section>
        </div>
        @if (!mail.configuredEnabled) {
          <div class="notice info"><b>El correo está desactivado en el servidor.</b> No se puede reactivar desde esta pantalla mientras la configuración del servidor mantenga el envío desactivado. Las pruebas y los reintentos están deshabilitados.
            @if (mail.paused) { Los avisos quedan en el historial sin enviarse después. }
            @else { La cola conserva avisos pendientes. Para impedir que se envíen después, confirma la pausa antes de habilitar el correo en el servidor. }
          </div>
        } @else if (mail.paused) {
          <div class="notice info"><b>El envío de correos está en pausa.</b> Los avisos se registran en el historial, pero no se enviarán al reactivar. Sólo se enviarán los avisos nuevos creados después de la reactivación.</div>
        }
        <section class="panel form-panel" aria-labelledby="mail-control-title">
          <div class="panel-heading"><div><h2 id="mail-control-title">Control de envío</h2><p>La pausa se guarda para todo el sistema y se conserva al reiniciar. Los casos y sus historiales siguen funcionando.</p></div></div>
          <div class="compact-form">
          <p class="muted">Los mensajes que ya estén en curso o hayan sido aceptados por el servidor SMTP pueden completar su entrega. Este control detiene el procesamiento de nuevos envíos en la aplicación.</p>
          <div class="form-actions">
            @if (!mail.paused) {
              <button class="btn secondary" (click)="confirmPause.set(true)" [disabled]="busy() || confirmPause()">Pausar envío de correos</button>
            } @else {
              <button class="btn primary" (click)="setPaused(false)" [disabled]="busy() || !mail.configuredEnabled">Reactivar envío de correos</button>
            }
          </div>
          @if (confirmPause() && !mail.paused) {
            <div class="notice info" role="region" aria-label="Confirmar pausa del correo">
              <p><b>¿Pausar el envío?</b> Los avisos pendientes, fallidos u omitidos y los que se generen durante la pausa quedarán como «No enviado por desactivación». No podrán reintentarse ni se enviarán al reactivar. Ahora se muestran {{mail.pendingCount}} pendientes.</p>
              <div class="form-actions"><button class="btn primary" (click)="setPaused(true)" [disabled]="busy()">Confirmar pausa</button><button class="btn secondary" (click)="confirmPause.set(false)" [disabled]="busy()">Cancelar</button></div>
            </div>
          }
          </div>
        </section>
        <section class="panel form-panel">
          <div class="panel-heading"><div><h2>Configuración de correo</h2><p>Origen: {{mail.source === 'WEB' ? 'Configuración web' : 'Archivo .env'}}. Las contraseñas no se muestran.</p></div><span class="badge" [class.open]="mail.enabled" [class.closed]="!mail.enabled">{{mail.enabled ? 'Activado' : 'Desactivado'}}</span></div>
          <dl class="detail-list form-grid">
            <div><dt>Servidor SMTP</dt><dd>{{mail.host === 'smtp' ? 'SMTP interno (Postfix)' : mail.host || 'Sin configurar'}}</dd></div>
            <div><dt>Puerto</dt><dd>{{mail.port}}</dd></div>
            <div><dt>Seguridad de conexión</dt><dd>{{securityLabel(mail.security)}}</dd></div>
            <div><dt>Autenticación</dt><dd>{{mail.auth ? 'Activada' : 'Desactivada'}}</dd></div>
            <div><dt>Usuario SMTP</dt><dd>{{mail.username || 'Sin configurar'}}</dd></div>
            <div><dt>Remitente</dt><dd>{{mail.fromName || 'Sin nombre'}} · {{mail.fromAddress || 'Sin dirección configurada'}}</dd></div>
            <div class="span-2"><dt>Dirección de respuesta</dt><dd>{{mail.replyTo || 'Sin dirección de respuesta adicional'}}</dd></div>
          </dl>
          <div class="compact-form">
            @if (mail.host === 'smtp') {<div class="notice info">Los avisos aceptados por Postfix pueden seguir pendientes de entrega al destinatario. Consulta la cola y los registros del servicio <code>smtp</code>.</div>}
            <div class="notice info">
              <label><input type="checkbox" [checked]="mail.source === 'WEB'" [disabled]="busy() || !mail.webConfigured || !!smtpForm"
                (change)="selectSource($any($event.target).checked, $event)"> Utilizar configuración web</label>
              <p>{{mail.source === 'WEB' ? 'Activo: configuración web.' : 'Activo: archivo .env.'}} La configuración web guardada se conserva al desmarcar.</p>
              @if (!mail.webConfigured) {<small>Guarda primero los parámetros web para habilitar esta opción.</small>}
            </div>
            @if (smtpForm; as form) {
              <div class="form-grid">
                <label>Modalidad de envío<select [(ngModel)]="form.mode"><option value="EXTERNAL">SMTP externo</option><option value="POSTFIX">SMTP interno (Postfix)</option></select></label>
                @if (form.mode === 'EXTERNAL') {
                  <label>Servidor SMTP<input [(ngModel)]="form.host" maxlength="253"></label>
                  <label>Puerto<input type="number" [(ngModel)]="form.port" min="1" max="65535"></label>
                  <label>Seguridad<select [(ngModel)]="form.security"><option value="STARTTLS">STARTTLS</option><option value="SSL">TLS / SSL</option><option value="NONE">Sin cifrado</option></select></label>
                  <label><input type="checkbox" [(ngModel)]="form.auth"> Requiere autenticación</label>
                  @if (form.auth) {
                    <label>Usuario SMTP<input [(ngModel)]="form.username" autocomplete="off"></label>
                    <label>Contraseña SMTP / clave de aplicación<input type="password" [(ngModel)]="form.password" autocomplete="new-password" maxlength="4096"><small>En blanco conserva la clave solo si el servidor, puerto, seguridad y usuario no cambian.</small></label>
                  }
                } @else {
                  <div class="notice info span-2">Postfix: smtp:25, sin autenticación desde el backend. Debe estar iniciado con el perfil local-smtp. El hostname y relay saliente se administran mediante .env y ./configurar.sh --smtp-interno.</div>
                }
                <label>Nombre del remitente<input [(ngModel)]="form.fromName" maxlength="200"></label>
                <label>Correo del remitente<input type="email" [(ngModel)]="form.fromAddress" maxlength="254"></label>
                <label>Dirección de respuesta (opcional)<input type="email" [(ngModel)]="form.replyTo" maxlength="254"></label>
              </div>
              <div class="form-actions"><button class="btn primary" (click)="saveSmtp()" [disabled]="busy()">Guardar configuración</button><button class="btn secondary" (click)="smtpForm = null" [disabled]="busy()">Cancelar</button></div>
            } @else {
              <div class="form-actions"><button class="btn secondary" (click)="editSmtp()" [disabled]="busy()">Editar configuración SMTP</button>
 </div>
            }
            <p class="muted">El selector determina el origen de los parámetros SMTP. Guardar los valores web no cambia el origen activo. MAIL_ENABLED continúa bajo control del servidor. Guardar no envía mensajes de prueba.</p>
            <p class="muted">La prueba se envía únicamente al correo registrado de tu propia cuenta administrativa. Si falta, regístralo en Usuarios. Abrir esta pantalla o actualizarla no genera mensajes de prueba.</p>
            <div class="form-actions"><button class="btn primary" (click)="test()" [disabled]="busy() || !mail.enabled">Encolar correo de prueba</button></div>
          </div>
        </section>
      } @else if (busy()) {
        <div class="loading" role="status">Cargando configuración de correo…</div>
      }
      <section class="panel" id="historial-notificaciones" [attr.aria-busy]="busy()">
        <div class="panel-heading"><div><h2>Historial de notificaciones</h2><p>Últimos 500 registros. Enviada significa que SMTP aceptó el mensaje; no confirma recepción ni lectura.</p></div></div>
        <div class="toolbar">
          <label class="search-field"><span aria-hidden="true">⌕</span><input [(ngModel)]="search" placeholder="Buscar destinatario, asunto, caso o motivo…" aria-label="Buscar notificaciones"></label>
          <label class="filter-field"><span>Estado</span><select [(ngModel)]="statusFilter" aria-label="Estado de notificación"><option value="all">Todos</option><option value="PENDING">Pendientes</option><option value="SENDING">En envío</option><option value="SENT">Enviadas</option><option value="FAILED">Fallidas</option><option value="SKIPPED">Omitidas</option><option value="SUPPRESSED">No enviadas por desactivación</option></select></label>
          <span class="count-label">{{filtered().length}} notificaciones</span>
        </div>
        <div class="table-scroll"><table>
          <thead><tr><th>Fecha y referencia</th><th>Destinatario y asunto</th><th>Estado</th><th>Intentos</th><th>Último resultado</th><th><span class="sr-only">Acciones</span></th></tr></thead>
          <tbody>
            @for (item of filtered(); track item.id) {
              <tr class="history-record" (click)="select(item)" [attr.aria-busy]="busy()">
                <td class="nowrap"><strong>#{{item.id}}</strong>{{item.createdAt | date:'dd/MM/yyyy HH:mm'}}<small>{{reference(item)}}</small></td>
                <td class="audit-details"><strong>{{item.recipient || 'Sin destinatario registrado'}}</strong>{{item.subject}}<small>{{item.eventType}}</small></td>
                <td><span class="badge" [class.open]="item.status === 'SENT'" [class.void]="item.status === 'FAILED'" [class.internal]="item.status === 'SKIPPED' || item.status === 'SUPPRESSED'" [class.channel-email]="item.status === 'PENDING' || item.status === 'SENDING'">{{statusLabel(item.status)}}</span></td>
                <td>{{item.attempts}}</td>
                <td class="audit-details">
                  @if (item.lastError) {<span class="preserve-lines">{{item.lastError}}</span>}
                  @if (item.sentAt) {<small>Enviada: {{item.sentAt | date:'dd/MM/yyyy HH:mm:ss'}}</small>}
                  @else if (!item.lastError) {<span>{{item.status === 'PENDING' ? 'En espera de procesamiento' : item.status === 'SENDING' ? 'El servidor está procesando el envío' : item.status === 'SKIPPED' ? 'Revisa el correo del destinatario registrado' : item.status === 'SUPPRESSED' ? 'Registro histórico: no se enviará ni podrá reintentarse' : item.status === 'SENT' ? 'Enviada' : 'Sin detalle disponible'}}</span>}
                </td>
                <td class="actions-cell">
                  <a class="text-button" [id]="'notification-link-' + item.id" [href]="'#notificacion-' + item.id" (click)="select(item, $event)" [attr.aria-disabled]="busy()" [attr.aria-label]="'Ver detalle de notificación ' + item.id">Ver detalle</a>
                  @if (canRetry(item)) {<button class="text-button" (click)="$event.stopPropagation(); retry(item)" [disabled]="busy() || !config()?.enabled" [attr.aria-label]="'Reintentar notificación ' + item.id">Reintentar</button>}
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6"><div class="empty-state"><span aria-hidden="true">✉</span><h3>{{busy() ? 'Cargando notificaciones…' : 'Sin notificaciones para mostrar'}}</h3><p>{{search || statusFilter !== 'all' ? 'Ajusta el estado o la búsqueda.' : 'Aquí aparecerán los avisos que generen los casos de soporte.'}}</p></div></td></tr>
            }
          </tbody>
        </table></div>
        <div class="table-footer">Si una notificación se omitió por falta de correo, corrige el contacto en Instituciones o Usuarios y pulsa Reintentar con el envío activado. Un aviso creado sin responsable no puede recuperarse: asigna uno para los próximos eventos. Las notificaciones enviadas y las no enviadas por desactivación no se pueden reenviar desde aquí.</div>
      </section>
      }
    }
  `
})
export class NotificationsComponent extends PageState implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly items = signal<Notification[]>([]);
  readonly config = signal<MailConfig | null>(null);
  readonly detail = signal<NotificationDetail | null>(null);
  readonly confirmPause = signal(false);
  private historyScroll = 0;
  private originId: number | null = null;
  private destroyed = false;
  private navigationFrame: number | null = null;
  smtpForm: SmtpForm | null = null;
  search = '';
  statusFilter: NotificationStatus | 'all' = 'all';

  ngOnInit() { this.load(); }
  ngOnDestroy() {
    this.destroyed = true;
    if (this.navigationFrame !== null) cancelAnimationFrame(this.navigationFrame);
  }
  private focusAfterRender(selector: string, top: number) {
    if (this.navigationFrame !== null) cancelAnimationFrame(this.navigationFrame);
    this.navigationFrame = requestAnimationFrame(() => {
      this.navigationFrame = null;
      if (this.destroyed) return;
      this.element.nativeElement.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
      window.scrollTo({ top, behavior: 'auto' });
    });
  }
  isAdmin() { return this.api.user()?.role === 'ADMIN'; }
  select(item: Notification, event?: Event) {
    event?.preventDefault();
    event?.stopPropagation();
    void this.perform(async () => {
      this.requireAdmin();
      this.historyScroll = window.scrollY;
      const detail = await this.api.get<NotificationDetail>('/notifications/' + item.id);
      if (this.destroyed) return;
      this.originId = item.id;
      this.detail.set(detail);
      this.focusAfterRender('#notification-detail-title', 0);
    });
  }
  backToHistory(event: Event) {
    event.preventDefault();
    this.detail.set(null);
    this.error.set('');
    this.success.set('');
    this.focusAfterRender('#notification-link-' + this.originId, this.historyScroll);
  }
  load() {
    void this.perform(async () => {
      this.requireAdmin();
      this.confirmPause.set(false);
      await this.refresh();
    });
  }
  private requireAdmin() {
    if (!this.isAdmin()) throw new Error('Solo los administrativos pueden consultar y gestionar las notificaciones.');
  }
  private async refresh() {
    const [config, items] = await Promise.all([
      this.api.get<MailConfig>('/notifications/config'),
      this.api.get<Notification[]>('/notifications')
    ]);
    this.config.set(config);
    this.items.set(items);
  }
  private async refreshAfterAction() {
    try { await this.refresh(); }
    catch (error) { this.error.set('La acción se completó, pero no fue posible actualizar la vista. Pulsa Actualizar. ' + errorMessage(error)); }
  }
  filtered() {
    const query = this.search.trim().toLocaleLowerCase();
    return this.items().filter(item =>
      (this.statusFilter === 'all' || item.status === this.statusFilter) &&
      `${item.id} ${item.recipient ?? ''} ${item.subject} ${item.eventType} ${this.reference(item)} ${item.lastError ?? ''} ${this.statusLabel(item.status)}`.toLocaleLowerCase().includes(query)
    );
  }
  statusLabel(status: NotificationStatus) {
    return {PENDING: 'Pendiente', SENDING: 'En envío', SENT: 'Enviada', FAILED: 'Fallida', SKIPPED: 'Omitida', SUPPRESSED: 'No enviado por desactivación'}[status];
  }
  securityLabel(security: MailConfig['security']) {
    return {STARTTLS: 'STARTTLS', SSL: 'TLS / SSL', NONE: 'Sin cifrado'}[security];
  }
  reference(item: Notification) {
    if (item.caseId !== null) return `Caso #${item.caseId}`;
    if (item.paymentId !== null) return `Pago #${item.paymentId}`;
    return 'Aviso general';
  }
  canRetry(item: Notification) { return item.paymentId === null && !['CREATE_PAYMENT','VOID_PAYMENT'].includes(item.eventType) && (item.status === 'FAILED' || item.status === 'SKIPPED'); }
  setPaused(paused: boolean) {
    void this.perform(async () => {
      this.requireAdmin();
      if (!paused && !this.config()?.configuredEnabled) {
        throw new Error('El correo está desactivado en el servidor; no se puede reactivar desde esta pantalla.');
      }
      const config = await this.api.post<MailConfig>('/notifications/config', { paused });
      this.config.set(config);
      this.confirmPause.set(false);
      this.success.set(paused
        ? 'Envío de correos en pausa. Los avisos quedan en el historial sin envío posterior; los mensajes ya en curso o aceptados por SMTP pueden completar su entrega.'
        : config.enabled
          ? 'Envío de correos reactivado. Sólo se enviarán los avisos nuevos; los anteriores conservan su estado sin envío.'
          : 'La pausa se quitó, pero el correo sigue desactivado en el servidor. Los avisos marcados como no enviados por desactivación no se enviarán; los nuevos quedarán pendientes.');
      await this.refreshAfterAction();
    });
  }
  editSmtp() {
    void this.perform(async () => {
      this.requireAdmin();
      const mail = await this.api.get<SmtpProfile>('/notifications/smtp/web');
      this.smtpForm = {mode: mail.host === 'smtp' ? 'POSTFIX' : 'EXTERNAL', host: mail.host === 'smtp' ? '' : mail.host,
        port: mail.host === 'smtp' ? 587 : mail.port, username: mail.username, password: '', auth: mail.auth,
        security: mail.security, fromAddress: mail.fromAddress, fromName: mail.fromName, replyTo: mail.replyTo};
    });
  }
  saveSmtp() {
    void this.perform(async () => {
      this.requireAdmin();
      if (!this.smtpForm) return;
      const form = this.smtpForm;
      try {
        this.config.set(await this.api.put<MailConfig>('/notifications/smtp', form));
        this.smtpForm = null;
        this.success.set(this.config()?.source === 'WEB' ? 'Configuración web guardada. Verifica el envío con una prueba.' : 'Configuración web guardada. Marca Utilizar configuración web cuando desees activarla.');
      } finally { form.password = ''; }
    });
  }
  selectSource(useWeb: boolean, event: Event) {
    // Keep the rendered checkbox synchronized with the committed server value, including on errors.
    const checkbox = event.target as HTMLInputElement;
    checkbox.checked = this.config()?.source === 'WEB';
    if (!window.confirm(useWeb ? '¿Activar la configuración SMTP web para los próximos envíos?' : '¿Utilizar la configuración del archivo .env para los próximos envíos?')) return;
    void this.perform(async () => {
      this.requireAdmin();
      this.config.set(await this.api.put<MailConfig>('/notifications/smtp/source', {useWeb}));
      this.success.set(useWeb ? 'Configuración web activada.' : 'Configuración .env activada. Los valores web permanecen guardados.');
    });
  }
  test() {
    void this.perform(async () => {
      this.requireAdmin();
      if (!this.config()?.enabled) throw new Error('Activa el envío de correo antes de generar una prueba.');
      const item = await this.api.post<Notification>('/notifications/test', {});
      this.success.set(`Prueba #${item.id} registrada para el correo de tu cuenta. Su estado aparece en la cola; registrarla no confirma su entrega.`);
      await this.refreshAfterAction();
    });
  }
  retry(item: Notification) {
    void this.perform(async () => {
      this.requireAdmin();
      if (!this.config()?.enabled) throw new Error('Activa el envío de correo antes de reintentar una notificación.');
      if (!this.canRetry(item)) throw new Error('Solo se pueden reintentar notificaciones fallidas u omitidas.');
      await this.api.post(`/notifications/${item.id}/retry`, {});
      this.success.set(`Notificación #${item.id} preparada para reintento. Consulta su estado en la cola para verificar la entrega.`);
      await this.refreshAfterAction();
    });
  }
}
