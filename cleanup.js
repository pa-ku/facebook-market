(() => {
  'use strict';

  // Este script se inyecta en la página de Facebook Marketplace.
  // - Quita por completo el header y sube el aside/contenido al top.
  // - Deja el botón de Messenger flotando en la esquina inferior derecha,
  //   en la posición que ocupaba el botón "Nuevo mensaje" (que se oculta).
  // - Oculta todas las categorías de Marketplace.
  // Conserva el buscador de Marketplace, los filtros y las publicaciones.

  function init() {
    if (!document.documentElement) return false;

    if (window.__fmCleanup && window.__fmCleanup.doc === document) {
      try {
        window.__fmCleanup.apply();
      } catch {}
      return true;
    }

    const STYLE_ID = 'fm-clean-style';
    const HIDDEN_ATTR = 'data-fm-clean-hidden';
    const HEADING_RE = /^(categor[ií]as|categories)$/i;

    const CSS = `
      /* Header: ocultar todo salvo el botón de Messenger */
      [role="banner"] [role="navigation"][aria-label="Facebook"],
      [role="banner"] a[aria-label="Facebook"],
      [role="banner"] [aria-label="Volver a la página anterior"],
      [role="banner"] input[aria-label="Buscar en Facebook"],
      [role="banner"] [aria-label="Menú de Facebook"],
      [role="banner"] [aria-label="Notificaciones"],
      [role="banner"] [aria-label="Cuenta, tu perfil"],
      [role="banner"] [aria-label="Tu perfil"],
      /* Categorías de Marketplace */
      ul[aria-label="categorías" i],
      ul[aria-label="categories" i],
      a[href*="/marketplace/category/"],
      a[href="/marketplace/groups/"],
      a[href*="/search/?"][href*="category_id="],
      [role="link"][href*="/marketplace/category/"],
      [role="link"][href*="/search/?"][href*="category_id="],
      /* Botón de Notificaciones del aside de Marketplace */
      a[href="/marketplace/notifications/"],
      [role="link"][href="/marketplace/notifications/"],
      /* Elementos marcados por el script */
      [${HIDDEN_ATTR}="1"]
      { display: none !important; }

      /* Messenger flotante en la esquina inferior derecha,
         en el lugar del antiguo botón "Nuevo mensaje" */
      [data-fm-messenger-dock="1"] {
        top: auto !important;
        right: -4px !important;
        bottom: 12px !important;
        z-index: 50 !important;
      }
      [data-fm-messenger-dock="1"] [role="button"][aria-label="Messenger"] {
        transform: scale(1.2) !important;
      }

      /* Anulamos el ancestro con transform que usa Facebook para colocar el
         panel, para que nuestra posición fija se mida contra la ventana. */
      [data-fm-dialog-anchor="1"] {
        transform: none !important;
        filter: none !important;
        perspective: none !important;
        contain: none !important;
        will-change: auto !important;
      }

      /* Panel de chats de Messenger: anclado arriba del botón flotante */
      [role="dialog"][aria-label="Messenger"] {
        position: fixed !important;
        top: auto !important;
        left: auto !important;
        right: 16px !important;
        bottom: 74px !important;
        width: 360px !important;
        height: auto !important;
        max-height: calc(100vh - 92px) !important;
        z-index: 60 !important;
        transform: none !important;
        margin: 0 !important;
      }

      /* Quitar el hueco de 56px que dejaba el header arriba */
      [data-fm-no-offset="1"] { top: 0 !important; }
      [data-fm-fill-height="1"] {
        top: 0 !important;
        height: 100vh !important;
        max-height: 100vh !important;
      }
    `;

    function ensureStyle() {
      let st = document.getElementById(STYLE_ID);
      if (!st) {
        st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
      }
    }

    function markHidden(el) {
      if (el && el.getAttribute(HIDDEN_ATTR) !== '1') {
        el.setAttribute(HIDDEN_ATTR, '1');
      }
    }

    // En el header deja solo el bloque fijo que contiene el botón de
    // Messenger. No toca otros hijos del bloque (ahí vive el panel de chats).
    function keepOnlyMessengerInHeader() {
      const banners = document.querySelectorAll('[role="banner"]');
      for (const banner of banners) {
        const candidates = [...banner.querySelectorAll('[role="button"][aria-label="Messenger"]')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        const messenger = candidates[0];
        if (!messenger) continue;

        // Bloque fijo (dock) que contiene al botón de Messenger.
        let dock = messenger;
        while (dock && dock !== document.body && getComputedStyle(dock).position !== 'fixed') {
          dock = dock.parentElement;
        }
        if (!dock || dock === document.body) continue;
        if (dock.getAttribute('data-fm-messenger-dock') !== '1') {
          dock.setAttribute('data-fm-messenger-dock', '1');
        }

        // Ocultar los demás bloques del header (logo, búsqueda, pestañas...).
        for (const child of banner.children) {
          if (!child.contains(messenger) && !child.contains(dock)) {
            markHidden(child);
          }
        }

        // Dentro de la barra de controles, ocultar los botones que no sean
        // Messenger (Menú, Notificaciones, Perfil).
        const nav = messenger.closest('[role="navigation"]');
        if (nav) {
          for (const child of nav.children) {
            if (!child.contains(messenger)) markHidden(child);
          }
        }
      }
    }

    // El panel de Messenger se renderiza dentro de un wrapper con transform
    // (cerca del dock). Ese transform lo convierte en el bloque contenedor de
    // los elementos position:fixed; lo anulamos para que el panel se coloque
    // respecto a la ventana.
    function fixMessengerDialogAnchor() {
      const dialogs = document.querySelectorAll('[role="dialog"][aria-label="Messenger"]');
      for (const d of dialogs) {
        for (let p = d.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const cs = getComputedStyle(p);
          const createsBlock =
            cs.transform !== 'none' ||
            cs.filter !== 'none' ||
            cs.perspective !== 'none' ||
            (cs.contain && cs.contain !== 'none') ||
            (cs.backdropFilter && cs.backdropFilter !== 'none');
          if (createsBlock && p.getAttribute('data-fm-dialog-anchor') !== '1') {
            p.setAttribute('data-fm-dialog-anchor', '1');
          }
        }
      }
    }

    // El panel interior del aside de Marketplace es position: fixed con
    // top: 56px (el alto del antiguo header). Lo subimos a top: 0 y le
    // damos el alto completo de la ventana.
    function fixSidebarOffset() {
      const aside = document.querySelector('a[href="/marketplace/"]')?.closest('[role="navigation"]');
      if (!aside) return;
      const els = [aside, ...aside.querySelectorAll('div')];
      for (const el of els) {
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
        const top = parseFloat(cs.top);
        if (!Number.isNaN(top) && top > 0) {
          if (el.getAttribute('data-fm-no-offset') !== '1') {
            el.setAttribute('data-fm-no-offset', '1');
          }
          if (el.getAttribute('data-fm-fill-height') !== '1') {
            el.setAttribute('data-fm-fill-height', '1');
          }
        }
      }
    }

    // Oculta las tarjetas de publicaciones que llevan el rótulo "Publicidad".
    // El texto real puede traer caracteres invisibles (p. ej. \u200b).
    function hideAds() {
      const clean = (s) => (s || '').replace(/[\u200b-\u200f\ufeff]/g, '').trim();
      const nodes = document.querySelectorAll('div, span');
      for (const el of nodes) {
        if (el.children.length !== 0) continue;
        // Si ya está dentro de algo oculto, no volver a procesarlo.
        if (el.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
        if (!/^publicidad$/i.test(clean(el.textContent))) continue;
        const lr = el.getBoundingClientRect();
        if (lr.width === 0 || lr.height === 0) continue;

        // Subir desde el rótulo hasta la tarjeta completa (el hijo de la
        // fila/grilla, cuyo padre es mucho más ancho y tiene varias tarjetas).
        let card = el;
        let found = false;
        for (let i = 0; i < 12 && card.parentElement && card.parentElement !== document.body; i++) {
          const parent = card.parentElement;
          if (parent.getAttribute('role') === 'main' || parent.getAttribute('role') === 'feed') break;
          const cr = card.getBoundingClientRect();
          const pr = parent.getBoundingClientRect();
          if (pr.width > 420 && pr.width > cr.width * 1.5 && parent.children.length > 1) {
            found = true;
            break;
          }
          card = parent;
        }
        if (!found) continue;

        // Seguridad: la tarjeta debe tener un tamaño de tarjeta, no de fila.
        const cr = card.getBoundingClientRect();
        if (cr.width < 120 || cr.width > 400 || cr.height < 120 || cr.height > 500) continue;
        markHidden(card);
      }
    }

    // Oculta solo el botón flotante "Nuevo mensaje" de la página, no el que
    // está dentro del panel de chats de Messenger.
    function hideFloatingComposeButton() {
      const btns = document.querySelectorAll('[aria-label="Nuevo mensaje"]');
      for (const btn of btns) {
        if (btn.closest('[role="dialog"]')) continue;
        markHidden(btn);
      }
    }

    // El contenido de Facebook va desplazado 56px hacia abajo por el header.
    // Marcamos esos ancestros para subirlos al top.
    function removeHeaderOffset() {
      const main = document.querySelector('[role="main"]');
      if (!main) return;
      for (let p = main; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.position === 'fixed' || cs.position === 'sticky' || cs.position === 'absolute') continue;
        const top = parseFloat(cs.top);
        if (!Number.isNaN(top) && top > 0) {
          if (p.getAttribute('data-fm-no-offset') !== '1') {
            p.setAttribute('data-fm-no-offset', '1');
          }
        }
      }
    }

    function hideCategoryHeadings() {
      const nodes = document.querySelectorAll('span, div, h1, h2, h3, h4, h5, h6');
      for (const el of nodes) {
        if (el.children.length > 0) continue;
        const txt = (el.textContent || '').trim();
        if (!HEADING_RE.test(txt)) continue;

        // Sube por los ancestros que solo contienen ese texto (sin enlaces,
        // listas ni controles) para ocultar también su caja y padding.
        let target = el;
        let p = el.parentElement;
        for (let i = 0; i < 8 && p && p !== document.body; i++) {
          if (p.querySelector('a, ul, li, input, [role="link"], [role="button"]')) break;
          if ((p.textContent || '').trim() !== txt) break;
          const r = p.getBoundingClientRect();
          if (r.height > 90) break;
          target = p;
          p = p.parentElement;
        }
        markHidden(target);
      }
    }

    function apply() {
      ensureStyle();
      keepOnlyMessengerInHeader();
      fixMessengerDialogAnchor();
      hideFloatingComposeButton();
      removeHeaderOffset();
      fixSidebarOffset();
      hideCategoryHeadings();
      hideAds();
    }

    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        try {
          apply();
        } catch {}
      });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    window.__fmCleanup = { doc: document, apply };
    apply();

    // Refuerzo periódico por si Facebook reconstruye el DOM sin avisar.
    setInterval(() => {
      try {
        if (!document.getElementById(STYLE_ID)) apply();
        else {
          keepOnlyMessengerInHeader();
          fixMessengerDialogAnchor();
          hideFloatingComposeButton();
          removeHeaderOffset();
          fixSidebarOffset();
          hideCategoryHeadings();
          hideAds();
        }
      } catch {}
    }, 1500);

    return true;
  }

  // En inyecciones a document-start puede que <html> aún no exista.
  if (!init()) {
    const boot = setInterval(() => {
      try {
        if (init()) clearInterval(boot);
      } catch {}
    }, 10);
    setTimeout(() => clearInterval(boot), 10000);
  }
})();
