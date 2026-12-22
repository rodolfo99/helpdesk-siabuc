// Disposable installation only. No API interception, external SMTP or production data.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {expect} from 'playwright/test';

const {E2E_BASE_URL, E2E_ADMIN_PASSWORD, E2E_DISPOSABLE_DATABASE} = process.env;
assert.equal(E2E_DISPOSABLE_DATABASE, 'true', 'Requires a fresh, disposable database');
assert(E2E_ADMIN_PASSWORD, 'Set E2E_ADMIN_PASSWORD for the disposable administrator');
const base = new URL(E2E_BASE_URL);
assert.equal(base.hostname, '127.0.0.1');
assert.equal(base.protocol, 'http:');
const browser = await chromium.launch({executablePath: process.env.E2E_CHROMIUM_PATH || undefined});
const errors = [];
const button = (page, name) => page.getByRole('button', {name, exact: true});
const navigate = (page, name) => button(page.getByRole('navigation'), name).click();
const field = (page, name) => page.locator('[name="' + name + '"]');
const config = async page => {
  const response = await page.request.get('/api/notifications/config');
  assert.equal(response.status(), 200);
  const settings = await response.json();
  assert.equal(settings.configuredEnabled, false, 'Never run this test with live mail');
  return settings;
};

async function login(portal, username, password) {
  const page = await browser.newPage({baseURL:base.origin, timezoneId:'UTC'});
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(portal);
  await field(page, 'username').fill(username);
  await field(page, 'password').fill(password);
  await button(page, 'Iniciar sesión').click();
  await expect(page.getByRole('navigation')).toBeVisible({timeout:12000});
  return page;
}

try {
  const admin = await login('/poliza/admin', 'admin', E2E_ADMIN_PASSWORD);
  const initial = await config(admin);
  assert.equal(initial.source, 'ENV');
  assert.equal(initial.webConfigured, false);
  const institutions = await admin.request.get('/api/institutions');
  assert.equal(institutions.status(), 200);
  assert.deepEqual(await institutions.json(), [], 'Expected an empty installation');
  const institution = 'Biblioteca de prueba';
  const username = 'cliente194';
  const password = randomUUID();
  await navigate(admin, 'Instituciones');
  await admin.getByRole('button', {name:/Nueva institución/}).click();
  await field(admin, 'name').fill(institution);
  await field(admin, 'emailHours').fill('2');
  await field(admin, 'remoteHours').fill('1');
  await button(admin, 'Guardar institución').click();
  await expect(admin.getByRole('row').filter({hasText:institution})).toBeVisible();
  await navigate(admin, 'Usuarios');
  await admin.getByRole('button', {name:/Nuevo usuario/}).click();
  await field(admin, 'displayName').fill('Cliente de prueba');
  await field(admin, 'username').fill(username);
  await field(admin, 'institutionId').selectOption({label:institution});
  await field(admin, 'password').fill(password);
  await button(admin, 'Guardar usuario').click();
  const userRow = admin.getByRole('row').filter({hasText:username});
  await expect(userRow).toBeVisible();
  const client = await login('/poliza', username, password);
  await expect(button(client.getByRole('navigation'), 'Usuarios')).toHaveCount(0);
  for (const path of ['/api/users', '/api/notifications/smtp/web']) {
    assert.equal((await client.request.get(path)).status(), 403, path);
  }
  console.log('PASS separate logins and client permission boundaries');

  const title = 'Error al importar registros';
  await navigate(client, 'Casos de soporte');
  await client.getByRole('button', {name:/Nuevo caso/}).click();
  await field(client, 'title').fill(title);
  await field(client, 'description').fill('La importación del catálogo se detiene en la segunda ficha.');
  await button(client, 'Revisar solicitud').click();
  await button(client, 'Confirmar y crear caso').click();
  await expect(client.getByRole('heading', {name:title})).toBeVisible();
  await button(client, 'Adjuntos del caso').click();
  const buffer = Buffer.from('Diagnóstico sintético de importación\n');
  const name = 'diagnostico.txt';
  await client.getByLabel('Agregar archivo').setInputFiles({name, mimeType:'text/plain', buffer});
  await button(client, 'Adjuntar archivo').click();
  await expect(button(client, 'Descargar ' + name)).toBeVisible();

  await navigate(admin, 'Casos de soporte');
  await admin.locator('.case-title-button').filter({hasText:title}).click();
  await button(admin, 'Tomar caso').click();
  await expect(admin.getByText(/Caso asignado a tu cuenta/)).toBeVisible();
  const reply = 'Revisamos el archivo y proponemos una sesión.';
  await field(admin, 'entryDescription').fill(reply);
  await button(admin, 'Agregar al historial').click();
  await expect(admin.locator('#case-history')).toContainText(reply);
  await button(admin, 'Adjuntos del caso').click();
  const download = admin.waitForEvent('download');
  await button(admin, 'Descargar ' + name).click();
  assert.deepEqual(await readFile(await (await download).path()), buffer);
  console.log('PASS ticket creation, assignment, reply and attachment bytes');

  await button(admin, 'Agenda remota').click();
  const tomorrow = new Date(Date.now()+86400000).toISOString().slice(0,10);
  await field(admin, 'sessionStart').fill(tomorrow+'T16:00');
  await field(admin, 'sessionEnd').fill(tomorrow+'T16:30');
  await field(admin, 'sessionNote').fill('Verificar la importación del catálogo');
  await button(admin, 'Proponer al cliente').click();
  await expect(admin.locator('.session-card')).toContainText('Propuesta');
  await button(client, 'Agenda remota').click();
  await button(client, 'Confirmar horario').click();
  await expect(client.locator('.session-card')).toContainText('Confirmada');
  await button(admin, 'Actualizar agenda').click();
  await expect(admin.locator('.session-card')).toContainText('Confirmada');
  console.log('PASS remote session confirmed across both accounts');

  await navigate(admin, 'Usuarios');
  await button(userRow, 'Editar acceso').click();
  const newPassword = randomUUID();
  await field(admin, 'password').fill(newPassword);
  await button(admin, 'Guardar usuario').click();
  await expect(admin.getByText(/Usuario guardado/)).toBeVisible();
  assert.equal((await client.request.get('/api/auth/me')).status(), 401);
  const renewed = await login('/poliza', username, newPassword);
  await navigate(renewed, 'Casos de soporte');
  await renewed.locator('.case-title-button').filter({hasText:title}).click();
  await expect(renewed.locator('#case-history')).toContainText(reply);
  console.log('PASS administrative reset, session invalidation and persisted history');

  await navigate(admin, 'Notificaciones');
  await button(admin, 'Editar configuración SMTP').click();
  await admin.getByLabel('Modalidad de envío').selectOption('POSTFIX');
  await admin.getByLabel('Correo del remitente').fill('soporte@example.test');
  await button(admin, 'Guardar configuración').click();
  const source = admin.getByLabel('Utilizar configuración web');
  await expect(source).toBeEnabled();
  assert.equal((await config(admin)).source, 'ENV');
  for (const target of ['WEB','ENV']) {
    admin.once('dialog', dialog => dialog.accept());
    const changed = admin.waitForResponse(r => r.url().endsWith('/api/notifications/smtp/source') && r.request().method()==='PUT');
    await source.click();
    assert.equal((await changed).status(), 200);
    const mail = await config(admin);
    assert.equal(mail.source, target);
    assert.equal(mail.webConfigured, true);
    await expect(source).toBeChecked({checked:target==='WEB'});
  }
  console.log('PASS SMTP source selection and profile retention with delivery disabled');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
