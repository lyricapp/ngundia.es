# Web de Lyon Ngundia

Web pública en 7 idiomas y panel privado de contactos (`/contactos/`).

- Archivos estáticos: no hace falta compilar nada. GitHub Pages los sirve tal cual.
- `contactos/` es el panel: solo entra la cuenta del administrador (Supabase con seguridad por filas). No aparece en Google (`noindex` y `robots.txt`).
- `estadisticas.js`: cuenta visitas anónimas, sin cookies.
- `ligero.js`: evita que el iPhone recargue la página al hacer zoom rápido.
## Bandeja de revisiones gratis

El formulario de la web guarda cada solicitud en la tabla `solicitudes_revision` de Supabase y Ricardo las ve en **Más › Bandeja de revisiones** dentro del panel (con aviso en Hoy y contador). Sin correos.

Para activarla (una sola vez):

1. En Supabase, abre **SQL Editor**, pega todo el contenido de `supabase/solicitudes-revision.sql` y pulsa **Run**. Crea la tabla de solicitudes, la de suscripciones push y las políticas de seguridad (el formulario puede enviar; solo el administrador puede leer).
2. Crea tu cuenta de administrador en el panel: ábrelo (no la demostración: ahí no se guarda nada) y en **Crea tu cuenta** regístrate con tu correo y una contraseña de al menos 10 caracteres. Solo tu cuenta es la administradora (una única fila en la tabla `admins`); sin ella, la bandeja queda oculta por seguridad. Si Supabase te manda un correo de confirmación, toca el enlace y luego entra. Después, en Supabase **Authentication › Providers › Email** desactiva **«Allow new users to sign up»** para que ninguna otra cuenta pueda registrarse.
3. En el panel, abre la bandeja y pulsa **Activar avisos** en cada móvil donde quieras recibir la notificación (en iPhone hay que abrir el panel desde el icono de la pantalla de inicio). El panel solo dice «activados» cuando la suscripción consta guardada en el servidor.

### Avisos push (notificación al móvil)

- La clave pública VAPID ya va en el código del panel (`VAPID_PUB` en `contactos/index.html`). La clave privada **no** está en este repositorio: vive solo como secreto en Supabase.
- Crea la Edge Function `aviso-revision` con el código de `supabase/functions/aviso-revision/index.ts` (en Supabase: **Edge Functions › Deploy a new function**, pega el código y despliega).
- En **Edge Functions › Secrets** añade: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:ricardomitogo@gmail.com`) y `WEBHOOK_SECRET` (una clave larga inventada por ti).
- En **Database › Webhooks** crea un webhook: tabla `solicitudes_revision`, evento **Insert**, tipo **Edge Function** → `aviso-revision`, y añade la cabecera `x-webhook-secret` con el mismo valor de `WEBHOOK_SECRET`.
- A partir de ahí, cada solicitud nueva envía una notificación a los móviles suscritos y abre la bandeja al tocarla.

## Cuando conectes el dominio ngundia.es

1. Añade un archivo `CNAME` con `ngundia.es` (o ponlo en Settings › Pages › Custom domain).
2. Cambia las URL `https://lyricapp.github.io/ngundia.es` por `https://ngundia.es` en las 7 páginas (canonical, hreflang, Open Graph y datos estructurados), en `sitemap.xml` y en `robots.txt`.
3. En `404.html`, cambia el enlace `/ngundia.es/` por `/`.
4. Si quieres usar `contacto@ngundia.es`, sustituye `ricardomitogo@gmail.com` en las páginas y en la privacidad una vez el correo del dominio reciba mensajes.
