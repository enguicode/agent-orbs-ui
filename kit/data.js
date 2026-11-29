// Invented demo data for designs 31-40. Nothing here comes from real sessions.
// Each conversation is a compact script, one message per entry:
//   '> text'  from the user        '< text'  from the agent
//   '<? text' agent question       '+…'      adds a block to the previous message:
//   '+steps a|b'  '+list a|b'  '+code lang⏎…'  '+photo kind caption'  '+album kind,kind,kind,kind'  '+file name size'
//   '= 14'    the next messages happened that many hours before the last one

const SCRIPTS = [
  {
    id: 'f1a70c31', name: 'Mapa de rutas', project: 'Senderos', phase: 'wait', pinned: true, unread: 2, ago: 4,
    model: 'Opus', effort: 'alto', mem: 71,
    script: [
      '= 27', '> Quiero que el mapa de rutas cargue rápido también con poca cobertura.',
      '< Empiezo midiendo cuánto tarda cada capa con una conexión lenta.',
      '+steps Abrió el mapa con una conexión lenta|Midió las 6 capas|Guardó los tiempos',
      '< La capa de relieve tarda 8,4 segundos. Las otras cinco suman 2,1.', '+photo chart Tiempo de carga por capa',
      '> ¿Y si cargamos el relieve al final?',
      '< Sí. Primero salen los caminos, que es lo que se busca, y el relieve llega después sin bloquear nada.',
      '> Perfecto, hazlo.',
      '< Hecho. Los caminos salen ahora en 1,3 segundos.', '+steps Cambió el orden de las capas|Probó 12 rutas|Comparó las capturas',
      '> ¿Se ve raro mientras falta el relieve?',
      '< Un poco vacío. Estas son las cuatro opciones que he probado para ese momento:', '+album land,plan,land,screen',
      '> La segunda.',
      '< Queda la segunda: un fondo liso con las curvas de nivel.',
      '= 20', '> Otra cosa: ¿se pueden guardar rutas para verlas sin conexión?',
      '< Se puede. Cada ruta ocuparía entre 2 y 9 MB, según lo larga que sea.',
      '+list Ruta corta: 2 MB|Ruta de un día: 5 MB|Travesía de varios días: 9 MB',
      '> Pon un límite para no llenar el móvil.',
      '< Propongo 200 MB. Al llegar, se avisa y se puede elegir qué borrar.',
      '> Vale, pero que nunca borre nada sin preguntar.',
      '< Apuntado: nunca se borra una ruta sin confirmación.',
      '+code js\nconst LIMIT_MB = 200;\n\nexport function canSave(route, saved) {\n  const used = saved.reduce((sum, r) => sum + r.sizeMb, 0);\n  return used + route.sizeMb <= LIMIT_MB;\n}',
      '> ¿Has probado qué pasa si se corta la descarga a medias?',
      '< Todavía no. Lo pruebo ahora con cortes al 10, al 50 y al 95 %.',
      '< En los tres casos continúa desde donde se quedó.', '+steps Cortó la conexión tres veces|Reanudó cada descarga|Comprobó los ficheros',
      '> ¿Y si se apaga el móvil?', '< También continúa: guardo el avance cada medio segundo.',
      '> Genial. ¿Qué falta?',
      '< Faltan dos cosas: el aviso de espacio y los textos en inglés.',
      '= 3', '> Haz primero el aviso.',
      '< El aviso ya está. Sale al llegar al 90 % del límite.', '+photo screen Aviso de espacio casi lleno',
      '> Me gusta. Acorta un poco el texto.',
      '< Ahora dice: «Te queda poco espacio para rutas». Cabe en una línea en pantallas de 360 píxeles.',
      '> Bien. Sigue con los textos en inglés.',
      '< Textos traducidos. Son 38 frases y las he probado todas en el móvil.', '+file rutas-textos-en.json 12 KB',
      '<? ¿Activo ya las rutas sin conexión para todos o empiezo por un grupo pequeño?',
    ],
    replies: ['De acuerdo. Lo activo con ese criterio y reviso las descargas fallidas cada hora.',
      'Hecho. Las primeras 40 rutas se han guardado sin fallos; la más pesada ocupa 7 MB.',
      'Lo he comprobado en el mapa: los caminos siguen saliendo en 1,3 segundos.'],
  },
  {
    id: 'b82e5d40', name: 'Firma de los paquetes', project: 'Faro', phase: 'block', unread: 1, ago: 11,
    model: 'Sonnet', effort: 'medio', mem: 38,
    script: [
      '= 5', '> Firma los paquetes de la versión 3.1 antes de publicarlos.',
      '< Preparo los nueve paquetes y compruebo que no haya cambios sin guardar.', '+steps Compiló 9 paquetes|Pasó 214 pruebas',
      '> ¿Todo bien?', '< Sí: las 214 pruebas pasan. Ahora empiezo con las firmas.',
      '< Ocho de los nueve paquetes están firmados.', '+list Núcleo ✓|Panel ✓|Avisos ✓|Informes: pendiente',
      '> ¿Qué le pasa a Informes?', '< Su certificado caducó ayer. Necesito que lo renueves o me dejes usar el común.',
      '<? No puedo seguir sin un certificado válido. ¿Uso el certificado común para Informes?',
    ],
    replies: ['Gracias. He firmado Informes y los nueve paquetes ya tienen una firma válida.',
      'He comprobado las firmas en un equipo limpio: las nueve son correctas.',
      'También he apuntado cuándo caduca cada certificado, para avisar 15 días antes.'],
  },
  {
    id: 'c3d914e7', name: 'Comparar las tres propuestas de portada y elegir la más útil', project: 'Atlas', phase: 'wait', ago: 26,
    model: 'Fable', effort: 'alto', mem: 54,
    script: [
      '= 30', '> Compara las tres propuestas de portada y dime cuál se entiende mejor.',
      '< Las comparo en móvil y en PC, con los mismos textos y fotos.', '+album screen,screen,plan,chart',
      '> ¿En qué te vas a fijar?',
      '< En cuatro cosas:', '+list Qué se lee primero|Cuánto tarda en aparecer la foto|Si el botón queda a mano|Cómo se ve con textos largos',
      '> Añade también el contraste.', '< Añadido. Ya son cinco criterios.',
      '< La A es la más rápida: la foto aparece en 0,9 segundos.', '+photo screen Propuesta A en el móvil',
      '> ¿Y la B?', '< La B tarda 1,6 segundos, pero el título se lee antes que en la A.',
      '> ¿Por qué?', '< En la A, el título va encima de la foto y pierde contraste. En la B tiene su propio espacio.',
      '> ¿Se puede arreglar en la A?', '< Sí, oscureciendo la parte baja de la foto. El contraste sube de 3,1 a 6,8.',
      '+code css\n.cover::after {\n  background: linear-gradient(transparent, rgb(0 0 0 / 70%));\n}',
      '= 22', '> Vale. Vamos con la C.', '< La C es la más llamativa, pero el botón queda fuera de la primera pantalla.', '+photo plan Dónde cae el botón en la C',
      '> ¿En todos los móviles?', '< En los de menos de 740 píxeles de alto, que son los más comunes.',
      '> Descarta la C.', '< Descartada. Quedan la A corregida y la B.',
      '< He probado las dos con un título de tres líneas. La B aguanta; la A tapa la foto.', '+steps Probó 8 títulos largos|Midió el espacio libre',
      '> ¿Y con títulos cortos?', '< Con títulos cortos, las dos funcionan bien.',
      '= 4', '> Haz un resumen para decidir.',
      '< Este es el resumen:', '+list A: más rápida, pero peor con títulos largos|B: se lee mejor siempre, pero tarda 0,7 s más|C: descartada',
      '> ¿Se puede acelerar la B?', '< Sí. Con fotos más ligeras, baja a 1,1 segundos.', '+file comparativa-portadas.pdf 1,8 MB',
      '> ¿Pierden calidad las fotos?', '< En la pantalla del móvil no se nota. He comparado seis, una al lado de la otra.',
      '> Muy bien.',
      '<? Recomiendo la B con fotos ligeras. ¿La preparo como definitiva?',
    ],
    replies: ['Vale. La preparo como definitiva y repito las cinco mediciones al terminar.',
      'Lista. La B carga en 1,1 segundos y el contraste del título es de 7,2.',
      'He probado los ocho títulos largos otra vez y todos caben sin tapar la foto.'],
  },
  {
    id: 'd4f20b96', name: 'Buscador', project: 'Biblioteca', phase: 'work', pinned: true, ago: 1,
    model: 'Opus', effort: 'medio', mem: 63,
    progress: ['Probando las búsquedas con erratas: 31 de 60', 'Probando las búsquedas con erratas: 44 de 60', 'Revisando las cinco búsquedas más lentas'],
    script: [
      '= 26', '> El buscador no encuentra nada si escribes mal una palabra. Arréglalo.',
      '< Reúno primero búsquedas con erratas para poder medir la mejora.', '+steps Buscó ejemplos|Preparó 60 búsquedas de prueba',
      '< Ahora solo acierta 14 de las 60.', '+photo chart Aciertos antes del cambio',
      '> Vaya. ¿Por qué tan pocas?', '< Porque compara palabras completas. Con una sola letra cambiada, ya no encuentra nada.',
      '> ¿Qué propones?', '< Comparar por grupos de tres letras. Así, «biblotea» se parece mucho a «biblioteca».',
      '+code js\nfunction trigrams(word) {\n  const padded = `  ${word} `;\n  return [...padded.slice(2)].map((_, i) => padded.slice(i, i + 3));\n}',
      '> ¿No irá más lento?', '< Un poco. Lo mido antes de decidir.', '< Pasa de 18 a 41 milisegundos. Sigue sin notarse.',
      '> Adelante entonces.', '< Primera versión lista: acierta 47 de las 60.', '+photo chart Aciertos después del cambio',
      '> ¿Qué fallos quedan?', '< Quedan tres tipos:', '+list Nombres propios poco comunes|Palabras de tres letras|Dos erratas en la misma palabra',
      '= 18', '> Empieza por las palabras cortas.', '< Con ellas comparo letra a letra, porque hay muy pocos grupos.',
      '< Resueltas: ya acierta 52 de las 60.', '+steps Cambió la regla para palabras cortas|Repitió las 60 búsquedas',
      '> ¿Aparecen resultados que no tienen nada que ver?', '< Dos. He subido el mínimo de parecido y ya no salen.',
      '> Bien visto. ¿Y los nombres propios?', '< Los añado a una lista aparte que se actualiza con cada libro nuevo.', '+file nombres-propios.csv 84 KB',
      '> ¿Cuántos son?', '< 3.120 nombres, sin repetidos.',
      '> De acuerdo.', '< Con la lista, sube a 56 de 60.',
      '> ¿Y si se busca sin tildes?', '< También funciona: las quito al comparar, pero el título se muestra con ellas.',
      '= 2', '> Haz una prueba final con todo.', '< Empiezo la prueba final. Repito cada búsqueda cinco veces.',
      '> Avísame si alguna pasa de 100 milisegundos.', '< Vale, te avisaré. De momento, la más lenta tarda 63.',
    ],
    replies: ['Apuntado. Lo incluyo en la prueba final sin repetir lo que ya está hecho.',
      'Prueba final terminada: 57 aciertos de 60, y la búsqueda más lenta tarda 71 milisegundos.',
      'Los tres fallos que quedan tienen dos erratas en la misma palabra. Los he dejado apuntados.'],
  },
  {
    id: 'e50b7a12', name: 'Avisos del tiempo', project: 'Senderos', phase: 'work', ago: 2,
    model: 'Sonnet', effort: 'medio', mem: 47,
    progress: ['Comprobando los avisos de viento: 5 de 9 zonas', 'Comprobando los avisos de viento: 7 de 9 zonas', 'Repasando los textos de los avisos'],
    script: [
      '= 28', '> Quiero que la app avise si va a llover durante una ruta.',
      '< Cruzo la hora de salida con la previsión de cada tramo.', '+steps Leyó las previsiones de ejemplo|Dividió 10 rutas en tramos',
      '> ¿Con cuánta antelación avisa?', '< Dos horas antes de salir y, si cambia la previsión, también durante la ruta.',
      '> No quiero demasiados avisos.', '< Pongo un máximo de dos por ruta, salvo si hay tormenta.',
      '> Perfecto.', '< Así se ve el aviso:', '+photo screen Aviso de lluvia en una ruta',
      '> Pon la hora más grande.', '< Cambiado. La hora es ahora lo primero que se lee.',
      '> ¿Qué reglas has puesto?', '< De momento, estas:', '+list Lluvia: más del 60 % de probabilidad|Tormenta: siempre avisa|Calor: más de 34 grados',
      '> Baja la lluvia al 50 %.', '< Cambiado al 50 %.', '+code json\n{\n  "rain": 50,\n  "storm": 0,\n  "heat": 34\n}',
      '= 21', '> ¿Cuántos avisos habrían salido el mes pasado?', '< 23 avisos en 140 rutas.', '+photo chart Avisos por semana',
      '> ¿Alguno de más?', '< Tres. La previsión cambió justo después de enviarlos.',
      '> ¿Se puede evitar?', '< Sí, esperando a que dos previsiones seguidas digan lo mismo.',
      '> Hazlo.', '< Hecho. Con esa regla, los avisos equivocados bajan de tres a uno.', '+steps Añadió la segunda comprobación|Repitió el mes pasado',
      '> Muy bien. ¿Y el viento?', '< Aún no lo tiene en cuenta. Puedo avisar a partir de 50 km/h.',
      '= 1', '> Sí, añádelo.', '< Empiezo con las nueve zonas de montaña, donde más importa.',
      '> ¿De dónde sale la velocidad del viento?', '< De la misma previsión que la lluvia, tramo a tramo.',
      '> Las cimas primero.', '< Vale: primero las cimas y después los valles.', '< He terminado las cuatro zonas de cimas. Sigo con los valles.',
    ],
    replies: ['Recibido. Lo aplico también a los valles que quedan.',
      'Las nueve zonas ya avisan por viento. El mes pasado habrían salido seis avisos.',
      'He repasado los seis avisos de viento y todos coinciden con rachas reales de los datos de ejemplo.'],
  },
  {
    id: 'a6c81f53', name: 'Traducir la ayuda', project: 'Atlas', phase: 'work', ago: 3,
    model: 'Haiku', effort: 'bajo', mem: 29,
    progress: ['Traduciendo la guía de inicio: 12 de 20 páginas', 'Traduciendo la guía de inicio: 16 de 20 páginas', 'Revisando los enlaces de la guía'],
    script: [
      '= 3', '> Traduce al inglés las 20 páginas de ayuda. Que suene natural, no literal.',
      '< Preparo primero una lista de términos para traducirlos siempre igual.', '+list Encargo: task|Panel: dashboard|Aviso: alert',
      '> Bien. Los nombres de los botones tienen que ser los de la app.', '< Claro. Los he copiado de la propia app: son 46.',
      '< He terminado las ocho primeras páginas.', '+file ayuda-en-1-8.zip 310 KB', '> Se leen muy bien. Sigue así.', '< Sigo con la guía de inicio.',
    ],
    replies: ['Vale, lo tengo en cuenta para las páginas que faltan.', 'Las 20 páginas están traducidas y los 46 botones se llaman igual que en la app.',
      'He abierto los 112 enlaces de la ayuda y todos funcionan.'],
  },
  {
    id: '97e34d08', name: 'Ordenar las fotos', project: 'Museo', phase: 'work', ago: 5,
    model: 'Sonnet', effort: 'bajo', mem: 33,
    progress: ['Comparando fotos parecidas: 640 de 1.200', 'Comparando fotos parecidas: 980 de 1.200', 'Preparando la lista de repetidas'],
    script: [
      '= 6', '> Ordena las fotos de la colección por sala y busca las repetidas. No borres ninguna.',
      '< No borraré nada: solo prepararé una lista para que la revises.', '+steps Contó 1.200 fotos|Leyó la sala de cada una',
      '< Ya están ordenadas por sala. Cuatro ejemplos:', '+album land,plan,land,chart', '> ¿Hay alguna sin sala?', '< 18. Las he puesto en «Por clasificar».',
      '> Bien, luego las miro.', '< Empiezo a buscar repetidas.',
    ],
    replies: ['De acuerdo. Lo aplico a la lista y sigo sin borrar ninguna foto.', 'He encontrado 57 repetidas. Están en una lista, con las dos fotos juntas para compararlas.',
      'He añadido la sala de 11 de las 18 fotos que estaban por clasificar.'],
  },
  {
    id: '1c5fa96e', name: 'Copia semanal', project: 'Faro', phase: 'done', unread: 1, ago: 48,
    model: 'Haiku', effort: 'bajo', mem: 18,
    script: [
      '= 2', '> Haz la copia semanal y comprueba que se puede recuperar.', '< Empiezo la copia.', '+steps Copió 18 carpetas|Comparó las huellas|Recuperó 25 ficheros de prueba',
      '> ¿Cuánto ocupa?', '< 6,4 GB, un poco más que la semana pasada.',
      '< Copia terminada. Los 25 ficheros de prueba se han recuperado bien.', '+file informe-copia.txt 4 KB',
    ],
    replies: ['Vale. Lo añado a la comprobación de la copia.', 'Comprobado: la copia sigue completa y se puede recuperar.', 'He actualizado el informe con ese cambio.'],
  },
  {
    id: '2d60be7f', name: 'Accesibilidad del calendario', project: 'Agenda', phase: 'done', ago: 95,
    model: 'Opus', effort: 'medio', mem: 58,
    script: [
      '= 29', '> Revisa si el calendario se puede usar solo con el teclado.', '< Lo recorro entero sin tocar el ratón.', '+steps Recorrió 3 vistas|Apuntó los fallos',
      '< He encontrado cuatro fallos:', '+list No se ve qué día está elegido|No se puede salir del selector de hora|Escape no cierra la ficha|Dos botones no tienen nombre',
      '> Empieza por el selector de hora.', '< Arreglado: Tab avanza y Escape cierra el selector.', '> ¿Y los días?', '< Ahora te mueves entre días con las flechas.',
      '+code js\nconst STEP = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };\n\ngrid.addEventListener("keydown", (event) => {\n  if (event.key in STEP) focusDay(current + STEP[event.key]);\n});',
      '> ¿Qué pasa al llegar a fin de mes?', '< Pasa al mes siguiente y mantiene el día de la semana.', '> Perfecto.', '< Así se marca ahora el día elegido:', '+photo screen Día elegido con un borde visible',
      '> Haz el borde más grueso.', '< Ahora mide 3 píxeles.', '> Mejor.', '< Los dos botones ya tienen nombre: «Mes anterior» y «Mes siguiente».',
      '= 23', '> ¿Lo has probado con un lector de pantalla?', '< Con uno. Lee la fecha, pero no dice si hay citas.', '> Eso es importante.', '< Sí. Ahora dice, por ejemplo: «martes 4, dos citas».',
      '> ¿Y si no hay ninguna?', '< Entonces dice solo la fecha, para no alargarlo.', '> Bien pensado.', '< Repito las pruebas en las tres vistas.', '+steps Vista de día|Vista de semana|Vista de mes',
      '< Las tres pasan. Queda el contraste de los días pasados.', '> ¿Cuánto tiene?', '< 2,9, y debería llegar a 4,5.', '> Súbelo.', '< Subido a 5,1.', '+photo chart Contraste antes y después',
      '> ¿Algo más?', '< He comprobado que todo se puede leer con el texto al doble de tamaño.',
      '= 2', '> Genial. Déjalo documentado.', '< Terminado: los cuatro fallos y el contraste están corregidos y documentados.', '+file calendario-teclado.md 9 KB',
    ],
    replies: ['Lo reviso con el teclado y con el lector de pantalla antes de darlo por bueno.', 'Comprobado en las tres vistas del calendario: funciona con el teclado.',
      'He añadido esa prueba al documento, para repetirla con cada cambio.'],
  },
  {
    id: '3e71cf80', name: 'Precios de las entradas', project: 'Museo', phase: 'done', ago: 160,
    model: 'Sonnet', effort: 'medio', mem: 41,
    script: [
      '= 32', '> Compara los precios de las entradas con los de otros museos.', '< Uso los doce museos de la tabla de ejemplo.', '+steps Leyó 12 museos|Igualó los tipos de entrada',
      '> ¿Qué tipos hay?', '< Cuatro:', '+list General|Reducida|Grupo|Anual', '> Empieza por la general.', '< La media es de 11,40 euros. La nuestra cuesta 10.', '+photo chart Precio de la entrada general',
      '> ¿Y la reducida?', '< La media es de 6,20 euros, y la nuestra cuesta 7. Está un poco por encima.', '> ¿Quién paga la reducida?', '< Estudiantes y mayores de 65 años.',
      '> ¿En los demás también?', '< Nueve de los doce incluyen además a las familias numerosas.', '> Interesante.', '< Bajar la reducida a 6 euros supondría ingresar un 14 % menos por esas entradas, si viene la misma gente.',
      '> ¿Y si vienen más?', '< Con un 17 % más de visitas reducidas, se compensa.', '+code text\nReducidas al mes:  1.250\nPrecio actual:     7 euros\nPrecio propuesto:  6 euros\nIngresos actuales: 8.750 euros\nPara igualarlos:   1.459 visitas',
      '> Explícame esa última línea.', '< Con 1.459 visitas a 6 euros se ingresan 8.754 euros, lo mismo que ahora.', '> Vale, ya lo entiendo.', '< Miro ahora las entradas de grupo.',
      '= 25', '> ¿Qué has visto en los grupos?', '< Casi todos piden un mínimo de 10 personas. Nosotros pedimos 15.', '> ¿Cuántos grupos se quedan fuera?', '< En los datos de ejemplo, 22 de 90.',
      '> Son muchos.', '< Sí. Con un mínimo de 10 personas, solo se quedan fuera cuatro.', '> Propón ese cambio.', '< Añadido a la propuesta.',
      '> ¿Y la anual?', '< Nuestro precio está en la media. No propongo cambios.', '> De acuerdo.', '< Termino el informe con las dos propuestas.',
      '= 3', '> Que quepa en una página.', '< Informe listo, en una página: bajar la reducida a 6 euros y aceptar grupos de 10.', '+file precios-entradas.pdf 240 KB',
    ],
    replies: ['Rehago las cuentas con ese dato y comparo el resultado.', 'Cuentas actualizadas: las dos propuestas siguen siendo las mejores.', 'El informe nuevo también cabe en una página.'],
  },
  {
    id: '4f82d091', name: 'Errores del registro', project: 'Agenda', phase: 'done', ago: 320,
    model: 'Sonnet', effort: 'alto', mem: 36,
    script: [
      '= 4', '> Hay gente que no puede registrarse. Busca por qué.', '< Repito el registro con 30 correos de ejemplo.', '+steps Probó 30 correos|Encontró 4 fallos',
      '< Fallan los correos con un signo más, como «ana+citas@ejemplo.test».', '+code js\n- /^[\\w.]+@[\\w.]+$/\n+ /^[^\\s@]+@[^\\s@]+$/', '> Arréglalo y prueba los 30 otra vez.',
      '< Arreglado: los 30 correos de ejemplo funcionan.',
    ],
    replies: ['Lo pruebo también con los 30 correos de ejemplo.', 'Probado: los 30 siguen funcionando.', 'He añadido ese caso a las pruebas del registro.'],
  },
  {
    id: '5093e1a2', name: 'Ideas para el boletín', project: 'Biblioteca', phase: 'idle', ago: 1500,
    model: 'Fable', effort: 'medio', mem: 12,
    script: [
      '= 1', '> Dame tres ideas para el boletín de primavera.', '< Estas tres:', '+list Un libro elegido por cada persona del equipo|Paseos por lugares que salen en novelas|Un concurso de marcapáginas',
      '> Me quedo con los paseos.', '< Buena elección. Cuando quieras, preparo los recorridos.',
    ],
    replies: ['Preparo los recorridos con esa idea.', 'He preparado tres paseos, de 40 minutos cada uno.', 'He añadido a cada paseo el libro en el que sale.'],
  },
  {
    id: '60a4f2b3', name: 'Pruebas de sonido', project: 'Museo', phase: 'idle', ago: 2900,
    model: 'Opus', effort: 'bajo', mem: 22,
    script: [
      '= 1', '> Comprueba que las audioguías tienen todas el mismo volumen.', '< Mido las 24 audioguías.', '+photo chart Volumen de las 24 audioguías',
      '< Tres estaban más bajas que las demás. Ya están igualadas.', '> Gracias, por ahora es suficiente.',
      '< De acuerdo, lo dejo aquí.',
    ],
    replies: ['Vuelvo a medir las audioguías con ese cambio.', 'Las 24 audioguías tienen el mismo volumen.', 'He guardado la medición para poder compararla la próxima vez.'],
  },
  {
    id: '71b503c4', name: 'Plan del huerto', project: 'Jardín', phase: 'idle', ago: 8, fresh: true,
    model: 'Opus', effort: 'medio', mem: 1,
    script: ['< Todavía no hay ningún encargo. Cuéntame qué quieres plantar y cuánto espacio tienes.'],
    replies: ['Empiezo por las horas de sol y el espacio de cada planta.', 'El plan está listo: cuatro zonas, con los tomates en la más soleada.', 'He añadido cada cuánto hay que regar cada zona.'],
  },
];

