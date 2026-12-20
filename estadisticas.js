/* Estadísticas de la web de Lyon Ngundia.
   Anónimas y sin cookies: no guarda nada en el navegador, no usa identificadores
   y la base de datos no guarda la IP. Envía una sola línea por visita al salir:
   tiempo, móvil o no, idioma, de dónde llega, qué secciones abre y qué botones toca.
   Se ve en el panel: Más › Estadísticas de la web. */
(function () {
  var SB_URL = 'https://iwhzfnpuqeajserrrtmx.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml3aHpmbnB1cWVhanNlcnJydG14Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NDc2ODYsImV4cCI6MjExMzEyMzY4Nn0.faDnbs1bAKN_cIKzQsFZODWq4viswvqXpsx5Ea2Ue9A';
  var h = location.hostname;
  if (location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' || /claude|usercontent/.test(h)) return;
  if (navigator.webdriver || /bot|crawl|spider|preview|lighthouse/i.test(navigator.userAgent)) return;
  try { if (localStorage.getItem('lnYo')) return; } catch (e) {} /* tus propias visitas (abriste el panel en este móvil) no cuentan */
  var ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
  if (ref && ref === h) return; /* cambio de idioma o de página dentro de la web: ya contada */

  var q = location.search, origen = 'directo';
  if (/utm_campaign=perfil-google/i.test(q)) origen = 'maps';
  if (/[?&](qr|utm_source=qr)\b/i.test(q)) origen = 'qr';
  else if (/maps\.|google\.[a-z.]+\/maps/i.test(ref + document.referrer)) origen = 'maps';
  else if (/google\./i.test(ref)) origen = 'google';
  else if (/instagram/i.test(ref)) origen = 'instagram';
  else if (/facebook|fb\.com|fb\.me/i.test(ref)) origen = 'facebook';
  else if (ref) origen = 'otros';

  var sec = {}, bot = {}, sol = false, visible = 0, desde = document.visibilityState === 'visible' ? Date.now() : 0, enviado = false;
  var marca = function (o, k) { if (k) o[k] = 1; };

  /* Secciones: desplegables del menú, preguntas, privacidad y bloques que se ven al bajar */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentElement; if (!t) return;
    var m = t.closest('[aria-controls^="p-"]'); if (m) marca(sec, m.getAttribute('aria-controls').slice(2));
    if (t.closest('[data-priv]')) marca(sec, 'privacidad');
    if (t.closest('.map')) marca(sec, 'mapa'); /* tocar el mapa de Alicante */
    if (t.closest('#t-faq ~ * summary, section[aria-labelledby="t-faq"] summary')) marca(sec, 'preguntas');
    var a = t.closest('a,button'); if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/wa\.me|whatsapp/i.test(href)) marca(bot, 'whatsapp');
    else if (/^tel:/i.test(href)) marca(bot, 'llamar');
    else if (/^mailto:/i.test(href)) marca(bot, 'correo');
    else if (/lyricist\.es/i.test(href)) marca(bot, 'lyricist');
    else if (/maps\.app\.goo\.gl|google\.[a-z.]+\/maps|maps\.apple/i.test(href)) marca(bot, 'como-llegar');
    else if (a.closest('.idioma')) marca(bot, 'idioma');
    else if (a.classList.contains('tema')) marca(bot, 'tema');
    else if (a.classList.contains('sonido')) marca(bot, 'sonido');
  }, true);
  if ('IntersectionObserver' in window) {
    var vistos = [['t-trabajo', 'como-trabajo'], ['t-sobre', 'sobre-mi'], ['t-faq', 'preguntas']];
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { marca(sec, x.target.getAttribute('data-est')); io.unobserve(x.target); } }); }, { threshold: 0.4 });
    vistos.forEach(function (v) { var t = document.getElementById(v[0]); var s = t && (t.closest('section') || t); if (s) { s.setAttribute('data-est', v[1]); io.observe(s); } });
  }
  /* Solicitud: el formulario se oculta cuando se ha enviado bien */
  var f = document.getElementById('lead');
  if (f && 'MutationObserver' in window) new MutationObserver(function () { if (f.hidden) { sol = true; marca(bot, 'formulario'); } }).observe(f, { attributes: true, attributeFilter: ['hidden'] });

  function enviar() {
    if (enviado) return; enviado = true;
    if (desde) { visible += Date.now() - desde; desde = 0; }
    var lang = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
    var p = { segundos: Math.round(visible / 1000), movil: matchMedia('(pointer: coarse)').matches, idioma: lang, origen: origen, secciones: Object.keys(sec), botones: Object.keys(bot), solicitud: sol };
    try {
      fetch(SB_URL + '/rest/v1/rpc/registrar_visita', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }, body: JSON.stringify({ p: p }) }).catch(function () {});
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (desde) { visible += Date.now() - desde; desde = 0; } if (visible > 1500) enviar(); }
    else if (!enviado) desde = Date.now();
  });
  addEventListener('pagehide', function () { if (visible + (desde ? Date.now() - desde : 0) > 1500) enviar(); });
})();
