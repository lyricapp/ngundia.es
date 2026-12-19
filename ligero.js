/* Zoom ligero para iPhone.
   Al ampliar con dos dedos, Safari vuelve a dibujar a más resolución todas las capas con efectos
   (fondo con grano, desenfoques, cristales y animaciones). Con zoom rápido se queda sin memoria
   y recarga la página. Mientras hay zoom, se pausan las animaciones y se quitan esos efectos;
   al volver al tamaño normal, todo vuelve como estaba. */
(function () {
  var css = '.rv{will-change:auto}' +
    'html.zoom #fondo,html.zoom .top .amb,html.zoom footer .amb{visibility:hidden}' +
    'html.zoom *,html.zoom *::before,html.zoom *::after{animation-play-state:paused!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;will-change:auto!important}' +
    'html.zoom .rv,html.zoom .amb .lights{filter:none!important}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var h = document.documentElement, vv = window.visualViewport, t = 0;
  function poner(z) { if (z) h.classList.add('zoom'); else h.classList.remove('zoom'); }
  function revisar() { clearTimeout(t); var z = vv && vv.scale > 1.02; if (z) poner(true); else t = setTimeout(function () { poner(vv && vv.scale > 1.02); }, 400); }
  /* En el iPhone se activa al empezar el gesto, antes de que Safari amplíe */
  addEventListener('gesturestart', function () { clearTimeout(t); poner(true); }, { passive: true });
  addEventListener('gestureend', function () { setTimeout(revisar, 300); }, { passive: true });
  addEventListener('touchstart', function (e) { if (e.touches && e.touches.length > 1) { clearTimeout(t); poner(true); } }, { passive: true });
  if (vv) vv.addEventListener('resize', revisar);
})();