const EXTRA = ['Menú del comedor', 'Colores del mapa', 'Índice de libros', 'Reservas de sala', 'Guía de aves', 'Horarios de verano', 'Encuesta de visitas', 'Etiquetas de plantas',
  'Cartel de la feria', 'Catálogo de semillas', 'Turnos de voluntarios', 'Rutas para bicicletas', 'Avisos de devolución', 'Plano de la exposición', 'Preguntas frecuentes', 'Resumen del trimestre'];
const EXTRA_PHASES = ['work', 'done', 'idle', 'done', 'wait', 'done', 'idle', 'work'];

function extraScripts() {
  return EXTRA.map((name, i) => {
    const phase = EXTRA_PHASES[i % EXTRA_PHASES.length], topic = `«${name}»`;
    const end = { work: '< Sigo con la revisión: voy por la mitad.', done: '< Revisión terminada. No queda nada pendiente.', idle: '< Lo dejo aquí hasta que me digas.', wait: '<? He encontrado dos opciones válidas. ¿Cuál prefieres?' }[phase];
    return { id: `ee${(0x4b10c5 + i * 70123).toString(16)}`, name, project: ['Atlas', 'Museo', 'Biblioteca', 'Jardín'][i % 4], phase, ago: 200 + i * 37, model: 'Sonnet', effort: 'medio', mem: 10 + i,
      script: ['= 1', `> Revisa ${topic} y dime qué mejorarías.`, '< Empiezo por leerlo entero.', '+steps Lo leyó entero|Apuntó las mejoras', end] };
  });
}

