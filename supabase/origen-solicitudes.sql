-- Origen de las solicitudes de revisión gratis (2026-12-20)
-- Ejecutar una vez en el editor SQL de Supabase (proyecto de la web).
-- Añade la columna «origen»: la web guarda ahí la marca de la visita
-- (utm_source/utm_medium/utm_campaign o ref; «web» sin marca) y el panel
-- muestra «Google Maps» cuando la solicitud viene del perfil de empresa.
-- No toca políticas ni la cuenta admin única. Seguro de repetir.
alter table public.solicitudes_revision
  add column if not exists origen text check (char_length(origen) <= 120);
