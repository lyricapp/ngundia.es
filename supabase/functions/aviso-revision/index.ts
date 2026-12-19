// Aviso push cuando entra una solicitud de revisión gratis.
// Lo dispara un Database Webhook de Supabase al insertar en solicitudes_revision.
// Secretos necesarios (Edge Functions > Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:tu@correo)
//   WEBHOOK_SECRET (el mismo valor que pongas en la cabecera del webhook)
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los inyecta Supabase automáticamente.

import webpush from "npm:web-push@3.6.7";

const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:ricardomitogo@gmail.com";
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

type Solicitud = {
  nombre?: string;
  negocio?: string;
  ciudad?: string;
  servicio?: string;
};

async function subs(): Promise<Array<{ id: string; endpoint: string; p256dh: string; auth: string }>> {
  const r = await fetch(`${SB_URL}/rest/v1/push_subs?select=id,endpoint,p256dh,auth`, {
    headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}` },
  });
  if (!r.ok) throw new Error(`push_subs ${r.status}`);
  return await r.json();
}

async function borrarSub(id: string) {
  await fetch(`${SB_URL}/rest/v1/push_subs?id=eq.${id}`, {
    method: "DELETE",
    headers: { apikey: SB_SERVICE, Authorization: `Bearer ${SB_SERVICE}` },
  }).catch(() => {});
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Método no válido", { status: 405 });
  if (WEBHOOK_SECRET && req.headers.get("x-webhook-secret") !== WEBHOOK_SECRET) {
    return new Response("No autorizado", { status: 401 });
  }
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return new Response(JSON.stringify({ ok: false, error: "Faltan los secretos VAPID" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  let rec: Solicitud = {};
  try {
    const cuerpo = await req.json();
    rec = cuerpo.record ?? cuerpo ?? {};
  } catch {
    return new Response("Cuerpo no válido", { status: 400 });
  }

  const quien = [rec.negocio || rec.nombre, rec.ciudad].filter(Boolean).join(" · ");
  const aviso = JSON.stringify({
    title: "Nueva solicitud de revisión",
    body: quien || "Alguien ha pedido la revisión gratis en tu web.",
    url: "./#bandeja",
  });

  let enviados = 0;
  let fallidos = 0;
  for (const s of await subs()) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        aviso,
        { TTL: 86400 },
      );
      enviados++;
    } catch (e) {
      fallidos++;
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await borrarSub(s.id); // suscripción muerta
    }
  }

  return new Response(JSON.stringify({ ok: true, enviados, fallidos }), {
    headers: { "Content-Type": "application/json" },
  });
});
