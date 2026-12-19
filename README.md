# Facebook Marketplace (Tauri)

App de escritorio que abre **solo Facebook Marketplace** en una ventana propia.

## Qué hace

- Abre directamente `https://www.facebook.com/marketplace/` con sesión persistente
  (los datos se guardan en `~/.local/share/com.apku.facebookmarketplace` en Linux).
- Bloquea cualquier navegación fuera de `/marketplace/...` y de las rutas
  necesarias para iniciar sesión (`/login`, `/checkpoint`,
  `/two_step_verification`, `/recover`). También bloquea ventanas nuevas
  (`window.open`).
- Inyecta `cleanup.js` en cada página:
  - quita el header y deja solo el botón de Messenger flotando abajo a la
    derecha (donde estaba "Nuevo mensaje");
  - sube el aside y el contenido al top 0;
  - oculta categorías de Marketplace, el botón Notificaciones del aside y las
    publicaciones marcadas como "Publicidad".
- Conserva buscador, filtros, publicaciones y el panel de chats de Messenger.

## Estructura

- `cleanup.js` — script que oculta la interfaz no deseada (se inyecta al inicio
  de cada página).
- `src-tauri/src/main.rs` — ventana, user agent, bloqueo de navegación e
  inyección de `cleanup.js`.
- `src-tauri/tauri.conf.json` — configuración de la app y del empaquetado.
- `src-tauri/icons/` — iconos generados con `tauri icon`.
- `dist/index.html` — página vacía de relleno (la ventana carga la URL remota).
- `.github/workflows/build.yml` — compilación automática para Linux, Windows y
  macOS en GitHub Actions.

## Generar los instaladores

Requisitos: Node.js 20+, Rust (rustup) y las dependencias del sistema.

### Linux (Linux Mint / Ubuntu / Debian)

```bash
sudo apt update
sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
npm install
npm run build
```

Los paquetes ya generados están copiados en `instaladores/` (y también en
`src-tauri/target/release/bundle/`):
- `Facebook Marketplace_1.0.0_amd64.deb` → instalar con
  `sudo apt install "./Facebook Marketplace_1.0.0_amd64.deb"`
- `Facebook Marketplace_1.0.0_amd64.AppImage` →
  `chmod +x "Facebook Marketplace_1.0.0_amd64.AppImage"` y ejecutarlo. Si el
  sistema no tiene FUSE 2, ejecutar con `--appimage-extract-and-run` o instalar
  `libfuse2t64`.

### Windows

Instalar Rust (rustup), Node.js 20+ y Microsoft C++ Build Tools. WebView2 ya
viene con Windows 10/11. Luego:

```powershell
npm install
npm run build
```

El instalador queda en `src-tauri/target/release/bundle/nsis/` (y/o `msi/`).

### macOS

Instalar Xcode Command Line Tools, Rust y Node.js 20+. Luego:

```bash
npm install
npm run build
```

El `.dmg` / `.app` queda en `src-tauri/target/release/bundle/dmg/`.

### Compilar los tres sistemas sin tener cada máquina

Subí el proyecto a un repositorio de GitHub y ejecutá el workflow
**Build** (`.github/workflows/build.yml`). Genera los instaladores de Linux,
Windows y macOS y los deja como *artifacts* para descargar y compartir.

## Cómo compartirlo

1. Compilá (o descargá del workflow) el instalador del sistema de la otra PC.
2. Pasale el archivo `.deb`, `.AppImage`, `.exe` o `.dmg` y que lo instale.
3. Al abrir la app, cada persona inicia sesión con su propia cuenta de Facebook;
   la sesión queda guardada en su equipo.

No hace falta que la otra PC tenga Chrome ni Node.js: Tauri usa el WebView del
sistema (WebKitGTK en Linux, WebView2 en Windows, WKWebView en macOS).

## Personalización

- **Qué se oculta**: editar `cleanup.js`.
- **Rutas permitidas / URL inicial**: editar `ALLOWED_PATHS` y `START_URL` en
  `src-tauri/src/main.rs`.
- **User agent**: `USER_AGENT` en `src-tauri/src/main.rs`.

## Nota

Es una ventana dedicada al sitio real de Facebook para uso personal: no
automatiza, no scrapea ni evita el inicio de sesión.
