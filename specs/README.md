# Specs — agent-orbs-ui

## Catálogo (`index.html`)

Galería pública de las 30 maquetas futuristas de agent-orbs (copiadas de `agent-orbs/design/orb-future`), con caras de [poly-orb](https://enguicode.github.io/poly-orb/).

- [x] Las maquetas se adaptan al alto de la pantalla (`base.css` sin alto fijo de 915 px).
- [x] 30 maquetas en 6 tandas de 5 (01–05 estructuras distintas … 26–30).
- [x] En escritorio, cada maqueta se ve con dos pantallas: portada (`#home`) y chat (`#chat`).
- [x] En el móvil, al tocar una se abre un visor que ocupa toda la pantalla (la maqueta toma el alto del móvil, mínimo 780 px de diseño), sin barra: solo una pestaña en el borde derecho, abajo a mano del pulgar, con ‹ (anterior), el número y › (siguiente); se arrastra arriba o abajo y recuerda dónde la dejaste (dentro del filtro de tanda).
- [x] Deslizar hacia abajo no recarga la página, ni en la lista (que sigue con su scroll) ni en los diseños.
- [x] El visor guarda el diseño en el enlace (`#05-mission.html:home`): el botón «atrás» del móvil vuelve a la lista y el enlace se puede compartir.
- [x] Datos de ejemplo anónimos, como en agent-hub-ui: proyectos inventados, sin nombres, sesiones ni rutas reales de casa.
- [x] Sin build ni dependencias; se publica con GitHub Pages desde `main`.

## Maquetas funcionales (`flow.js` + `shared.js`)

- [x] Tocar un orbe (o su tarjeta) en la portada abre el chat de ese agente; los botones Contestar/Abrir/Chat abren el del agente destacado.
- [x] Cada agente tiene su propio chat (encargo, pasos, hallazgo y pregunta o estado), con su figura y sus respuestas rápidas.
- [x] En el chat, «‹» (arriba a la derecha) vuelve a la portada; tocar otro orbe del chat cambia a ese agente.
- [x] Deslizar el chat hacia abajo lo cierra: sigue al dedo y, si se suelta pronto, vuelve a su sitio.
- [x] Portadas de un solo agente (08 Baraja, 21 Pantalla completa): deslizar de lado, ✕ o los puntos pasan al siguiente agente.
- [x] La navegación interna no entra en el historial del navegador, para que «atrás» del catálogo siga saliendo del visor.
