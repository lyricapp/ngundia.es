# Web de Lyon Ngundia

Web pública en 7 idiomas y panel privado de contactos (`/contactos/`).

- Archivos estáticos: no hace falta compilar nada. GitHub Pages los sirve tal cual.
- `contactos/` es el panel: solo entra la cuenta del administrador (Supabase con seguridad por filas). No aparece en Google (`noindex` y `robots.txt`).
- `estadisticas.js`: cuenta visitas anónimas, sin cookies.
- `ligero.js`: evita que el iPhone recargue la página al hacer zoom rápido.
- Cuando tengas el dominio, añade un archivo `CNAME` con `ngundia.es` (o ponlo en Settings › Pages › Custom domain).
