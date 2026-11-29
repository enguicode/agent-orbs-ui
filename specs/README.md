# Specs — agent-orbs-ui

## Catálogo (`index.html`)

Galería pública de 40 propuestas futuristas de agent-orbs (01–30, maquetas copiadas de `agent-orbs/design/orb-future`; 31–40, apps de demostración hechas aquí), con caras de [poly-orb](https://enguicode.github.io/poly-orb/).

- [x] Las maquetas se adaptan al alto de la pantalla (`base.css` sin alto fijo de 915 px).
- [x] 40 diseños en 8 tandas de 5: 30 maquetas (01–30) y 10 apps de demostración (31–40).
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

## Diseños 31–40: prototipos completos (`31-*.html` … `40-*.html` + `kit/`)

Diez apps de demostración (tandas 7 y 8) para elegir la interfaz definitiva. No usan `flow.js` ni `base.css`, y no cambian los diseños 01–30.

### Conceptos

| N.º | Idea | Recorrer 14 agentes | Gesto propio | Abrir y cerrar el chat | Encargo nuevo |
| --- | --- | --- | --- | --- | --- |
| 31 Péndulos | Cada agente cuelga de un hilo; quien te necesita cuelga más bajo, cerca del pulgar | Desliza de lado (los hilos se balancean) o toca un estado | Tirar del hilo hacia abajo | Al estirar el hilo baja el chat, con la figura colgada; tirar de la cabecera lo cierra | Figura en un hilo nuevo |
| 32 Lente | Un grupo visto a tres distancias: caras, fichas y un agente | Scroll vertical en cualquier distancia | Pellizcar para acercar o alejar (también − y +) | Acercar una vez más entra en el chat; alejar sale | Figura dentro de una lente |
| 33 Prisma | Un prisma con una cara por estado | Girar el prisma y bajar por cada cara | Girar de lado; en el chat, girar al agente siguiente | El chat entra volcando el prisma | Cara nueva en blanco |
| 34 Muelle | Una flota y un muelle fijo con el agente acoplado | Scroll vertical de la flota | Mantener una figura y arrastrarla a Chat, Anclar, Nombre o Parar | La figura se acopla sobre el cuadro de escribir | Hueco vacío del muelle |
| 35 Onda | Todos los agentes en una línea que se levanta bajo el pulgar | Recorrer la línea de un trazo, o ‹ › | Deslizar y, sin soltar, subir para abrir | La línea sigue en la cabecera del chat y cambia de agente | Cresta nueva en la onda |
| 36 Partitura | Agentes por filas y las últimas 24 h de lado | Scroll vertical | Arrastrar el tiempo: cada figura vuelve al estado que tenía | El chat lleva su propia partitura para recorrerlo | Compás nuevo, en «ahora» |
| 37 Grada | Un anfiteatro: delante, quien te necesita | Adelantar filas | Arrastrar hacia abajo acerca la fila siguiente | La figura baja al estrado y su fila queda detrás | Asiento en el estrado |
| 38 Relato | El estado del grupo escrito como un texto, con las figuras como capitulares | Leer hacia abajo | Tirar de un párrafo de lado para abrirlo | El chat se lee como un diálogo, sin globos | Primera línea de un párrafo |
| 39 Espiral | Todos en una espiral que crece hacia el pulgar | Enrollar y desenrollar, o ‹ › | Girar con el dedo | Una espiral alrededor de la figura mide la memoria del chat | Extremo nuevo de la espiral |
| 40 Dúo | Equipo arriba y chat abajo, a la vez | Scroll del equipo, incluso con el chat abierto | Mover la división entre los dos | Subir la división abre el chat; tocar otra figura cambia de agente | Hueco nuevo en el equipo |

### Datos y estado

- [x] Todo es inventado. Hay 14 agentes: 2 esperan, 1 está bloqueado, 4 trabajan, 4 han terminado y 3 están inactivos; 2 están anclados y 3 tienen mensajes sin leer. Uno tiene un nombre de 60 caracteres y otro, de una palabra. Cada uno tiene su conversación: 6 con 30 mensajes o más y una recién creada. `?agents=0|1|30` cambia la cantidad.
- [x] La portada ordena anclados, esperan o bloqueados, trabajando, terminados e inactivos, y muestra el uso de 5 horas y semanal con su reinicio. El estado lleva siempre un símbolo, además del color.
- [x] Cada diseño guarda sus cambios en `localStorage` y tiene «Restablecer demo». Con datos dañados o sin almacenamiento, arranca igual. Si un diseño está abierto en dos marcos, solo uno mueve la simulación y los dos muestran lo mismo.

### Chat y encargos

- [x] El chat tiene scroll propio: se abre en lo primero sin leer o al final y no mueve a quien lee arriba (botón para bajar).
- [x] Enviar pasa por enviando, enviado, entregado y leído, y después contesta el agente. También hay cola con «Enviar ya», parar con dos toques, fallo de envío con «Reintentar» y un borrador por agente. No se pierde ni se duplica ningún mensaje.
- [x] Copiar código y texto, citar, fotos a pantalla completa, adjuntos locales con progreso, modelo, esfuerzo, memoria y «Compactar ahora».
- [x] Anclar, renombrar y parar (con confirmación) desde cualquier figura (mantener pulsado o ⋯).
- [x] Un encargo nuevo no se envía vacío. Al empezar, nace la figura, se abre su chat y aparece en la portada trabajando.

### Gestos, móvil y catálogo

- [x] De 360×640 a 430×932 y en PC, sin lienzo fijo; textos de 14 px o más, 16 px en los campos y toques de 44 px. Respeta las zonas seguras y el movimiento reducido. Excepción: en las líneas y espirales de muchas figuras, las pequeñas se recorren con el gesto y con ‹ ›.
- [x] La figura va de la portada al chat y vuelve. Solo se animan las figuras visibles, y ninguna con la pestaña oculta.
- [x] Deslizar hacia abajo desplaza los mensajes; solo cierra el chat si el gesto empieza arriba del todo o en la cabecera. Si se suelta pronto, vuelve.
- [x] «Atrás» cierra lo último abierto (foto, hoja, chat) y después sale. Funciona igual dentro del visor, también tras pasar de diseño con ‹ ›.
- [x] En el visor, 31–40 van a tamaño real, sin escalar. Enlaces: `#home`, `#chat` (el primero que te necesita) y `#chat/<id>`.
- [x] Los mensajes se pintan siempre como texto. Sin dependencias ni compilación. Fuentes de Google Fonts con licencia OFL (carpeta `ofl/` de google/fonts, comprobado el 28-nov-2026), con fuente del sistema de reserva. Las fotos de ejemplo se dibujan por código.
- [x] `tests/kit.py` prueba los diez con toques simulados.
