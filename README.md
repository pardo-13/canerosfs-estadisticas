# Cañeros FS Fantasy — Liga Local Fútbol Sala Alcalá 2026-2027

Aplicación web 100% local (sin servidor ni base de datos externa) para gestionar la plantilla, el calendario, las estadísticas en vivo desde el banquillo y las puntuaciones Fantasy de **Cañeros FS**.

## Cómo usarla

- **Opción 1 (Directa):** Haz doble clic en `index.html` para abrirla directamente en tu navegador (Chrome, Edge, Safari, Firefox).
- **Opción 2 (Servidor local):** Desde esta carpeta ejecuta:
  ```bash
  python -m http.server 8080
  ```
  y abre `http://localhost:8080`.

## Estructura

- `index.html` — Interfaz principal y navegación (móvil + escritorio).
- `css/styles.css` — Estilos oscuros, botones táctiles de banquillo y animaciones.
- `js/defaults.js` — Calendario precargado (10 jornadas 2026-2027), posiciones y reglas de puntuación.
- `js/scoring.js` — Motor de cálculo de puntos Fantasy y estadísticas acumuladas.
- `js/storage.js` — Persistencia en `localStorage`, exportación/importación JSON y exportación CSV para Excel.
- `js/whatsapp.js` — Generador de resumen formateado para WhatsApp y OnzeGol.
- `js/app.js` — Lógica interactiva de la aplicación y Modo Banquillo.
