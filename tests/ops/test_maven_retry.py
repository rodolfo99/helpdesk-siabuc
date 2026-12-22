"""Exercise build retry decisions without network access or actual waits."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[2] / 'backend' / 'mvn-retry'


@unittest.skipUnless(shutil.which('sh'), 'POSIX shell used by Docker and Linux CI')
class MavenRetryTests(unittest.TestCase):
    def build(self, error, failures):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            for name, body in {
                'mvn': """echo "$*" >> calls
if [ "$(wc -l < calls)" -le "$FAILURES" ]; then
    echo "$DIAGNOSTIC" >&2
    exit 7
fi
echo "BUILD SUCCESS"
""",
                'sleep': 'echo "$1" >> delays\n'
            }.items():
                program = directory / name
                program.write_text('#!/bin/sh\n' + body)
                program.chmod(0o755)
            result = subprocess.run(['sh', str(SCRIPT), '-Ppostgres-it', 'verify'], cwd=tmp,
                                    env={**os.environ, 'PATH': tmp + os.pathsep + os.environ['PATH'],
                                         'DIAGNOSTIC': error, 'FAILURES': str(failures)},
                                    capture_output=True, text=True, timeout=5)
            calls = (directory / 'calls').read_text().splitlines()
            self.assertTrue(all(call == '-B -ntp -U -Ppostgres-it verify' for call in calls))
            self.assertIn(error, result.stderr)
            delays = directory / 'delays'
            return result.returncode, len(calls), delays.read_text().splitlines() if delays.exists() else []

    def test_recovers_after_rate_limit(self):
        self.assertEqual(self.build('Could not transfer artifact from central: status code: 429', 1),
                         (0, 2, ['15']))

    def test_stops_after_three_transport_failures(self):
        self.assertEqual(self.build('Could not transfer artifact: Connection reset', 3),
                         (7, 3, ['15', '45']))

    def test_does_not_repeat_permanent_errors_or_assertions(self):
        for error in ['Could not transfer artifact: status code: 404', 'Compilation failure',
                      'Tests run: 1, Failures: 1. Expected status code: 429']:
            with self.subTest(error=error):
                self.assertEqual(self.build(error, 1), (7, 1, []))