/** Parse one script into messages whose last one happened `ago` minutes before `now`. */
function parse(def, now) {
  const last = now - def.ago * 60e3, msgs = [];
  let cursor = last - 3600e3;
  for (const line of def.script) {
    const sp = line.indexOf(' '), body = line.slice(sp + 1);
    if (line[0] === '=') { cursor = last - Number(body) * 3600e3; continue; }
    if (line[0] === '+') {
      const m = msgs[msgs.length - 1], tag = line.slice(1, sp);
      if (tag === 'steps') m.steps = body.split('|');
      if (tag === 'list') m.list = body.split('|');
      if (tag === 'code') { const nl = line.indexOf('\n'); m.code = { lang: line.slice(6, nl), text: line.slice(nl + 1) }; }
      if (tag === 'photo') { const s = body.indexOf(' '); m.photos = [{ art: body.slice(0, s), seed: def.id + msgs.length, alt: body.slice(s + 1) }]; }
      if (tag === 'album') m.photos = body.split(',').map((art, i) => ({ art, seed: def.id + msgs.length + i, alt: `Imagen ${i + 1} de ${body.split(',').length}` }));
      if (tag === 'file') { const [name, ...size] = body.split(' '); m.files = [{ name, size: size.join(' ') }]; }
      continue;
    }
    msgs.push({ id: `${def.id}-${msgs.length}`, from: line[0] === '>' ? 'me' : 'agent', text: body, at: cursor, ...(line[0] === '>' ? { st: 'read' } : {}), ...(line.startsWith('<?') ? { ask: true } : {}) });
    cursor += (2 + (msgs.length * 7) % 5) * 60e3;
  }
  // keep order, and make the last message land exactly on `last`
  for (let i = msgs.length - 1, cap = last; i >= 0; i--) { msgs[i].at = i === msgs.length - 1 ? last : Math.min(msgs[i].at, cap); cap = msgs[i].at - 45e3; }
  return msgs;
}

