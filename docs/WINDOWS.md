# Windows

Requiere Docker Desktop con contenedores Linux y Python 3.10 o posterior (`py` o `python` en PATH). Descomprime o clona el proyecto completo en una carpeta; no ejecutes los lanzadores dentro de la vista de un ZIP.

Desde PowerShell:

```powershell
cd "C:\SIABUC\helpdesk"
.\configurar.bat
.\iniciar.bat
```

Configura la cuenta inicial en `.env` y entra en `http://127.0.0.1:4200/poliza/admin`. Los clientes usan `/poliza`. Usa `127.0.0.1` o el nombre real del servidor en el navegador, no `0.0.0.0`. El puerto se puede configurar.

Se conservan seis lanzadores: `configurar`, `configurar-gmail`, `compilar`, `iniciar`, `iniciar-dev` y `detener`. `iniciar-dev.bat` utiliza Docker; el desarrollo nativo con recarga sigue siendo Linux/WSL2. `compilar.bat` compila dentro de Docker. `detener.bat` detiene sin borrar volúmenes.

Para actualizar, conserva `.env`, `COMPOSE_PROJECT_NAME` y los volúmenes. Compila en una carpeta nueva, detén la instalación anterior y arranca desde la nueva con `iniciar.bat`. Desde 1.9.3 se conserva V34. Mantén la misma clave de cifrado del perfil SMTP. Consulta [Alcance y actualización](ALCANCE-ACTUAL.md). No uses `down -v` ni ejecutes ambas versiones contra la misma base.

El workflow de lanzadores prueba los seis `.bat --help` en Windows y la conservación de argumentos con espacios y códigos de salida. Eso no equivale a iniciar Docker Desktop con el sistema completo.

Desde un checkout con los archivos agregados a Git, `py -3 scripts/release-1.9.4.py --package --output release-output` genera fuentes para ambos sistemas. `--windows` genera solo lanzadores `.bat`. El empaquetador excluye configuración privada, dependencias y datos de ejecución. No cambia la versión publicada.
