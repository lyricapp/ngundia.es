-- Bandeja de revisiones gratis + avisos push del panel de Lyon Ngundia
-- Ejecutar una vez en el editor SQL de Supabase (proyecto de la web).
-- Es seguro ejecutarlo más de una vez: todo va con "if not exists" / "drop policy if exists".

-- ---------- Quién es el administrador ----------
-- Regla de Ricardo (2026-12-19): «Solo debe admitir mi cuenta. Ninguna más.»
-- El panel usa Supabase Auth (correo + contraseña) y el criterio real es la
-- tabla public.admins, que debe contener UNA sola fila: la cuenta de Ricardo.
-- es_admin() devuelve verdadero ÚNICAMENTE si el auth.uid() de la sesión
-- está en public.admins (por la columna id o user_id; si la tabla solo
-- tuviera correo, por el correo exacto de esa única fila, que en Auth es
-- único por cuenta). Sin listas de correos alternativas ni «primera cuenta»:
-- ninguna otra cuenta puede pasar.
-- Orden de activación: 1) crear la cuenta de Ricardo (panel o Add user),
-- 2) comprobar que su fila está en admins (insertarla si falta),
-- 3) ejecutar este SQL, 4) cerrar los registros en Authentication
-- (Providers > Email > «Allow new users to sign up» desactivado).
create or replace function public.es_admin()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_ok    boolean := false;
begin
  if v_uid is null then
    return false;
  end if;
  begin
    execute 'select exists (select 1 from public.admins where id = $1)' into v_ok using v_uid;
  exception when undefined_column then
    begin
      execute 'select exists (select 1 from public.admins where user_id = $1)' into v_ok using v_uid;
    exception when undefined_column then
      -- La tabla admins solo guarda correo: pasa únicamente la cuenta cuyo
      -- correo es el de la fila (en Auth cada correo es de una sola cuenta).
      execute 'select exists (select 1 from public.admins where lower(email) = $1)' into v_ok using v_email;
    end;
  end;
  return coalesce(v_ok, false);
end;
$$;

-- El panel consulta es_admin() para saber si la sesión puede ver la bandeja.
grant execute on function public.es_admin() to anon, authenticated;

-- ---------- Tabla de solicitudes de revisión ----------
create table if not exists public.solicitudes_revision (
  id          uuid primary key default gen_random_uuid(),
  creado_en   timestamptz not null default now(),
  nombre      text not null check (char_length(nombre) between 1 and 80),
  negocio     text not null check (char_length(negocio) between 1 and 120),
  ciudad      text check (char_length(ciudad) <= 80),
  contacto    text not null check (char_length(contacto) between 1 and 200),
  telefono    text check (char_length(telefono) <= 25),
  correo      text check (char_length(correo) <= 120),
  servicio    text check (char_length(servicio) <= 120),
  sector      text check (char_length(sector) <= 60),
  web         text check (char_length(web) <= 200),
  mensaje     text check (char_length(mensaje) <= 2000),
  idioma      text check (char_length(idioma) <= 10),
  estado      text not null default 'nueva' check (estado in ('nueva', 'leida', 'atendida')),
  leida_en    timestamptz,
  -- Anti-spam básico: un mensaje con más de 3 enlaces no entra.
  check ((length(coalesce(mensaje, '')) - length(replace(lower(coalesce(mensaje, '')), 'http', ''))) / 4 <= 3)
);

create index if not exists solicitudes_revision_estado_fecha
  on public.solicitudes_revision (estado, creado_en desc);

alter table public.solicitudes_revision enable row level security;

drop policy if exists "solicitudes: el formulario puede enviar" on public.solicitudes_revision;
create policy "solicitudes: el formulario puede enviar"
  on public.solicitudes_revision
  for insert
  to anon, authenticated
  with check (estado = 'nueva' and leida_en is null);

drop policy if exists "solicitudes: solo el administrador lee" on public.solicitudes_revision;
create policy "solicitudes: solo el administrador lee"
  on public.solicitudes_revision
  for select
  to authenticated
  using (public.es_admin());

drop policy if exists "solicitudes: solo el administrador actualiza" on public.solicitudes_revision;
create policy "solicitudes: solo el administrador actualiza"
  on public.solicitudes_revision
  for update
  to authenticated
  using (public.es_admin())
  with check (public.es_admin() and estado in ('nueva', 'leida', 'atendida'));

drop policy if exists "solicitudes: solo el administrador borra" on public.solicitudes_revision;
create policy "solicitudes: solo el administrador borra"
  on public.solicitudes_revision
  for delete
  to authenticated
  using (public.es_admin());

revoke all on public.solicitudes_revision from anon;
grant insert on public.solicitudes_revision to anon, authenticated;
grant select, update, delete on public.solicitudes_revision to authenticated;

-- Tiempo real: el panel se entera al instante de cada solicitud nueva.
do $$
begin
  alter publication supabase_realtime add table public.solicitudes_revision;
exception
  when duplicate_object then null;
end $$;

-- ---------- Suscripciones push del panel ----------
create table if not exists public.push_subs (
  id          uuid primary key default gen_random_uuid(),
  creado_en   timestamptz not null default now(),
  endpoint    text not null unique check (char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) <= 200),
  auth        text not null check (char_length(auth) <= 100),
  user_agent  text check (char_length(user_agent) <= 300)
);

alter table public.push_subs enable row level security;

drop policy if exists "push: solo el administrador" on public.push_subs;
create policy "push: solo el administrador"
  on public.push_subs
  for all
  to authenticated
  using (public.es_admin())
  with check (public.es_admin());

revoke all on public.push_subs from anon;
grant select, insert, update, delete on public.push_subs to authenticated;

-- Comprobación rápida (debe devolver las dos tablas):
-- select table_name from information_schema.tables
--  where table_schema = 'public' and table_name in ('solicitudes_revision', 'push_subs');

-- ---------- Origen de la solicitud (Google Maps, QR, etc.) ----------
-- Columna añadida el 2026-12-20: la web envía el origen de la visita
-- (parámetros utm_* o ref; «web» si no hay marca) y el panel lo muestra
-- como etiqueta, p. ej. «Google Maps» para el perfil de empresa.
alter table public.solicitudes_revision
  add column if not exists origen text check (char_length(origen) <= 120);
