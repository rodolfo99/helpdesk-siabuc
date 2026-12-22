#!/usr/bin/env python3
"""Empaqueta los fuentes versionados 1.9.4 con manifiesto y CRC, sin datos locales."""
from __future__ import annotations
import argparse
import hashlib
import json
import stat
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VERSION = '1.9.4'


def package(output: Path, windows: bool = False) -> Path:
    if (ROOT / 'VERSION').read_text().strip() != VERSION:
        raise RuntimeError('Los fuentes no corresponden a 1.9.4.')
    for name in ('frontend/package.json', 'frontend/package-lock.json'):
        if json.loads((ROOT / name).read_text())['version'] != VERSION:
            raise RuntimeError('Versión npm inconsistente: ' + name)
    lock = json.loads((ROOT / 'frontend/package-lock.json').read_text())
    if lock['packages']['']['version'] != VERSION:
        raise RuntimeError('Versión raíz del lockfile inconsistente.')
    pom = ET.parse(ROOT / 'backend/pom.xml')
    jar = 'siabuc-helpdesk-' + VERSION
    if pom.findtext('{*}version') != VERSION or pom.findtext('{*}build/{*}finalName') != jar:
        raise RuntimeError('Versión o artefacto Maven inconsistente.')
    for path in ('backend/Dockerfile', 'scripts/manage.py'):
        if jar + '.jar' not in (ROOT / path).read_text(encoding='utf-8'):
            raise RuntimeError('Nombre del JAR inconsistente en ' + path)
    names = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
    excluded = {'.git', 'node_modules', 'target', 'dist', 'backups', '.runtime', '__pycache__'}
    files = []
    for name in sorted(filter(None, names)):
        rel, path = Path(name), ROOT / name
        if not path.is_file() or path.is_symlink() or any(p in excluded for p in rel.parts):
            continue
        if rel.name in {'.env', '.npmrc', '.pypirc', 'MANIFEST-SHA256.txt'}:
            continue
        if rel.name.startswith('.env.') and rel.name not in {'.env.example', '.env.gmail.example'}:
            continue
        if rel.suffix.lower() in {'.zip', '.dump', '.pyc', '.pem', '.key', '.p12', '.pfx', '.log'}:
            continue
        if windows and rel.suffix.lower() == '.sh':
            continue
        files.append((name, path.read_bytes()))
    required = {'VERSION', 'docs/VERSION-1.9.4.md', 'frontend/src/app/case-status.ts',
                'backend/src/main/resources/db/migration/V27__license_support_balances.sql',
                'scripts/manage.py', 'docs/ALCANCE-ACTUAL.md',
                'backend/src/main/resources/db/migration/V32__retire_optional_modules.sql',
                'docs/ACCESOS-ADRIANA.md',
                'backend/src/main/resources/db/migration/V28__client_guide_completed.sql',
                'backend/src/main/resources/db/migration/V29__client_case_reads.sql',
                'backend/src/main/resources/db/migration/V30__official_resources.sql',
                'backend/src/main/resources/db/migration/V31__client_login_lockout.sql'}
    required.update({'docs/SMTP-WEB.md',
                     'backend/src/main/java/mx/siabuc/helpdesk/SmtpSettings.java',
                     'backend/src/main/resources/db/migration/V33__smtp_configuration.sql',
                     'backend/src/main/resources/db/migration/V34__smtp_source_selector.sql'})
    required.update({'backend/pom.xml', 'backend/Dockerfile', 'backend/mvn-retry', 'db/Dockerfile',
                     'frontend/Dockerfile', 'frontend/package.json', 'frontend/package-lock.json',
                     'docker-compose.yml', 'docker-compose.dev.yml', '.env.example', '.env.gmail.example',
                     'tests/e2e/support.e2e.mjs', 'scripts/release-1.9.4.py'})
    required.update({'LEEME-WINDOWS.md', 'docs/WINDOWS.md', 'configurar-gmail.py'})
    launchers = ('configurar', 'configurar-gmail', 'compilar', 'iniciar',
                 'iniciar-dev', 'detener')
    required.update(name + '.bat' for name in launchers)
    if not windows:
        required.update(name + '.sh' for name in launchers)
    if not required.issubset(name for name, _ in files):
        raise RuntimeError('Faltan fuentes 1.9.4 versionados en Git.')
    manifest = '\n'.join(hashlib.sha256(data).hexdigest() + '  ' + name for name, data in files) + '\n'
    output.mkdir(parents=True, exist_ok=True)
    target = output / ('SIABUC-Helpdesk-' + VERSION + ('-Windows' if windows else '') + '.zip')
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in files + [('MANIFEST-SHA256.txt', manifest.encode())]:
            entry = zipfile.ZipInfo('siabuc-helpdesk/' + name, (2026, 12, 21, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = (stat.S_IFREG | (0o755 if name.endswith('.sh') else 0o644)) << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, data)
    with zipfile.ZipFile(target) as archive:
        if archive.testzip() is not None:
            raise RuntimeError('Error CRC en ZIP.')
        for name, data in files:
            if archive.read('siabuc-helpdesk/' + name) != data:
                raise RuntimeError('Contenido inconsistente: ' + name)
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    target.with_suffix('.zip.sha256').write_text(digest + '  ' + target.name + '\n')
    print(json.dumps({'path': str(target), 'files': len(files), 'sha256': digest}))
    return target


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--package', action='store_true', required=True)
    parser.add_argument('--output', type=Path, default=ROOT / 'release-output')
    parser.add_argument('--windows', action='store_true',
                        help='Crear la distribución Windows con lanzadores .bat y sin archivos .sh.')
    args = parser.parse_args()
    package(args.output, windows=args.windows)