/** Scripted replies and progress lines (not stored in the state). */
export const scriptOf = id => SCRIPTS.find(s => s.id === id);

export function seed(count, now = Date.now()) {
  const defs = [...SCRIPTS, ...extraScripts()].slice(0, count);
  return {
    v: 1, seq: 1, bornAt: now,
    usage: { five: 38, fiveReset: now + 134 * 60e3, week: 61, weekReset: now + 62 * 3600e3 },
    agents: defs.map(d => {
      const msgs = parse(d, now);
      return { id: d.id, name: d.name, project: d.project, phase: d.phase, pinned: !!d.pinned, unread: d.unread || 0,
        model: d.model, effort: d.effort, mem: d.mem, say: d.progress?.[0] || msgs.at(-1).text, at: msgs.at(-1).at,
        draft: '', replyN: 0, prog: 0, turn: d.phase === 'work' ? { end: 0 } : null, queue: [], msgs };
    }),
  };
}

/** Sample pictures drawn as SVG, so there are no image licences to track. */
export function art(kind, seedText) {
  let h = 7; for (const ch of seedText) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296), hue = Math.floor(rnd() * 360);
  const c = (l, s = 45, d = 0) => `hsl(${(hue + d) % 360} ${s}% ${l}%)`;
  let g = '';
  if (kind === 'land') {
    g = `<rect width="400" height="300" fill="${c(62, 55, 20)}"/><circle cx="${80 + rnd() * 240}" cy="80" r="26" fill="${c(90, 80, 40)}"/>`;
    for (let k = 0; k < 4; k++) { let p = 'M0 300'; for (let x = 0; x <= 400; x += 50) p += ` L${x} ${110 + k * 42 + rnd() * 50}`; g += `<path d="${p} L400 300Z" fill="${c(46 - k * 10, 34, k * 12)}"/>`; }
  } else if (kind === 'chart') {
    g = `<rect width="400" height="300" fill="${c(11, 22)}"/>`;
    for (let y = 60; y < 260; y += 48) g += `<path d="M30 ${y}H370" stroke="${c(26, 18)}"/>`;
    for (let k = 0; k < 7; k++) { const v = 40 + rnd() * 150; g += `<rect x="${40 + k * 47}" y="${252 - v}" width="30" height="${v}" rx="5" fill="${c(k === 4 ? 72 : 48, 60, k === 4 ? 50 : 0)}"/>`; }
  } else if (kind === 'plan') {
    g = `<rect width="400" height="300" fill="${c(90, 22)}"/><g fill="none" stroke="${c(32, 40)}" stroke-width="4"><rect x="40" y="34" width="320" height="232"/>`;
    const a = 130 + rnd() * 110, b = 110 + rnd() * 70;
    g += `<path d="M${a} 34V${b}M40 ${b}H${a + 60}M${a + 100} ${b}H360M${a + 60} ${b + 40}V266"/></g><circle cx="${a + 110}" cy="${b + 60}" r="18" fill="${c(55, 70, 160)}"/>`;
  } else {
    g = `<rect width="400" height="300" fill="${c(22, 30)}"/><rect x="125" y="18" width="150" height="264" rx="18" fill="${c(96, 20)}"/><rect x="138" y="36" width="124" height="${70 + rnd() * 30}" rx="8" fill="${c(60, 55, 30)}"/>`;
    for (let k = 0; k < 4; k++) g += `<rect x="138" y="${152 + k * 18}" width="${60 + rnd() * 62}" height="8" rx="4" fill="${c(76, 14)}"/>`;
    g += `<rect x="138" y="238" width="124" height="30" rx="15" fill="${c(40, 60, 180)}"/>`;
  }
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">${g}</svg>`)}`;
}
