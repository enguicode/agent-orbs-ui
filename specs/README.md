# Specs — agent-orbs-ui

## Catálogo (`index.html`)

Galería pública de 60 propuestas futuristas de agent-orbs (01–30, maquetas copiadas de `agent-orbs/design/orb-future`; 31–60, apps de demostración hechas aquí), con caras de [poly-orb](https://enguicode.github.io/poly-orb/).

- [x] Las maquetas se adaptan al alto de la pantalla (`base.css` sin alto fijo de 915 px).
- [x] 60 diseños en 12 tandas de 5: 30 maquetas (01–30) y 30 apps de demostración (31–60).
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
- [x] En el visor, 31–50 van a tamaño real, sin escalar. Enlaces: `#home`, `#chat` (el primero que te necesita) y `#chat/<id>`.
- [x] Los mensajes se pintan siempre como texto. Sin dependencias ni compilación. Fuentes de Google Fonts con licencia OFL (carpeta `ofl/` de google/fonts, comprobado el 28-nov-2026), con fuente del sistema de reserva. Las fotos de ejemplo se dibujan por código.
- [x] `tests/kit.py` prueba los diez con toques simulados.

## Diseños 41–50: diez mundos (`41-*.html` … `50-*.html`)

Tandas 9 y 10. Usan `kit/` como los 31–40, con `next: true` en `start()`; los 31–40 no cambian. Cada uno es un mundo con su material: el uso, el contexto y el selector forman parte de él.

| N.º | Portada | Uso de 5 horas y semanal | Contexto en el chat | Modelo y esfuerzo |
| --- | --- | --- | --- | --- |
| 41 Eclipse | Los orbes siguen el borde de un planeta | La luna tapa el sol; la corona crece | Corona alrededor del orbe | Rayos (modelo) y órbitas (esfuerzo) |
| 42 Abismo | Bajar es sumergirse: de la superficie al fondo | El sol se pone; sube la marea | El agua sube en la cabina | Cuatro haces y tres profundidades |
| 43 Ciudad | Letreros en fachadas bajo la lluvia | Dos torres de 100 ventanas | Ventanas encendidas de la ciudad | Edificios que crecen |
| 44 Lava | Placas de roca sobre lava | Dos grietas al rojo | Borde del cráter | Columnas de basalto |
| 45 Escenario | Cada orbe bajo su foco | Dos vúmetros de aguja | Diez focos que se encienden | Mesa de luces con cuatro regletas |
| 46 Cartas | Colección de cartas holográficas | Dos mazos de diez cartas | Brillo que cubre la carta | Mano de cartas: subir es más esfuerzo |
| 47 Calibre | Tren de engranajes que gira al desplazarse | Dos esferas con agujas | Reserva de marcha | Bisel de doce posiciones |
| 48 Jardín | Flores en una enredadera | Semillas de un diente de león; fase de la luna | Pétalos que se abren | Flor de cuatro pétalos y tres capas |
| 49 Mercurio | Gotas de metal líquido que se unen | Dos tubos de mercurio | Anillo líquido | Gota que se arrastra por doce huecos |
| 50 Papel | Colinas de papel recortado con luz detrás | Sol y luna en su arco | Capas de papel iluminadas | Tres colinas |

- [x] En la portada, cada orbe de la lista lleva escritos su título y la última respuesta del agente (nunca «Escribiendo…» en su lugar), sin tocar ni seleccionar nada. Solo caben de 2 a 4 orbes por pantalla y para los demás hay que bajar: **no cumple** «que en todo momento se vean todos», que es lo que se pidió. Lo retoman los 61–65. «Chat nuevo» va debajo de la lista, sin tapar textos. La estrella marca los anclados.
- [x] No existe «encargo»: todo son chats. «Chat nuevo» abre la misma pantalla, con los mismos controles y opciones (adjuntar, modelo y esfuerzo, proyecto, título, anclar, compactar). Nace al enviar el primer mensaje; el título sale de él si no se ha puesto otro. Salir antes no pierde el borrador ni sus ajustes.
- [x] En el chat, la parte de arriba (entre 1/4 y 1/3 del alto, también con teclado) muestra el orbe en grande y el contexto usado, con dibujo y número.
- [x] El uso de 5 horas y el semanal son un dibujo propio en cada diseño, con el porcentaje y la hora de reinicio en texto.
- [x] Modelo y esfuerzo se eligen juntos, con un gesto: arrastrar el orbe por doce posiciones; cada cambio se guarda al momento. También se puede tocar una posición o usar el teclado.
- [x] Sin «·» ni «•» como separadores. Sin WebGL, queda un fondo liso y todo funciona. Con movimiento reducido, los fondos se paran. Solo se dibuja lo visible y baja la resolución del fondo si el móvil va justo.
- [x] `tests/kit.py` prueba los diez en los tres tamaños de móvil y en PC.

## Diseños 51–60: diez mundos II (`51-*.html` … `60-*.html`)

Tandas 11 y 12. Mismo contrato `next: true` en `kit/` que 41–50, sin tocar los 01–50. Diez mundos nuevos con materiales y atmósferas distintas.

| N.º | Portada | Uso de 5 horas y semanal | Contexto en el chat | Modelo y esfuerzo |
| --- | --- | --- | --- | --- |
| 51 Aurora | Cortinas polares sobre crestas de hielo | Dos bandas de aurora en el cielo | Cortina boreal tras el orbe | Meridianos polares y latitudes |
| 52 Vidriera | Rosetones emplomados retroiluminados | Dos rosetones de vidrio | Rosetón gótico con rayos de sol | Cuatro lancetas apuntadas |
| 53 Vinilo | Discos de vinilo girando en sus fundas | Dos tocadiscos con aguja | Vinilo girando con brazo lector | Cuatro pistas con aguja |
| 54 Kintsugi | Cerámica negra con vetas de oro | Dos cuencos con grietas doradas | Vasija agrietada en oro | Doce fragmentos unidos por oro |
| 55 Plasma | Tarjetas sobre un campo de plasma vivo | Dos bobinas Tesla | Esfera de plasma con rayos | Cuatro electrodos y tres voltajes |
| 56 Dunas | Cuencas de arena bajo el viento | Dos relojes de arena | Dunas y nivel de arena dorada | Cuatro surcos rastrillados |
| 57 Cuarzo | Celdas de geoda facetada | Dos racimos de cristales | Corona de puntas de cuarzo | Red cristalina de doce vértices |
| 58 Placa | Pistas de cobre en circuito impreso | Dos matrices de pines LED | Zócalo con pistas energizadas | Matriz de pines con trazas a 45° |
| 59 Nebulosa | Tarjetas sobre una nebulosa con estrellas | Dos discos de acreción | Disco gravitacional orbitando | Brazos espirales de galaxia |
| 60 Sumi | Pinceladas ensō sobre papel nocturno | Dos círculos ensō con sello rojo | Gran pincelada ensō | Cuatro columnas de caligrafía |

- [x] Los diez cumplen (con el mismo límite: no se ven todos los orbes a la vez) los mismos requisitos funcionales, táctiles, de accesibilidad, sin WebGL y sin «·»/«•» que 41–50.
- [x] Fuentes de Google Fonts con licencia OFL comprobada (carpeta `ofl/` de google/fonts, comprobado el 30-nov-2026).
- [x] `tests/kit.py` pasa los diez en los tres tamaños de móvil y en PC.

## Diseños 61–65: de cero (`61-*.html` … `65-*.html`)

Tanda 13. Los 41–60 no convencieron: se esperaba más sorpresa y que se hiciera lo pedido. Estos cinco parten del encargo, no de la lista común. El encargo, literal:

> Te tienes que currar 10 mas que diga yo WTF pero coño has hecho esto tan requetereguapo???????? Me gustaría que en todo momento se vea. Títulos y respuestas de todos los orbes. Que tanto en nuevo e cargo como en chats tenga las mismas opciones. Creo q mejor convertir encargo en chat. Y además que entre 1/3 o 1/4 del chat arriba se vea el orbe medio en grande con el uso de contexto de chat. Y en la portada hay que cambiar la forma en la q s enseña la ventana de 5 horas y semanal. Tambken cambiar el selector de modelo y de esfuerzo.

La sorpresa está en cómo funciona cada uno, no en el fondo:

| N.º | Portada | Uso de 5 horas y semanal | Orbe y contexto en el chat | Modelo y esfuerzo | De la portada al chat |
| --- | --- | --- | --- | --- | --- |
| 61 Pliegue | Una hoja plegada en acordeón, un pliegue por orbe. Al pasar el dedo, el pliegue se abre debajo | Dos cintas a lo largo de los bordes de la pantalla | El orbe asoma detrás de la hoja; los pliegues gastados son el contexto | Un abanico: la varilla es el modelo; cuánto se abre, el esfuerzo | El pliegue se despliega hasta llenar la pantalla |
| 62 Frase | Un solo texto seguido con los orbes como letras; crece hasta llenar la pantalla justa | La primera frase lo cuenta y se subraya según lo usado | Orbe gigante cortado por el borde; el texto lo rodea y un anillo de letras es el contexto | Una frase con dos palabras que giran | Te metes dentro de la letra |
| 63 Membrana | Células vivas que ocupan toda la pantalla: más grandes las que te esperan | El contorno entero de la pantalla, en dos líneas | El orbe flota en el líquido de su célula, que sube con el contexto | La célula se divide en 1, 2 o 3 (esfuerzo); cuatro núcleos (modelo) | La célula crece y se come la pantalla |
| 64 Estanque | Los textos están bajo el agua: al tocar, las ondas los deforman y los orbes flotan | Dos ondas alrededor del botón «Chat nuevo» | Medio orbe asoma del agua; el nivel es el contexto | Mantener pulsado un modelo: cuanto más, mayor la gota (esfuerzo) | Una onda sale del orbe y descubre el chat |
| 65 Relieve | Textos grabados en piedra que iluminan los propios orbes y el dedo | Una grieta de luz que parte la pantalla por la mitad | El orbe es la lámpara de una hornacina e ilumina los mensajes; su arco es el contexto | Dos anillos de piedra que se giran, como una caja fuerte | La luz del orbe inunda la pantalla |

- [x] Con los 14 chats de ejemplo, la portada enseña a la vez los 14 títulos y las 14 respuestas (la respuesta, recortada si es larga), sin bajar ni tocar, a 360×640, 360×780 y 430×932. Con 30 no caben con letra legible y se baja.
- [x] Dentro del chat, una tira fija bajo el orbe lleva el título y la respuesta de todos los demás; se desliza de lado y al tocar uno se cambia de chat. A la vez caben uno o dos. Con el teclado abierto se esconde.
- [x] Todo son chats: el nuevo y los ya empezados tienen los mismos controles y opciones, como en 41–60.
- [x] El orbe y el contexto (dibujo y número) ocupan entre 1/4 y 1/3 del alto del chat, colocados de forma distinta en cada diseño.
- [x] Uso con porcentaje y hora de reinicio en texto. El selector tiene su propio gesto en cada diseño y también funciona tocando y con el teclado.
- [x] El estado se entiende sin depender del color. Sin WebGL o con movimiento reducido se lee y se usa todo, y la portada sigue enseñando los 14 chats (lo prueba `tests/kit.py`). Sin «·» ni «•».
- [x] Fuentes con licencia OFL comprobada y ningún dato privado.
- [x] `tests/kit.py` prueba los cinco en los tres tamaños de móvil y en PC; los 31–60 siguen pasando.

## Diseños 66–70: evoluciones de Orbes (`66-*.html` … `70-*.html`)

Tanda 14. Encargo, literal: «Puedes hacer 5 versiones que evoluciones desde la versión actual?». Se entiende que «la versión actual» es la app Orbes en uso (Zigzag). Van de la más parecida a la más atrevida. `kit/evolve.css` guarda su aspecto y `kit/evolve.js`, lo que comparten.

**Se conserva:** orbes protagonistas, zigzag, fondo #0E1518, acento #6FD6E8, letra Bricolage Grotesque, esquinas de los globos, colores de estado y la figura que vuela entre la portada y el chat.

**Se arregla:** solo se veían 3 o 4 orbes; en vez de la respuesta podía salir «Pensando…» o «Esperando tu respuesta»; el botón tapaba textos; el nombre se cortaba en el chat y la figura se iba al bajar; uso y contexto eran barras; y el encargo no era un chat.

| N.º | Qué cambia en el zigzag | Uso de 5 horas y semanal | Orbe y contexto en el chat | Modelo y esfuerzo |
| --- | --- | --- | --- | --- |
| 66 Cremallera | Las dos columnas encajan: cada orbe ocupa el alto de dos filas y los textos van en el centro | Dos órbitas con un satélite | Orbe a la izquierda; una órbita se recorre con el contexto | Un orbe por modelo; se tira hacia fuera para añadir anillos de esfuerzo |
| 67 Prioridad | El tamaño depende de cuánto te necesita: grandes, medianos y, los terminados e inactivos, por parejas | Cien chispas por ventana, encendidas según lo usado | Orbe a la derecha rodeado de cien chispas | Abanico en la esquina del pulgar: el ángulo es el modelo; la distancia, el esfuerzo |
| 68 Hélice | El zigzag se enrosca en una doble hélice central, con los textos a los lados | Las dos hebras de la hélice | Orbe en el centro de una hélice tumbada | Una cuenta en cada hebra: modelo y esfuerzo |
| 69 Equipos | El zigzag es de grupos: anclados, te esperan, trabajando, terminados e inactivos, con sus orbes juntos | Un núcleo partido en dos mitades que se llenan | Orbe en el centro, con capas que se encienden | De lado cambia el modelo; arriba y abajo, las capas de esfuerzo |
| 70 Planetas | Orbes enormes cortados por los bordes; se empieza un chat desde una caja de texto en la portada | Dos números grandes que se llenan | Planeta gigante en el borde con su atmósfera | Tirachinas: se apunta al modelo y se tira más para más esfuerzo |

- [x] Cumplen lo mismo que 61–65: 14 títulos y respuestas a la vez sin bajar, tira con los demás chats, todo son chats con las mismas opciones, y orbe y contexto entre 1/4 y 1/3 del alto del chat.
- [x] Se reconoce la app actual: se comparan al lado de una captura suya con chats inventados.
- [x] `tests/kit.py` prueba los cinco y el gesto de cada selector.

## Diseños 71–75: evoluciones del 67 (`71-*.html` … `75-*.html`)

Tanda 15. Encargo, literal: «El 67 me ha gustado. Puedes hacer 5 más desde ese». El 67 no se toca: es la referencia. `kit/priority.js` guarda lo que comparten las cinco.

**Se conserva del 67:** cuanto más te necesita un chat, más grande es su orbe; los que te esperan o están bloqueados iluminan el fondo; los terminados e inactivos ocupan poco; y el uso y el contexto se cuentan con chispas. También el aspecto de Orbes (66–70).

| N.º | Qué lleva más lejos | Uso de 5 horas y semanal | Contexto en el chat | Modelo y esfuerzo |
| --- | --- | --- | --- | --- |
| 71 Protagonista | El chat más urgente ocupa la cabecera, con su pregunta casi entera; los que trabajan también van por parejas | Dos anillos de cien chispas alrededor del protagonista | Corona de cuatro filas de chispas | Abanico abierto de media vuelta |
| 72 Contexto | Cada orbe de la portada lleva alrededor su contexto en chispas | Dos girasoles de cien chispas | Un girasol que crece desde el orbe | Palanca: cada dirección es un modelo; la distancia, el esfuerzo |
| 73 Cúmulo | Todos los orbes juntos a la izquierda, con tamaños muy distintos, y todos los textos alineados a su derecha | Dos cometas | Un cometa alrededor del orbe | Tabla de orbes: cada columna es un modelo; cuanto más grande, más esfuerzo |
| 74 Horizontes | Tres zonas: te necesitan, trabajan y descansan | El límite de 5 horas y el semanal son las líneas que separan las zonas | Un suelo de chispas bajo el orbe | Cuatro columnas de luz que se suben con el dedo |
| 75 A mano | Al revés: lo más urgente, abajo, junto al pulgar | Arcos de 40 chispas (2,5 % cada una) en la esquina, alrededor de «Chat nuevo» | Arcos desde la esquina | El abanico del 67, hecho de chispas |

- [x] Cumplen lo mismo que 61–70: 14 títulos y respuestas a la vez sin bajar (también con movimiento reducido), tira con los demás chats, todo son chats con las mismas opciones, y orbe y contexto entre 1/4 y 1/3 del alto del chat.
- [x] En cada una, los orbes de los chats que te necesitan son más grandes que los demás. Se comparan al lado del 67.
- [x] Revisadas con 0, 1, 6 y 30 chats, con el teclado abierto y en PC. En el 75, con 30 chats, la lista empieza abajo, en lo urgente.
- [x] `tests/kit.py` prueba las cinco, el gesto de cada selector y los tamaños de los orbes.

## Diseño 76: Mezcla (`76-blend.html`)

Tanda 16. Encargo: «72 73 y 67 me gustan» y «Haz el 76», la mezcla propuesta. Es un prototipo: no cambia la app Orbes. Los diseños 67, 72 y 73 se ven y funcionan igual que antes.

| Pieza | De dónde sale |
| --- | --- |
| Tamaño de los orbes, luz de aviso y franja de cien chispas para cada límite (5 horas y semanal) | 67 |
| Zigzag, con el contexto de cada chat en chispas alrededor de su orbe; los orbes sueltos no se encogen respecto al 67 y los anillos van dentro del halo, enteros y sin pisar textos ni uso | 72 |
| Cometa de contexto en el chat y selector con más esfuerzo cuanto más grande es el círculo | 73 |

- [x] Cumple lo mismo que 71–75 (14 chats a la vez, también con movimiento reducido; todo son chats; orbe y contexto entre 1/4 y 1/3; los que te necesitan, más grandes).
- [x] Con los mismos chats y pantalla, los orbes sueltos miden al menos lo mismo que en el 67, y los anillos no se salen por los lados.
- [x] Revisado con 0, 1, 6, 14 y 30 chats, con el teclado abierto y en PC, al lado de 67, 72 y 73.
- [x] `tests/kit.py` lo prueba, y 72 y 73 siguen pasando.

## Diseño 77: Amplio (`77-roomy.html`)

Tanda 17. Encargo: «Haz un 77 haciendo los chats algo más grandes y espaciados», a partir del 76. Se entiende por «chats» los de la portada; dentro del chat, el uso y el selector son los del 76, que no cambia. Es un prototipo: no cambia la app Orbes.

En el 76, 14 chats ya llenan una pantalla de 360×780. Con los chats más grandes **hay que deslizar la portada**: es la única regla de 71–76 que cambia.

- [x] Con 14 y 30 chats, en cualquier pantalla, orbes, títulos y respuestas son mayores que en el 76, y la lista es al menos un 20 % más alta.
- [x] Con 1 y 6 chats todo cabe sin deslizar y los textos también son mayores.
- [x] Al deslizar se llega a todos los títulos y respuestas; nada se pisa, y la luz de los que te necesitan se mantiene sin cortes.
- [x] Revisado con 0, 1, 6, 14 y 30 chats, al principio y al final de la lista, con movimiento reducido y en PC, al lado del 76.
- [x] `tests/kit.py` lo prueba, y el 76 sigue pasando.

## Diseño 78: Limpio (`78-clean.html`)

Tanda 18. Encargo: «Los iconos del título no hacen falta del estado y el círculo del contexto por fuera tampoco» y «Haz la 78», a partir del 77, que no cambia. Los dos cambios son en la portada. Es un prototipo: no cambia la app Orbes.

- [x] La portada no lleva iconos de estado ni anillos de contexto. El estado se ve en el orbe y en su luz, y sigue en la etiqueta para lectores de pantalla.
- [x] Se quedan la estrella y el número de mensajes nuevos. El contexto se ve dentro del chat, con el cometa.
- [x] Tamaños, separación y forma de deslizar: como en el 77.
- [x] Revisado con 0, 1, 6, 14 y 30 chats, con movimiento reducido y en PC, al lado del 77.
- [x] `tests/kit.py` lo prueba, y el 77 sigue pasando.

## Diseño 79: Tarjetas (`79-cards.html`)

Tanda 19. Encargo (2-dic-2026, con una captura de Orbes): «Necesito que se pueda distinguir mejor cada chat, puedes generar otra versión», a partir del 78, que no cambia. En la captura, las luces y los orbes de un chat se juntan con los textos del de al lado y no se sabe qué orbe es de qué texto. Es un prototipo: no cambia la app Orbes.

- [x] Cada chat de la portada es una tarjeta redondeada, con un fondo y un borde del color de su orbe; entre tarjetas hay hueco y ninguna pisa a otra.
- [x] El orbe queda dentro de su tarjeta (no la desborda), y el número de mensajes nuevos de las parejas también.
- [x] El título lleva un toque del color de su orbe; los que te necesitan tienen el borde más vivo, y los inactivos, la tarjeta más apagada.
- [x] Lo demás, como en el 78: sin iconos de estado ni anillos, y se desliza con muchos chats.
- [x] Revisado con 0, 1, 6, 14 y 30 chats, con movimiento reducido y en PC, al lado del 78.
- [x] `tests/kit.py` lo prueba, y el 78 sigue pasando.
