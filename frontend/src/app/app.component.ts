import { LicenseDefaultsComponent } from './license-defaults.component';
import { LicensesComponent } from './licenses.component';
import { SlaAlertSettingsComponent } from './sla-alert-settings.component';
import { SupportPackagesComponent } from './support-packages.component';
import { ReplyTemplatesComponent } from './reply-templates.component';
import { IncidentsComponent } from './incidents.component';
import { Component, inject, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService, PageState, errorMessage } from './api.service';
import { DashboardComponent } from './dashboard.component';
import { InstitutionsComponent } from './institutions.component';
import { UsersComponent } from './users.component';
import { CasesComponent } from './cases.component';
import { AuditComponent } from './audit.component';
import { AccountComponent } from './account.component';
import { NotificationsComponent } from './notifications.component';
import { NotificationBellComponent } from './notification-bell.component';
import { BalanceAlertSettingsComponent } from './balance-alert-settings.component';
import { SupportSettingsComponent } from './support-settings.component';
import { CaseOpenRequest } from './cases.component';
import { PoliciesComponent } from './policies.component';
import { QuotesComponent } from './quotes.component';
import { RenewalsComponent } from './renewals.component';
import { ClientInformationComponent } from './client-information.component';
import { KnowledgeBaseComponent } from './knowledge-base.component';
import { OfficialResourcesComponent } from './official-resources.component';
type Page = 'licenses'|'packages'|'replyTemplates'|'incidents'|'dashboard'|'institutions'|'users'|'cases'|'audit'|'account'|'notifications'|'settings'|'policies'|'quotes'|'renewals'|'clientInformation'|'knowledge'|'officialResources';
@Component({selector:'app-root',standalone:true,imports:[LicensesComponent,LicenseDefaultsComponent,IncidentsComponent,ReplyTemplatesComponent,SupportPackagesComponent,SlaAlertSettingsComponent,CommonModule,FormsModule,DashboardComponent,InstitutionsComponent,UsersComponent,CasesComponent,AuditComponent,AccountComponent,NotificationsComponent,NotificationBellComponent,BalanceAlertSettingsComponent,SupportSettingsComponent,PoliciesComponent,QuotesComponent,RenewalsComponent,ClientInformationComponent,KnowledgeBaseComponent,OfficialResourcesComponent,],template:`
@if (restoring()) { <main class="boot"><div class="brand-mark">S</div><p>Conectando con tu centro de soporte…</p><span class="spinner"></span></main> }
@else if (!api.user()) {
  <main class="login-layout">
    <section class="login-story">
      <div class="brand"><span class="brand-mark">S</span><span>SIABUC <small>{{staffPortal ? 'Centro de soporte · Personal interno' : 'Portal de clientes'}}</small></span></div>
      <div class="story-content">
        <div class="eyebrow light">{{staffPortal ? 'CENTRO SIABUC · ACCESO INTERNO' : 'BIENVENIDO A TU INSTITUCIÓN'}}</div>
        <h1>{{staffPortal ? 'Gestión y atención de soporte.' : 'Tu soporte SIABUC, en un solo lugar.'}}</h1>
        <p>{{staffPortal ? 'Acceso exclusivo para personal técnico, comercialización y administración del Centro SIABUC.' : 'Consulta las solicitudes, el seguimiento de tus casos y el tiempo disponible de soporte.'}}</p>
        <div class="story-items"><div><b>01</b><span>Solicitudes con seguimiento</span></div><div><b>02</b><span>Historial de atención</span></div><div><b>03</b><span>{{staffPortal ? 'Administración según tu rol' : 'Información de tu institución'}}</span></div></div>
      </div>
      <div class="story-footer">Universidad de Colima · Centro SIABUC</div>
    </section>
    <section class="login-area"><form class="login-card" (ngSubmit)="login()">
      <div class="eyebrow">{{staffPortal ? 'ACCESO DE PERSONAL' : 'ACCESO DE CLIENTES'}}</div>
      <h2>{{staffPortal ? 'Iniciar sesión de personal' : 'Iniciar sesión de cliente'}}</h2>
      <p class="muted">{{staffPortal ? 'Ingresa con tu cuenta interna SIABUC. La Federación de Identidades UCOL todavía no está integrada.' : 'Ingresa con tu cuenta SIABUC actual. El acceso por número de póliza y correo electrónico se habilitará en otra etapa.'}}</p>
      @if (error()) {<div class="notice error" role="alert">{{error()}}</div>}
      <label>Usuario<input name="username" [(ngModel)]="username" required autocomplete="username" maxlength="100" placeholder="Tu usuario SIABUC"></label>
      <label>Contraseña<input name="password" [(ngModel)]="password" type="password" required autocomplete="current-password" placeholder="Tu contraseña"></label>
      <button class="btn primary full" [disabled]="busy() || !username.trim() || !password">{{busy() ? 'Verificando…' : 'Iniciar sesión'}} <span aria-hidden="true">→</span></button>
      @if(!staffPortal){
        <div class="login-contacts" aria-label="Contacto SIABUC">
          <h3>Soporte técnico SIABUC</h3>
          <p>Lunes a viernes, 8:00 a 16:00 hrs.</p>
          <p><a href="tel:+523123161000">312 316 1000, ext. 49007</a> · <a href="tel:+523123161052">312 316 1052</a></p>
          <p><a href="mailto:siabuc@ucol.mx">siabuc@ucol.mx</a></p>
          <h3>Comercialización</h3>
          <p>Lunes a viernes, 8:00 a 15:00 hrs. · Teléfono temporalmente suspendido</p>
          <p><a href="mailto:siabucservicios@ucol.mx">siabucservicios@ucol.mx</a></p>
          <p><a href="https://siabuc.ucol.mx" target="_blank" rel="noopener noreferrer">Sitio oficial SIABUC ↗</a></p>
        </div>
      }
      <p class="login-help">¿Necesitas acceso o restablecer tu contraseña? Solicítalo al administrador interno del Centro SIABUC.</p>
      <p class="login-help">@if(staffPortal){¿Eres cliente? <a href="/poliza">Ir al portal de clientes</a>}@else{¿Atiendes o administras el sistema? <a href="/poliza/admin">Acceso para personal SIABUC</a>}</p>
    </form>
    </section>
  </main>
} @else {
  <div class="app-shell"><aside class="sidebar" [class.mobile-open]="menuOpen()"><div class="brand"><span class="brand-mark">S</span><span>SIABUC<small>Centro de soporte</small></span></div><div class="workspace-label">{{api.user()?.role === 'ADMIN' ? 'ADMINISTRACIÓN' : api.user()?.role === 'BILLING' ? 'COMERCIALIZACIÓN' : api.user()?.role === 'TECH' ? 'SOPORTE TÉCNICO' : 'MI INSTITUCIÓN'}}</div><nav aria-label="Navegación principal">
    @if (api.user()?.role === 'ADMIN') {
      <button [class.selected]="page() === 'settings'" (click)="navigate('settings')"><span aria-hidden="true">⚙</span> Configuración de soporte</button>
    }
    @if (api.user()?.role === 'ADMIN') {
      <button [class.selected]="page() === 'users'" (click)="navigate('users')"><span aria-hidden="true">♙</span> Usuarios</button>
    }
    @if (api.user()?.role === 'ADMIN') {
      <button [class.selected]="page() === 'institutions'" (click)="navigate('institutions')"><span aria-hidden="true">▦</span> Instituciones</button>
    }
    @if (api.user()?.role === 'USER') {
      <button [class.selected]="page() === 'clientInformation'" (click)="navigate('clientInformation')"><span aria-hidden="true">▧</span> Mi información SIABUC</button>
    }
    <button [class.selected]="page() === 'licenses'" (click)="navigate('licenses')"><span aria-hidden="true">▧</span> Licencias</button>
    @if (api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING') {
      <button [class.selected]="page() === 'policies'" (click)="navigate('policies')"><span aria-hidden="true">▧</span> Pólizas</button>
    }
    @if (api.user()?.role !== 'BILLING') {
      <button [class.selected]="page() === 'cases'" (click)="navigate('cases')"><span aria-hidden="true">▤</span> Casos de soporte</button>
    }
    @if(api.user()?.role !== 'BILLING'){<button [class.selected]="page() === 'dashboard'" (click)="navigate('dashboard')"><span aria-hidden="true">◫</span> Resumen</button>}
    @if (api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING') {
      <button [class.selected]="page() === 'packages'" (click)="navigate('packages')"><span aria-hidden="true">▤</span> Paquetes y tarifas</button>
    }
    @if (api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING') {
      <button [class.selected]="page() === 'quotes'" (click)="navigate('quotes')"><span aria-hidden="true">▧</span> Cotizaciones</button>
    }
    @if (api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING') {
      <button [class.selected]="page() === 'renewals'" (click)="navigate('renewals')"><span aria-hidden="true">◷</span> Renovaciones</button>
    }
    @if (api.user()?.role !== 'BILLING') {
      <button [class.selected]="page() === 'knowledge'" (click)="navigate('knowledge')"><span aria-hidden="true">▤</span> Base de conocimientos</button>
    }
    @if (api.user()?.role !== 'BILLING') {
      <button [class.selected]="page() === 'officialResources'" (click)="navigate('officialResources')"><span aria-hidden="true">⇩</span> Descargas y recursos</button>
    }
    @if (api.user()?.role === 'ADMIN' || api.user()?.role === 'TECH') {
      <button [class.selected]="page() === 'incidents'" (click)="navigate('incidents')"><span aria-hidden="true">▤</span> Incidencias generales</button>
    }
    @if (api.user()?.role === 'ADMIN' || api.user()?.role === 'TECH') {
      <button [class.selected]="page() === 'replyTemplates'" (click)="navigate('replyTemplates')"><span aria-hidden="true">▤</span> Plantillas</button>
    }
    @if (api.user()?.role === 'ADMIN') {
      <button [class.selected]="page() === 'notifications'" (click)="navigate('notifications')"><span aria-hidden="true">✉</span> Notificaciones</button>
    }
    @if (api.user()?.role === 'ADMIN') {
      <button [class.selected]="page() === 'audit'" (click)="navigate('audit')"><span aria-hidden="true">◷</span> Auditoría</button>
    }
  </nav><div class="sidebar-bottom"><div class="side-note"><span class="status-dot"></span> Cada minuto cuenta<p>Correo y escritorio remoto tienen saldos independientes.</p></div><button class="profile" (click)="navigate('account')"><span class="avatar">{{api.user()?.displayName?.slice(0,1)?.toUpperCase()}}</span><span><b>{{api.user()?.displayName}}</b><small>{{api.user()?.role === 'ADMIN' ? 'Administrador' : api.user()?.role === 'BILLING' ? 'Comercialización' : api.user()?.role === 'TECH' ? 'Técnico de soporte' : 'Usuario de soporte'}}</small></span></button><button class="logout" [disabled]="busy()" (click)="logout()">Cerrar sesión ↗</button></div></aside>
  <div class="workspace"><header class="topbar"><button class="mobile-menu" (click)="menuOpen.set(!menuOpen())" aria-label="Abrir navegación" [attr.aria-expanded]="menuOpen()">☰</button><div class="breadcrumb">Centro de soporte <span>/</span> <b>{{pageTitle()}}</b></div>@if(api.user()?.role === 'USER'){<button type="button" class="btn secondary" (click)="showGuide()">Primeros pasos</button><button type="button" class="btn secondary" (click)="navigate('knowledge')">Centro de ayuda</button>}<app-notification-bell [user]="api.user()" (openCase)="openNotificationCase($event)"/><span class="role-pill">{{api.user()?.role === 'ADMIN' ? 'Administración' : api.user()?.role === 'BILLING' ? 'Portal de comercialización' : api.user()?.role === 'TECH' ? 'Soporte técnico' : 'Portal de atención'}}</span></header>
    <main class="main-content">@if (error()) {<div class="notice error" role="alert">{{error()}}</div>}
      @switch(page()) { @case('licenses'){<app-licenses/>}    @case('packages'){@if(api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING'){<app-support-packages/>}} @case('replyTemplates'){@if(api.user()?.role === 'ADMIN' || api.user()?.role === 'TECH'){<app-reply-templates/>}} @case('incidents'){@if(api.user()?.role === 'ADMIN' || api.user()?.role === 'TECH'){<app-incidents (openCase)="openNotificationCase($event)"/>}} @case('dashboard'){@if(api.user()?.role !== 'BILLING'){<app-dashboard [guideOpenRequest]="guideOpenRequest()" (openCases)="navigate('cases')" (openCase)="openNotificationCase($event)" (newCase)="openNewCase()" (guideDestination)="guideNavigate($event)"/>}} @case('institutions'){<app-institutions/>} @case('users'){<app-users/>} @case('cases'){@if(api.user()?.role !== 'BILLING'){<app-cases [openRequest]="caseOpenRequest()"/>}} @case('audit'){<app-audit/>} @case('account'){<app-account/>}  @case('policies'){@if(api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING'){<app-policies/>}}  @case('quotes'){@if(api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING'){<app-quotes/>}} @case('renewals'){@if(api.user()?.role === 'ADMIN' || api.user()?.role === 'BILLING'){<app-renewals (openQuotes)="navigate('quotes')"/>}}   @case('clientInformation'){@if(api.user()?.role === 'USER'){<app-client-information/>}} @case('knowledge'){@if(api.user()?.role !== 'BILLING'){<app-knowledge-base (openOfficialResources)="navigate('officialResources')"/>}} @case('officialResources'){@if(api.user()?.role !== 'BILLING'){<app-official-resources/>}}   @case('notifications'){@if(api.user()?.role === 'ADMIN'){<app-notifications/>}}  @case('settings'){@if(api.user()?.role === 'ADMIN'){<div class="page-heading"><div><div class="eyebrow">ADMINISTRACIÓN</div><h1>Configuración de soporte</h1><p>Horas incluidas de licencias, horario laboral, plazos de atención y avisos de saldo disponible.</p></div></div><div class="support-settings-stack"><app-license-defaults/><app-support-settings/><app-sla-alert-settings/><app-balance-alert-settings/></div>}} }
    </main><footer class="app-footer">SIABUC · Centro de soporte técnico <span>Historial y tiempo de atención en un solo lugar</span></footer>
  </div></div>
}`,changeDetection: ChangeDetectionStrategy.Eager,
styles:[`.support-settings-stack{display:grid;gap:24px}.sidebar{overflow-y:auto}.sidebar nav{flex-shrink:0}.login-contacts{border-top:1px solid var(--line);padding-top:17px;margin-top:24px;color:#40596b;font-size:12px;line-height:1.55}.login-contacts h3{font-size:13px;margin:12px 0 5px;color:#203a4d}.login-contacts p{margin:4px 0}.login-contacts a{color:#166276;text-decoration:underline}.login-area{align-items:flex-start;overflow:auto}.login-card{margin:auto 0}`]})
export class AppComponent extends PageState implements OnInit {
  readonly api = inject(ApiService); readonly restoring = signal(true); readonly menuOpen = signal(false); readonly page = signal<Page>('dashboard');
  // The portal is selected by the public URL; this is presentation only.
  // The backend independently checks the role on every authenticated request.
  readonly staffPortal = ['/poliza/admin', '/poliza/admin/'].includes(window.location.pathname);
  private portalPath(role: string) { return role === 'USER' ? '/poliza' : '/poliza/admin'; }
  private correctPortal(role: string) {
    const expected = this.portalPath(role);
    if (window.location.pathname !== expected) {
      window.location.replace(expected);
      return false;
    }
    return true;
  }
  readonly caseOpenRequest=signal<CaseOpenRequest|null>(null);
  private caseRequestSequence=0;
  readonly guideOpenRequest=signal(0);
  username=''; password='';
  async ngOnInit() { try {await this.api.restore(); const role=this.api.user()?.role; if(role){this.correctPortal(role);if(role==='BILLING')this.page.set('policies');}} catch(e) {if (!(e instanceof HttpErrorResponse && e.status === 401)) this.error.set(errorMessage(e));} finally {this.restoring.set(false);} }
  navigate(page:Page) {const role=this.api.user()?.role;if(role==='BILLING'&&page==='dashboard')page='policies';if(role==='BILLING'&&!['licenses','dashboard','policies','quotes','renewals','packages','account'].includes(page))return;if(role==='TECH'&&!['licenses','dashboard','cases','knowledge','incidents','replyTemplates','officialResources','account'].includes(page))return;if(role==='USER'&&!['licenses','dashboard','cases','knowledge','clientInformation','officialResources','account'].includes(page))return;this.caseOpenRequest.set(null);if(page!=='dashboard')this.guideOpenRequest.set(0);this.page.set(page);this.menuOpen.set(false);this.error.set('');}
  showGuide(){if(this.api.user()?.role!=='USER')return;this.navigate('dashboard');this.guideOpenRequest.update(n=>n+1);}
  guideNavigate(destination:'cases'|'newCase'|'clientInformation'|'knowledge'){if(this.api.user()?.role!=='USER')return;if(destination==='newCase')this.openNewCase();else this.navigate(destination);}
  openNewCase(){if(this.api.user()?.role!=='USER')return;this.navigate('cases');this.caseOpenRequest.set({create:true,sequence:++this.caseRequestSequence});}
  openNotificationCase(caseId:number){if(this.api.user()?.role==='BILLING'||!Number.isSafeInteger(caseId)||caseId<=0)return;this.navigate('cases');this.caseOpenRequest.set({caseId,sequence:++this.caseRequestSequence});}
  pageTitle() {return {licenses:'Licencias',packages:'Paquetes y tarifas',replyTemplates:'Plantillas',incidents:'Incidencias generales',dashboard:'Resumen',cases:'Casos de soporte',institutions:'Instituciones',users:'Usuarios',audit:'Auditoría',account:'Mi cuenta',notifications:'Correo y notificaciones',settings:'Configuración de soporte',policies:'Pólizas',quotes:'Cotizaciones',renewals:'Renovaciones',clientInformation:'Mi información SIABUC',knowledge:'Base de conocimientos',officialResources:'Descargas y recursos'}[this.page()];}
  login() {void this.perform(async()=>{await this.api.login(this.username.trim(),this.password,this.staffPortal?'staff':'client');this.password='';const role=this.api.user()?.role;if(role&&!this.correctPortal(role))return;this.navigate('dashboard');});}
  logout() {void this.perform(async()=>{await this.api.logout();this.password='';this.caseOpenRequest.set(null);this.page.set('dashboard');});}
}
