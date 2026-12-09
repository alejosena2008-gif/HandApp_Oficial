/**
 * HandApp — Motor Multi-Formato de Lecciones Interactivas LSC
 * 8 Formatos Interactivos por Lección:
 *   1. flashcards      -> Tarjetas 3D giratorias con síntesis de voz
 *   2. spelling        -> Deletreo dactilológico con fotos reales (/IMG/abecedario/)
 *   3. decoder         -> Decodificador visual de señas a texto
 *   4. matching        -> Emparejamiento interactivo (Conectar Seña ↔ Significado)
 *   5. sequence        -> Constructor paso a paso del movimiento de la seña
 *   6. memory          -> Mini-juego de Memoria Visual 4x2
 *   7. camera_practice -> Práctica guiada con Cámara Web / IA o Simulador en 3 pasos
 *   8. scenario_quiz   -> Reto situacional y conversacional en LSC
 */
(function () {
  'use strict';

  // Mapa de imágenes reales del abecedario LSC
  function getLetterImg(ch) {
    const c = (ch || 'a').toLowerCase().trim();
    const pngLetters = ['x', 'y', 'z'];
    const ext = pngLetters.includes(c) ? 'png' : 'jpg';
    return '/IMG/abecedario/' + c + '.' + ext;
  }

  // Efectos de sonido sintetizados (Web Audio API, sin archivos externos)
  let soundEnabled = true;
  let audioCtx = null;

  function playTone(type) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'good') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (type === 'bad') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(175, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.32);
      } else if (type === 'flip') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.connect(g);
          g.connect(audioCtx.destination);
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, now + i * 0.1);
          g.gain.setValueAtTime(0.12, now + i * 0.1);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);
          o.start(now + i * 0.1);
          o.stop(now + i * 0.1 + 0.36);
        });
      }
    } catch (e) { /* Silenciar si navegador bloquea audio */ }
  }

  function speakText(text) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-CO';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CURRÍCULO MULTI-FORMATO DE LAS 6 LECCIONES OFICIALES DE HANDAPP
  // ══════════════════════════════════════════════════════════════════════════
  const CURRICULUM = {
    'saludos': {
      titulo: 'Lección 1: Saludos y Cortesía en LSC',
      tag: 'Módulo 01 · Saludos',
      stages: [
        {
          type: 'flashcards',
          badge: '🃏 Formato 1 · Tarjetas 3D Interactivas',
          title: 'Explora las señas clave de Saludo y Cortesía',
          subtitle: 'Haz clic en cada tarjeta 3D para girarla, descubrir cómo se ejecuta la seña y escuchar su pronunciación.',
          miliMsg: '¡Gira las 3 tarjetas para aprender la posición exacta de tus manos antes de los retos!',
          cards: [
            { icon: '👋', word: 'Hola', hint: 'Saludo universal', how: 'Mano abierta junto a la frente que se proyecta hacia afuera con sonrisa.', tip: 'Expresión facial: Sonrisa abierta y contacto visual.' },
            { icon: '🌅', word: 'Buenos días', hint: 'Saludo de mañana', how: 'Mano en la barbilla ("Bueno") + brazos abriéndose como el sol que amanece ("Día").', tip: 'Combina dos señas: BUENO + DÍA.' },
            { icon: '🙏', word: 'Gracias', hint: 'Expresión de gratitud', how: 'Yemas de los dedos tocan la barbilla/labios y la mano se extiende hacia la otra persona.', tip: 'Inclina levemente la cabeza con gesto amable.' }
          ]
        },
        {
          type: 'spelling',
          badge: '🤟 Formato 2 · Deletreo Dactilológico LSC',
          title: 'Construye la palabra «HOLA» con señas reales',
          subtitle: 'Selecciona en orden las fotografías del abecedario en Lengua de Señas Colombiana para deletrear HOLA.',
          miliMsg: '¡Observa bien los dedos de cada foto! Puedes activar o desactivar la pista de letras.',
          word: 'HOLA',
          distractors: ['M', 'S']
        },
        {
          type: 'matching',
          badge: '🔗 Formato 3 · Emparejamiento Interactivo',
          title: 'Conecta cada saludo con su movimiento en LSC',
          subtitle: 'Selecciona primero un saludo en la columna izquierda y luego su descripción de movimiento en la derecha.',
          miliMsg: '¡Haz clic en una tarjeta izquierda y luego en su pareja derecha para conectarlas!',
          pairs: [
            { left: '👋 Hola', right: 'Mano en la frente que sale hacia afuera' },
            { left: '🌙 Buenas noches', right: 'Mano en arco que baja frente al rostro como la noche' },
            { left: '🤝 ¿Cómo estás?', right: 'Señalar al interlocutor y girar manos frente al pecho' },
            { left: '💖 Con mucho gusto', right: 'Palma abierta haciendo círculo suave en el pecho' }
          ]
        },
        {
          type: 'sequence',
          badge: '🧩 Formato 4 · Secuencia de Movimiento LSC',
          title: 'Ordena los 3 pasos para hacer la seña «Buenos días»',
          subtitle: 'Haz clic en los pasos en el orden correcto (Paso 1 → Paso 2 → Paso 3) para reconstruir la seña completa.',
          miliMsg: 'Recuerda: en LSC primero decimos "BUENO" y luego representamos la claridad del "DÍA".',
          steps: [
            'Colocar la punta de los dedos de la mano dominante en la barbilla (seña de "Bueno").',
            'Bajar la mano abierta hacia la palma de apoyo frente al pecho.',
            'Elevar y abrir las manos hacia arriba simulando la salida del sol ("Día").'
          ]
        },
        {
          type: 'decoder',
          badge: '🔍 Formato 5 · Decodificador Visual LSC',
          title: 'Descifra la palabra secreta de cortesía en señas',
          subtitle: 'Observa las 7 fotografías en Lengua de Señas Colombiana y escribe qué palabra de cortesía forman.',
          miliMsg: 'Pista de Lulú: Es la palabra que usamos para agradecer a alguien (7 letras).',
          word: 'GRACIAS',
          clue: 'Empieza por G y termina en S (expresión de gratitud).'
        },
        {
          type: 'memory',
          badge: '🧠 Formato 6 · Memoria Visual LSC',
          title: 'Encuentra las 4 parejas de Saludos y Movimientos',
          subtitle: 'Voltea dos cartas a la vez hasta emparejar cada saludo con su gesto en LSC.',
          miliMsg: '¡Entrena tu memoria visual! Concentra tu atención en la ubicación de cada carta.',
          pairs: [
            { a: '👋 HOLA', b: 'Frente → Afuera' },
            { a: '🙏 GRACIAS', b: 'Barbilla → Frente' },
            { a: '🌇 BUENAS TARDES', b: 'Arco desde la frente' },
            { a: '👋 ADIÓS', b: 'Mano agitándose' }
          ]
        },
        {
          type: 'camera_practice',
          badge: '📷 Formato 7 · Estación de Práctica con tus Manos',
          title: '¡Tu turno! Practica la seña de «HOLA» y «GRACIAS»',
          subtitle: 'Puedes encender tu cámara para verte en espejo practicando o completar los 3 pasos del simulador físico.',
          miliMsg: '¡Las manos aprenden haciendo! Marca los 3 pasos mientras ejecutas la seña o usa tu cámara en vivo.',
          signName: 'HOLA + GRACIAS',
          targetLetter: 'H',
          checklist: [
            'Paso 1: Lleva tu mano derecha abierta a la altura de la sien/frente y proyecta hacia adelante (HOLA).',
            'Paso 2: Lleva las yemas de tus dedos a la barbilla y extiéndelas hacia el frente (GRACIAS).',
            'Paso 3: Acompaña ambas señas con una sonrisa natural y contacto visual.'
          ]
        },
        {
          type: 'scenario_quiz',
          badge: '🎯 Formato 8 · Reto Situacional en Contexto Real',
          title: 'Diálogo en la vida real con una persona sorda',
          subtitle: 'Lee la situación y elige la respuesta correcta según la gramática y cultura de la LSC.',
          miliMsg: '¡Último reto de la lección! En la cultura sorda la atención visual es fundamental.',
          scenario: 'Estás en la universidad por la mañana y quieres saludar a un compañero sordo que está mirando hacia otro lado. ¿Cuál es la forma adecuada de iniciar la comunicación en LSC?',
          options: [
            { icon: '✨', text: 'Acercarse a su campo visual o tocar suavemente su hombro, establecer contacto visual y hacer la seña de "Hola / Buenos días".', correct: true },
            { icon: '📢', text: 'Gritar su nombre desde lejos detrás de él hasta que voltee.', correct: false },
            { icon: '🙈', text: 'Hacer las señas rápido sin mirarlo a la cara ni mover los labios.', correct: false },
            { icon: '👏', text: 'Aplaudir fuerte pegado a su rostro para asustarlo.', correct: false }
          ]
        }
      ]
    },

    'numeros': {
      titulo: 'Lección 2: Números del 1 al 10 en LSC',
      tag: 'Módulo 02 · Números',
      stages: [
        {
          type: 'flashcards',
          badge: '🃏 Formato 1 · Tarjetas 3D Numéricas',
          title: 'Configuración manual de los Números en LSC',
          subtitle: 'Gira cada tarjeta 3D para descubrir cómo se posicionan los dedos y la palma al contar en LSC.',
          miliMsg: '¡En LSC la orientación de la palma y el movimiento de los dedos diferencian cada número!',
          cards: [
            { icon: '1️⃣', word: 'Números 1 al 5', hint: 'Conteo con una mano', how: 'Se extienden progresivamente los dedos desde el índice (1) hasta abrir los 5 dedos (5).', tip: 'Mantén la mano estable a la altura del pecho.' },
            { icon: '6️⃣', word: 'Números 6 al 9', hint: 'Configuración especial LSC', how: 'En LSC del 6 al 9 se forman con configuraciones específicas de una sola mano (pulgar/meñique y combinaciones).', tip: 'No necesitas usar las dos manos para el 6, 7, 8 o 9 en LSC.' },
            { icon: '🔟', word: 'Número 10', hint: 'Movimiento de cierre/vibración', how: 'Puño con pulgar extendido o configuración de 10 con breve giro de muñeca.', tip: 'Marca claramente el giro para distinguirlo.' }
          ]
        },
        {
          type: 'spelling',
          badge: '🤟 Formato 2 · Deletreo Dactilológico LSC',
          title: 'Deletrea el número «DIEZ» con señas reales',
          subtitle: 'Haz clic en las fotografías del abecedario LSC en el orden correcto para formar DIEZ.',
          miliMsg: '¡Busca las señas de la D, la I, la E y la Z en el banco de imágenes!',
          word: 'DIEZ',
          distractors: ['C', 'S']
        },
        {
          type: 'matching',
          badge: '🔗 Formato 3 · Emparejamiento Matemático en Señas',
          title: 'Resuelve las operaciones y conecta con el número en LSC',
          subtitle: 'Calcula mentalmente cada operación y únelo con la configuración manual de su resultado.',
          miliMsg: '¡Matemáticas + Lengua de Señas! Calcula el resultado y conéctalo con su seña.',
          pairs: [
            { left: '➕ Seña de (1 + 1)', right: '2️⃣ Dos dedos extendidos (índice y medio)' },
            { left: '➕ Seña de (2 + 3)', right: '5️⃣ Mano abierta con los cinco dedos extendidos' },
            { left: '➖ Seña de (4 - 3)', right: '1️⃣ Solo el dedo índice extendido hacia arriba' },
            { left: '✖️ Seña de (3 × 1)', right: '3️⃣ Tres dedos extendidos (índice, medio y anular/pulgar)' }
          ]
        },
        {
          type: 'sequence',
          badge: '🧩 Formato 4 · Secuencia de Conteo en LSC',
          title: 'Ordena de menor a mayor las configuraciones numéricas',
          subtitle: 'Selecciona las 3 descripciones en orden ascendente (del número más pequeño al más grande).',
          miliMsg: 'Ordena desde la seña de menor valor hasta la de mayor valor.',
          steps: [
            'Número 1: Solo el dedo índice extendido verticalmente.',
            'Número 3: Tres dedos extendidos claramente frente al pecho.',
            'Número 5: Mano completamente abierta mostrando los cinco dedos.'
          ]
        },
        {
          type: 'decoder',
          badge: '🔍 Formato 5 · Decodificador Numérico LSC',
          title: '¿Qué número está deletreado en estas 5 señas?',
          subtitle: 'Lee cada fotografía del abecedario LSC y escribe el nombre del número.',
          miliMsg: 'Pista: Es la mitad de diez (5 letras).',
          word: 'CINCO',
          clue: 'Empieza con C y representa toda una mano abierta.'
        },
        {
          type: 'memory',
          badge: '🧠 Formato 6 · Memoria Numérica LSC',
          title: 'Empareja cada cifra con su representación en LSC',
          subtitle: 'Voltea las tarjetas para encontrar los 4 pares numéricos.',
          miliMsg: '¡Encuentra cada número y su descripción manual!',
          pairs: [
            { a: '1️⃣ UNO', b: 'Índice arriba ☝️' },
            { a: '2️⃣ DOS', b: 'Índice + Medio ✌️' },
            { a: '4️⃣ CUATRO', b: '4 dedos sin pulgar 🖖' },
            { a: '5️⃣ CINCO', b: 'Mano abierta 🖐️' }
          ]
        },
        {
          type: 'camera_practice',
          badge: '📷 Formato 7 · Práctica de Conteo 1 al 5 en Cámara',
          title: 'Cuenta del 1 al 5 con tu mano frente a la cámara',
          subtitle: 'Activa tu cámara web o marca los 3 pasos de entrenamiento mientras realizas el conteo.',
          miliMsg: '¡Haz el conteo pausado del 1 al 5 manteniendo tu mano a la altura del pecho!',
          signName: 'CONTEO 1 AL 5 EN LSC',
          targetLetter: 'V',
          checklist: [
            'Paso 1: Levanta tu mano dominante a la altura del pecho y marca el 1 (índice) y el 2 (índice y medio).',
            'Paso 2: Continúa con el 3 y el 4 manteniendo los demás dedos flexionados con claridad.',
            'Paso 3: Abre los 5 dedos para marcar el número 5 sin tapar tu rostro.'
          ]
        },
        {
          type: 'scenario_quiz',
          badge: '🎯 Formato 8 · Reto Situacional con Números',
          title: 'Expresando edades y cantidades en LSC',
          subtitle: 'Elige la opción correcta sobre cómo se usan los números en una conversación en LSC.',
          miliMsg: '¡En LSC los números se combinan con señas de edad, hora o precio!',
          scenario: 'Quieres decirle a un amigo sordo en LSC que tienes 20 años. ¿Dónde se inicia la seña de "EDAD / AÑOS" antes de marcar el número?',
          options: [
            { icon: '🎂', text: 'Se hace el gesto de "Edad/Años" cerca del rostro/mentón y luego se marca el número con claridad frente al pecho.', correct: true },
            { icon: '🦶', text: 'Se hacen los números con las manos escondidas debajo de la mesa.', correct: false },
            { icon: '🔄', text: 'Se repite el número 1 veinte veces seguidas.', correct: false },
            { icon: '😶', text: 'Solo se dice verbalmente sin usar las manos.', correct: false }
          ]
        }
      ]
    },

    'colores': {
      titulo: 'Lección 3: Los Colores en LSC',
      tag: 'Módulo 03 · Colores',
      stages: [
        {
          type: 'flashcards',
          badge: '🃏 Formato 1 · Laboratorio Cromático 3D',
          title: 'Descubre cómo se señan los Colores Primarios y Secundarios',
          subtitle: 'Gira las tarjetas 3D para aprender el punto de contacto y movimiento de cada color en LSC.',
          miliMsg: '¡Muchos colores en LSC se inicializan con la primera letra de la palabra o se hacen cerca del rostro!',
          cards: [
            { icon: '🔴', word: 'Rojo', hint: 'Seña en los labios', how: 'El dedo índice toca suavemente el centro de los labios y desliza hacia abajo.', tip: 'Se asocia visualmente con el color natural de los labios.' },
            { icon: '🔵', word: 'Azul', hint: 'Configuración con letra A', how: 'Mano en configuración de letra "A" frente al pecho/hombro con pequeño giro lateral.', tip: '¡Soy del color de Mili la foca!' },
            { icon: '🟡', word: 'Amarillo', hint: 'Configuración amarilla', how: 'Mano con configuración inicial que realiza movimiento oscilante suave al lado del rostro/pecho.', tip: '¡El color brillante de Lulú!' }
          ]
        },
        {
          type: 'spelling',
          badge: '🤟 Formato 2 · Deletreo Dactilológico LSC',
          title: 'Construye el color «AZUL» con señas reales',
          subtitle: 'Selecciona las 4 fotografías del abecedario LSC para deletrear AZUL.',
          miliMsg: '¡El color favorito de Mili! Empieza con la A y termina con la L.',
          word: 'AZUL',
          distractors: ['R', 'O']
        },
        {
          type: 'matching',
          badge: '🔗 Formato 3 · Emparejamiento de Colores y Señas',
          title: 'Conecta cada color con su ejecución en LSC',
          subtitle: 'Une cada color de la izquierda con la pista de su seña en la derecha.',
          miliMsg: '¡Observa cómo los colores aprovechan las letras del abecedario y puntos del rostro!',
          pairs: [
            { left: '🔴 Color Rojo', right: 'Dedo índice desliza suavemente desde los labios' },
            { left: '🔵 Color Azul', right: 'Mano en letra A con giro corto frente al cuerpo' },
            { left: '🟢 Color Verde', right: 'Configuración en letra V con movimiento hacia adelante' },
            { left: '⚫ Color Negro', right: 'Dedo índice recorre horizontalmente la ceja' }
          ]
        },
        {
          type: 'sequence',
          badge: '🧩 Formato 4 · Secuencia de la Seña «ROJO»',
          title: 'Ordena los 3 pasos para realizar la seña del color «Rojo»',
          subtitle: 'Haz clic en los pasos del 1 al 3 en el orden correcto.',
          miliMsg: 'Pista: El color rojo toma como referencia los labios.',
          steps: [
            'Configurar la mano dominante extendiendo únicamente el dedo índice.',
            'Llevar la yema del dedo índice al labio inferior.',
            'Deslizar el dedo índice suavemente hacia abajo un par de veces.'
          ]
        },
        {
          type: 'decoder',
          badge: '🔍 Formato 5 · Decodificador de Color LSC',
          title: 'Descifra el color oculto en estas 5 señas',
          subtitle: 'Observa las fotografías del abecedario LSC y escribe qué color forman.',
          miliMsg: 'Pista: Es el color de la naturaleza y las plantas (5 letras).',
          word: 'VERDE',
          clue: 'Empieza con la letra V y tiene dos letras E.'
        },
        {
          type: 'memory',
          badge: '🧠 Formato 6 · Memoria Cromática LSC',
          title: 'Encuentra las 4 parejas de Colores y Puntos Clave',
          subtitle: 'Voltea las cartas hasta emparejar los 4 colores con su referencia en LSC.',
          miliMsg: '¡Relaciona cada color con la parte de la mano o rostro donde se realiza!',
          pairs: [
            { a: '🔴 ROJO', b: 'Índice en los labios' },
            { a: '⚫ NEGRO', b: 'Índice por la ceja' },
            { a: '🔵 AZUL', b: 'Giro con letra A' },
            { a: '🟢 VERDE', b: 'Movimiento con letra V' }
          ]
        },
        {
          type: 'camera_practice',
          badge: '📷 Formato 7 · Práctica de Colores frente a Cámara',
          title: 'Practica las señas de «ROJO», «AZUL» y «VERDE»',
          subtitle: 'Usa tu cámara web en vivo o completa el simulador de 3 pasos con tus manos.',
          miliMsg: '¡Nuestros colores favoritos! Practica Rojo en los labios, Azul con la A y Verde con la V.',
          signName: 'ROJO · AZUL · VERDE',
          targetLetter: 'A',
          checklist: [
            'Paso 1: Toca suavemente tu labio inferior con el dedo índice y desliza hacia abajo (ROJO).',
            'Paso 2: Forma la letra A con tu puño y haz un giro suave lateral (AZUL).',
            'Paso 3: Forma la letra V con índice y medio y desliza ligeramente al frente (VERDE).'
          ]
        },
        {
          type: 'scenario_quiz',
          badge: '🎯 Formato 8 · Reto Visual de Colores de la Bandera',
          title: 'Los colores de Colombia en Lengua de Señas Colombiana',
          subtitle: 'Responde cuál es el orden y combinación correcta al describir objetos por su color en LSC.',
          miliMsg: 'En la estructura de la LSC, primero nombramos el objeto y luego su color.',
          scenario: 'En la gramática de la Lengua de Señas Colombiana (LSC), si quieres decir "La camisa azul", ¿en qué orden se realizan normalmente las señas?',
          options: [
            { icon: '👕', text: 'Primero se hace la seña del sustantivo ("CAMISA") y después la seña del adjetivo/color ("AZUL").', correct: true },
            { icon: '🔀', text: 'Solo se deletrea letra por letra sin hacer ninguna seña.', correct: false },
            { icon: '🙊', text: 'No existen señas para los colores en LSC.', correct: false },
            { icon: '🦶', text: 'Se señala cualquier objeto del salón sin importar el color.', correct: false }
          ]
        }
      ]
    },

    'familia': {
      titulo: 'Lección 4: Mi Familia en LSC',
      tag: 'Módulo 04 · Familia',
      stages: [
        {
          type: 'flashcards',
          badge: '🃏 Formato 1 · Tarjetas 3D del Árbol Familiar',
          title: 'Aprende las señas de los integrantes de la Familia',
          subtitle: 'Gira las tarjetas 3D para conocer cómo se señan Mamá, Papá y Hermano/a en LSC.',
          miliMsg: '¡La familia es uno de los temas más bonitos para conversar en LSC!',
          cards: [
            { icon: '👩', word: 'Mamá', hint: 'Vínculo materno', how: 'Configuración manual suave cerca de la mejilla/mentón con contacto delicado.', tip: 'Acompaña con expresión afectuosa.' },
            { icon: '👨', word: 'Papá', hint: 'Vínculo paterno', how: 'Configuración en la parte superior del rostro/bigote o frente según variante regional LSC.', tip: 'Movimiento firme y claro.' },
            { icon: '👫', word: 'Hermano / Hermana', hint: 'Crecimiento juntos', how: 'Ambos dedos índices extendidos se juntan o deslizan paralelos hacia adelante.', tip: 'Simboliza dos personas que caminan o nacen de la misma raíz.' }
          ]
        },
        {
          type: 'spelling',
          badge: '🤟 Formato 2 · Deletreo Dactilológico LSC',
          title: 'Construye la palabra «MAMA» con señas reales',
          subtitle: 'Haz clic en las fotografías del abecedario LSC en orden para formar MAMA.',
          miliMsg: '¡Alterna las señas de la letra M y la letra A!',
          word: 'MAMA',
          distractors: ['P', 'H']
        },
        {
          type: 'matching',
          badge: '🔗 Formato 3 · Emparejamiento del Árbol Genealógico',
          title: 'Conecta cada familiar con la pista de su seña en LSC',
          subtitle: 'Une cada integrante de la familia con su descripción gestual.',
          miliMsg: '¡Conecta los 4 integrantes de la familia con su seña!',
          pairs: [
            { left: '👫 Hermano / Hermana', right: 'Dos dedos índices paralelos que se unen al frente' },
            { left: '👶 Hijo / Hija', right: 'Seña que nace desde el pecho/brazos como acunando o descendencia' },
            { left: '👵 Abuelo / Abuela', right: 'Seña de padre/madre combinada con generación mayor' },
            { left: '🏠 Familia', right: 'Ambas manos en F que trazan un círculo uniéndose al frente' }
          ]
        },
        {
          type: 'sequence',
          badge: '🧩 Formato 4 · Secuencia de la Seña «FAMILIA»',
          title: 'Ordena los 3 pasos para hacer la seña de «Familia»',
          subtitle: 'Haz clic en los pasos del 1 al 3 para formar el círculo de unión familiar.',
          miliMsg: 'La seña de Familia representa un círculo que une a todos sus miembros.',
          steps: [
            'Colocar ambas manos frente al pecho con configuración inicial juntas.',
            'Abrir y girar ambas manos trazando un semicírculo hacia afuera.',
            'Unir los bordes de ambas manos al frente cerrando el círculo familiar.'
          ]
        },
        {
          type: 'decoder',
          badge: '🔍 Formato 5 · Decodificador Familiar LSC',
          title: '¿Qué integrante de la familia forman estas 4 señas?',
          subtitle: 'Observa las 4 fotografías del abecedario LSC y escribe la palabra.',
          miliMsg: 'Pista: Tiene 4 letras y empieza por H (descendiente de mamá y papá).',
          word: 'HIJO',
          clue: 'Empieza con H y termina con O.'
        },
        {
          type: 'memory',
          badge: '🧠 Formato 6 · Memoria del Árbol Familiar',
          title: 'Encuentra las 4 parejas de la Familia en LSC',
          subtitle: 'Voltea dos cartas por turno hasta descubrir todas las parejas.',
          miliMsg: '¡Encuentra a cada familiar y su símbolo!',
          pairs: [
            { a: '🏠 FAMILIA', b: 'Círculo de unión' },
            { a: '👫 HERMANOS', b: 'Índices paralelos' },
            { a: '👶 HIJO/A', b: 'Nace del pecho' },
            { a: '🐕 MASCOTA', b: 'Compañero del hogar' }
          ]
        },
        {
          type: 'camera_practice',
          badge: '📷 Formato 7 · Práctica de «FAMILIA» y «HERMANO»',
          title: 'Practica con tus manos las señas de tu familia',
          subtitle: 'Usa tu cámara web o marca los 3 pasos del simulador mientras realizas las señas.',
          miliMsg: '¡Forma el círculo de FAMILIA y junta tus dedos índices para HERMANO!',
          signName: 'FAMILIA + HERMANO',
          targetLetter: 'F',
          checklist: [
            'Paso 1: Junta tus dos dedos índices paralelos frente a ti para la seña de HERMANO.',
            'Paso 2: Traza un círculo con ambas manos frente al pecho hasta unirlas para FAMILIA.',
            'Paso 3: Deletrea el nombre de tu familiar favorito usando el abecedario LSC.'
          ]
        },
        {
          type: 'scenario_quiz',
          badge: '🎯 Formato 8 · Presentando a tu Familia en LSC',
          title: '¿Cómo presentamos a nuestra familia en LSC?',
          subtitle: 'Selecciona la respuesta correcta sobre el uso del espacio al hablar de varios familiares.',
          miliMsg: 'En LSC el espacio frente a ti sirve para ubicar a las personas de las que hablas.',
          scenario: 'Cuando estás contando una historia sobre tus dos hermanos en Lengua de Señas Colombiana, ¿cómo ayudas a que tu interlocutor sepa de cuál hermano estás hablando?',
          options: [
            { icon: '📍', text: 'Ubicando a cada hermano en un punto del espacio frente a ti (ej. izquierda para el mayor, derecha para el menor) y señalando ese punto al referirte a él.', correct: true },
            { icon: '🙈', text: 'Cerrando los ojos cada vez que cambias de hermano.', correct: false },
            { icon: '🏃', text: 'Saliendo a correr alrededor de la silla.', correct: false },
            { icon: '🚫', text: 'En LSC no se puede hablar de más de una persona.', correct: false }
          ]
        }
      ]
    },

    'emociones': {
      titulo: 'Lección 5: Emociones y Expresiones en LSC',
      tag: 'Módulo 05 · Emociones',
      stages: [
        {
          type: 'flashcards',
          badge: '🃏 Formato 1 · Tarjetas 3D de Emociones',
          title: 'El poder de las manos y la expresión facial en LSC',
          subtitle: 'Gira las tarjetas 3D para aprender cómo expresar Felicidad, Tristeza y Amor en LSC.',
          miliMsg: '¡En las emociones de LSC tu rostro comunica el 50% del significado de la seña!',
          cards: [
            { icon: '😄', word: 'Feliz / Alegre', hint: 'Energía ascendente', how: 'Manos abiertas frente al pecho que suben con movimiento vivo acompañadas de sonrisa.', tip: 'La emoción siempre sube desde el pecho.' },
            { icon: '😢', word: 'Triste', hint: 'Energía descendente', how: 'Mano frente al rostro o pecho que desciende suavemente mientras el semblante baja.', tip: 'Cejas levemente inclinadas y hombros relajados.' },
            { icon: '🤟', word: 'Te amo / Amor', hint: 'Manos en el corazón', how: 'Brazos o manos cruzadas sobre el pecho (corazón) o seña internacional ILY (meñique, índice y pulgar).', tip: 'Gesto cálido y sincero.' }
          ]
        },
        {
          type: 'spelling',
          badge: '🤟 Formato 2 · Deletreo Dactilológico LSC',
          title: 'Construye la emoción «FELIZ» con señas reales',
          subtitle: 'Haz clic en las 5 fotografías del abecedario LSC para formar FELIZ.',
          miliMsg: '¡Deletrea FELIZ eligiendo la F, E, L, I, Z!',
          word: 'FELIZ',
          distractors: ['T', 'A']
        },
        {
          type: 'matching',
          badge: '🔗 Formato 3 · Emparejamiento Emocional',
          title: 'Conecta cada emoción con su movimiento corporal y facial',
          subtitle: 'Selecciona cada sentimiento y únelo con su ejecución en LSC.',
          miliMsg: '¡Fíjate cómo las emociones positivas suben y las tristes bajan!',
          pairs: [
            { left: '😄 Feliz / Alegre', right: 'Movimiento ascendente desde el pecho con sonrisa' },
            { left: '😢 Triste', right: 'Movimiento descendente en rostro/pecho y mirada baja' },
            { left: '😠 Enojado / Bravo', right: 'Mano en garra frente al pecho/rostro con ceño fruncido' },
            { left: '❤️ Amar / Querer', right: 'Manos cruzadas abrazando el pecho sobre el corazón' }
          ]
        },
        {
          type: 'sequence',
          badge: '🧩 Formato 4 · Secuencia Expresiva en LSC',
          title: 'Ordena los 3 componentes para expresar una emoción en LSC',
          subtitle: 'Haz clic en los pasos del 1 al 3 para lograr una comunicación emocional auténtica.',
          miliMsg: 'En LSC una seña de emoción sin expresión facial se siente incompleta.',
          steps: [
            'Adoptar la expresión facial y postura corporal de la emoción (alegría, sorpresa, tristeza).',
            'Ubicar las manos en el punto de inicio (generalmente el pecho o el rostro).',
            'Ejecutar el movimiento con la velocidad e intensidad acorde al sentimiento.'
          ]
        },
        {
          type: 'decoder',
          badge: '🔍 Formato 5 · Decodificador de Sentimientos',
          title: 'Descifra el sentimiento oculto en estas 4 señas',
          subtitle: 'Observa las 4 fotografías del abecedario LSC y escribe la palabra.',
          miliMsg: 'Pista: Es el sentimiento más bonito del mundo (4 letras, empieza por A).',
          word: 'AMOR',
          clue: 'Empieza con A y termina con R.'
        },
        {
          type: 'memory',
          badge: '🧠 Formato 6 · Memoria de Emociones LSC',
          title: 'Encuentra las 4 parejas de Emociones',
          subtitle: 'Voltea las tarjetas para unir cada emoción con su clave gestual.',
          miliMsg: '¡Adivina dónde está cada emoción!',
          pairs: [
            { a: '😄 FELIZ', b: 'Pecho hacia arriba' },
            { a: '😢 TRISTE', b: 'Rostro hacia abajo' },
            { a: '❤️ AMOR', b: 'Manos en el corazón' },
            { a: '😲 SORPRESA', b: 'Ojos abiertos + manos' }
          ]
        },
        {
          type: 'camera_practice',
          badge: '📷 Formato 7 · Práctica Expresiva frente a Cámara',
          title: 'Practica «FELIZ», «TRISTE» y «AMOR» con rostro y manos',
          subtitle: 'Usa tu cámara web para ver tu expresión facial o completa los 3 pasos del simulador.',
          miliMsg: '¡Recuerda mirarte a la cámara y exagerar un poco tu expresión facial!',
          signName: 'FELIZ · TRISTE · AMOR',
          targetLetter: 'F',
          checklist: [
            'Paso 1: Sonríe ampliamente mientras subes tus manos desde el pecho (FELIZ).',
            'Paso 2: Relaja tus hombros y desliza tu mano hacia abajo con gesto nostálgico (TRISTE).',
            'Paso 3: Cruza tus manos sobre tu corazón con expresión de cariño (AMOR).'
          ]
        },
        {
          type: 'scenario_quiz',
          badge: '🎯 Formato 8 · La Gramática Facial en LSC',
          title: '¿Por qué es tan importante el rostro en LSC?',
          subtitle: 'Responde cómo influye la expresión facial al expresar emociones en Lengua de Señas Colombiana.',
          miliMsg: '¡En LSC los gestos del rostro se llaman "componentes no manuales"!',
          scenario: 'Si haces la seña de "FELIZ" con las manos, pero mantienes una cara completamente seria o enojada, ¿qué ocurre con el mensaje en LSC?',
          options: [
            { icon: '🎭', text: 'El mensaje resulta confuso o contradictorio, porque en LSC la expresión facial es parte obligatoria de la gramática y la intensidad de la emoción.', correct: true },
            { icon: '🤖', text: 'No importa, en LSC nadie mira la cara de la otra persona.', correct: false },
            { icon: '🕶️', text: 'Es obligatorio usar gafas oscuras y taparse la cara para señar.', correct: false },
            { icon: '🔇', text: 'Las emociones solo se pueden escribir en papel.', correct: false }
          ]
        }
      ]
    },

    'cotidiana': {
      titulo: 'Lección 6: Frases y Vida Cotidiana en LSC',
      tag: 'Módulo 06 · Vida Cotidiana',
      stages: [
        {
          type: 'flashcards',
          badge: '🃏 Formato 1 · Tarjetas 3D de Vida Diaria',
          title: 'Señas esenciales para el día a día',
          subtitle: 'Gira las tarjetas 3D para aprender las señas de Casa, Estudiar/Aprender y Ayuda.',
          miliMsg: '¡Con estas señas ya puedes armar oraciones completas sobre tu rutina diaria!',
          cards: [
            { icon: '🏡', word: 'Casa / Hogar', hint: 'Techo con las manos', how: 'Las puntas de los dedos de ambas manos abiertas se unen formando el techo inclinado de una casa.', tip: 'Una de las señas más icónicas y fáciles de recordar.' },
            { icon: '📚', word: 'Aprender / Estudiar', hint: 'Conocimiento a la mente', how: 'La mano toma información de la palma abierta (como un libro) y la lleva hacia la frente.', tip: 'Simboliza guardar conocimiento en tu mente.' },
            { icon: '🤝', word: 'Ayudar / Ayuda', hint: 'Apoyo mutuo', how: 'Una mano cerrada con pulgar arriba descansa sobre la palma abierta de la otra mano, y esta la impulsa hacia arriba.', tip: 'Puedes moverla hacia ti ("Ayúdame") o hacia el otro ("Te ayudo").' }
          ]
        },
        {
          type: 'spelling',
          badge: '🤟 Formato 2 · Deletreo Dactilológico LSC',
          title: 'Construye la palabra «CASA» con señas reales',
          subtitle: 'Selecciona las 4 fotografías del abecedario LSC en orden para deletrear CASA.',
          miliMsg: '¡Forma la palabra CASA con las fotos reales del abecedario!',
          word: 'CASA',
          distractors: ['M', 'L']
        },
        {
          type: 'matching',
          badge: '🔗 Formato 3 · Emparejamiento Cotidiano',
          title: 'Conecta cada acción cotidiana con su representación en LSC',
          subtitle: 'Une cada palabra del día a día con la forma en que la representan las manos.',
          miliMsg: '¡Mira qué visuales e intuitivas son las señas de la vida diaria!',
          pairs: [
            { left: '🏡 Casa', right: 'Ambas manos se unen por las puntas formando un techo' },
            { left: '🧠 Aprender', right: 'Tomar conocimiento de la palma y llevarlo a la frente' },
            { left: '🤝 Ayudar', right: 'Palma abierta sostiene y eleva a la otra mano' },
            { left: '🍽️ Comer', right: 'Yemas de los dedos unidas se llevan hacia la boca' }
          ]
        },
        {
          type: 'sequence',
          badge: '🧩 Formato 4 · Secuencia de la Seña «APRENDER»',
          title: 'Ordena los 3 pasos para realizar la seña de «Aprender»',
          subtitle: 'Haz clic en los pasos del 1 al 3 para llevar el conocimiento del libro a la mente.',
          miliMsg: 'Piensa en un libro abierto en una mano y la otra tomando las ideas hacia tu cabeza.',
          steps: [
            'Extender la mano no dominante con la palma hacia arriba como si fuera un libro abierto.',
            'Posar los dedos abiertos de la mano dominante sobre la palma y cerrarlos tomando la información.',
            'Llevar la mano dominante hacia la frente guardando el aprendizaje en la mente.'
          ]
        },
        {
          type: 'decoder',
          badge: '🔍 Formato 5 · Decodificador Cotidiano LSC',
          title: 'Descifra la acción solidaria en estas 5 señas',
          subtitle: 'Lee las 5 fotografías del abecedario LSC y escribe la palabra que forman.',
          miliMsg: 'Pista: Es lo que brindamos cuando alguien necesita apoyo (5 letras).',
          word: 'AYUDA',
          clue: 'Empieza y termina con la letra A.'
        },
        {
          type: 'memory',
          badge: '🧠 Formato 6 · Memoria de Vida Cotidiana',
          title: 'Encuentra las 4 parejas de acciones del día a día',
          subtitle: 'Voltea dos cartas por turno para descubrir todos los pares.',
          miliMsg: '¡Ya casi dominas el módulo de vida cotidiana!',
          pairs: [
            { a: '🏡 CASA', b: 'Techo con las manos' },
            { a: '🧠 APRENDER', b: 'Palma a la frente' },
            { a: '🤝 AYUDA', b: 'Mano impulsa a otra' },
            { a: '🍽️ COMER', b: 'Dedos hacia la boca' }
          ]
        },
        {
          type: 'camera_practice',
          badge: '📷 Formato 7 · Práctica de «CASA» y «APRENDER»',
          title: 'Realiza la oración «Yo aprendo LSC en casa» con tus manos',
          subtitle: 'Usa tu cámara web o marca los 3 pasos del simulador mientras practicas la frase.',
          miliMsg: '¡Une las señas de APRENDER + SEÑAS + CASA para formar tu primera oración completa!',
          signName: 'APRENDER + CASA',
          targetLetter: 'C',
          checklist: [
            'Paso 1: Toma información de tu palma abierta y llévala a tu frente (APRENDER).',
            'Paso 2: Une las puntas de tus dos manos formando un techo inclinado (CASA).',
            'Paso 3: Levanta una mano sobre la palma de la otra e impúlsala hacia arriba (AYUDAR).'
          ]
        },
        {
          type: 'scenario_quiz',
          badge: '🎯 Formato 8 · Verbos Direccionales en LSC',
          title: '¿Cómo cambia el significado de «AYUDAR» según la dirección?',
          subtitle: 'Descubre cómo funcionan los verbos direccionales en la Lengua de Señas Colombiana.',
          miliMsg: '¡Dato experto! En LSC la dirección del movimiento indica quién ayuda a quién.',
          scenario: 'La seña de "AYUDAR" es un verbo direccional en LSC. ¿Qué significa si haces la seña de AYUDAR moviendo tus manos desde tu cuerpo hacia la persona que tienes enfrente?',
          options: [
            { icon: '🤲', text: 'Significa "Yo te ayudo a ti" (la dirección del movimiento va del sujeto que ayuda hacia la persona que recibe la ayuda).', correct: true },
            { icon: '💤', text: 'Significa que tienes sueño y quieres ir a dormir.', correct: false },
            { icon: '❌', text: 'Significa que no quieres hablar con nadie.', correct: false },
            { icon: '🔢', text: 'Significa el número 100.', correct: false }
          ]
        }
      ]
    }
  };

  // Mapa de señas en video (Biblioteca de Señas) y frases naturales en LSC por lección
  const LESSON_LSC_PACKS = {
    saludos: {
      showcaseSlugs: ['hola', 'buenos_dias', 'gracias', 'por_favor', 'como_estas', 'adios'],
      quizSign: 'gracias',
      quizOptions: ['Gracias', 'Hola', 'Buenas noches', 'Adiós'],
      phraseGoal: 'Saludar por la mañana y preguntar cómo está tu compañero en LSC:',
      phraseOrder: [
        { slug: 'hola', label: '👋 HOLA' },
        { slug: 'buenos_dias', label: '🌅 BUENOS DÍAS' },
        { slug: 'como_estas', label: '🤝 ¿CÓMO ESTÁS?' }
      ],
      phraseDistractors: [{ slug: 'adios', label: '🙋 ADIÓS' }],
      practiceSlug: 'hola'
    },
    numeros: {
      showcaseSlugs: ['uno', 'dos', 'tres', 'cinco', 'diez'],
      quizSign: 'cinco',
      quizOptions: ['Cinco (5)', 'Uno (1)', 'Dos (2)', 'Diez (10)'],
      phraseGoal: 'Expresar en orden visual LSC: "Tengo dos hermanos":',
      phraseOrder: [
        { slug: 'hermano', label: '👫 HERMANO' },
        { slug: 'dos', label: '✌️ DOS' },
        { slug: 'familia', label: '👨‍👩‍👧‍👦 FAMILIA' }
      ],
      phraseDistractors: [{ slug: 'diez', label: '🔟 DIEZ' }],
      practiceSlug: 'cinco'
    },
    colores: {
      showcaseSlugs: ['rojo', 'azul', 'amarillo', 'verde', 'negro', 'blanco'],
      quizSign: 'rojo',
      quizOptions: ['Rojo', 'Azul', 'Verde', 'Negro'],
      phraseGoal: 'Aplicar la gramática LSC (primero el objeto, luego el color): "Casa blanca" y saludo:',
      phraseOrder: [
        { slug: 'casa', label: '🏡 CASA' },
        { slug: 'blanco', label: '⚪ BLANCO' },
        { slug: 'verde', label: '🟢 VERDE (JARDÍN)' }
      ],
      phraseDistractors: [{ slug: 'enojado', label: '😠 ENOJADO' }],
      practiceSlug: 'rojo'
    },
    familia: {
      showcaseSlugs: ['familia', 'mama', 'papa', 'hermano', 'hijo', 'abuelo'],
      quizSign: 'familia',
      quizOptions: ['Familia', 'Mamá', 'Papá', 'Hermano / Hermana'],
      phraseGoal: 'Presentar con cariño a tu familia en orden LSC: "Mi familia feliz":',
      phraseOrder: [
        { slug: 'familia', label: '👨‍👩‍👧‍👦 FAMILIA' },
        { slug: 'mama', label: '👩 MAMÁ' },
        { slug: 'feliz', label: '😄 FELIZ' }
      ],
      phraseDistractors: [{ slug: 'triste', label: '😢 TRISTE' }],
      practiceSlug: 'familia'
    },
    emociones: {
      showcaseSlugs: ['feliz', 'triste', 'enojado', 'amor', 'sorpresa'],
      quizSign: 'feliz',
      quizOptions: ['Feliz / Alegre', 'Triste', 'Enojado / Bravo', 'Sorpresa'],
      phraseGoal: 'Expresar cariño en LSC combinando emoción + familia:',
      phraseOrder: [
        { slug: 'amor', label: '❤️ AMAR / QUERER' },
        { slug: 'familia', label: '👨‍👩‍👧‍👦 FAMILIA' },
        { slug: 'feliz', label: '😄 FELIZ' }
      ],
      phraseDistractors: [{ slug: 'enojado', label: '😠 ENOJADO' }],
      practiceSlug: 'feliz'
    },
    cotidiana: {
      showcaseSlugs: ['casa', 'aprender', 'ayudar', 'comer', 'agua', 'escuela'],
      quizSign: 'ayudar',
      quizOptions: ['Ayudar / Ayuda', 'Casa / Hogar', 'Comer', 'Agua'],
      phraseGoal: 'Armar una frase cotidiana real en LSC: "Por favor, ayúdame a aprender":',
      phraseOrder: [
        { slug: 'por_favor', label: '🤲 POR FAVOR' },
        { slug: 'ayudar', label: '🤝 AYUDAR' },
        { slug: 'aprender', label: '📚 APRENDER' }
      ],
      phraseDistractors: [{ slug: 'adios', label: '🙋 ADIÓS' }],
      practiceSlug: 'aprender'
    }
  };

  function resolveLessonKey(leccionId, vista, titulo) {
    const v = (vista || '').toLowerCase();
    const t = (titulo || '').toLowerCase();
    if (v.includes('numero') || t.includes('número') || t.includes('numero') || leccionId === 2) return 'numeros';
    if (v.includes('color') || t.includes('color') || leccionId === 3) return 'colores';
    if (v.includes('familia') || t.includes('familia') || leccionId === 4) return 'familia';
    if (v.includes('emocion') || t.includes('emoci') || leccionId === 5) return 'emociones';
    if (v.includes('cotidiana') || t.includes('cotidiana') || t.includes('frase') || leccionId === 6) return 'cotidiana';
    return 'saludos';
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CONSTRUCTOR DE ETAPAS DESDE EL ESTUDIO DEL EDITOR (configJson)
  // ══════════════════════════════════════════════════════════════════════════
  function buildCustomLessonData(customCfg, fallbackTitle) {
    const titulo = customCfg.titulo || fallbackTitle || 'Lección Interactiva LSC';
    const senas = Array.isArray(customCfg.senas) ? customCfg.senas.filter(s => s && s.titulo) : [];
    const preguntas = Array.isArray(customCfg.preguntas) ? customCfg.preguntas.filter(p => p && p.enunciado) : [];
    const parejas = Array.isArray(customCfg.parejasMemoria) ? customCfg.parejasMemoria.filter(p => p && p.a && p.b) : [];
    const frase = customCfg.frase || {};
    const stages = [];

    // 1. Videoteca de señas de la lección
    if (senas.length > 0 || customCfg.videoPrincipal) {
      const lista = senas.length > 0 ? senas : [{
        titulo: titulo,
        icono: customCfg.icono || '🤟',
        videoUrl: customCfg.videoPrincipal || '',
        movimiento: customCfg.descripcion || 'Observa cuidadosamente el movimiento de manos en el video.',
        expresion: 'Mantén contacto visual y expresión facial natural en LSC.',
        fraseLSC: titulo.toUpperCase()
      }];
      stages.push({
        type: 'custom_video_showcase',
        badge: '🎬 Formato 1 · Señas y Videos LSC de la Lección',
        title: 'Explora cada seña en video real (con cámara lenta 0.5x)',
        subtitle: 'Revisa todas las señas de esta lección antes de pasar a los retos interactivos.',
        miliMsg: '¡Activa la cámara lenta 0.5x para ver cada detalle de las manos y la expresión facial!',
        senas: lista
      });
    }

    // 2. Reto de Video / Cine Señas & Preguntas personalizadas del Editor
    preguntas.forEach((preg, idx) => {
      const opts = Array.isArray(preg.opciones) ? preg.opciones.filter(Boolean) : [];
      if (opts.length >= 2) {
        const correctIdx = Number(preg.correcta || 0);
        stages.push({
          type: 'custom_quiz',
          badge: `🎯 Reto ${idx + 1} · Cine Señas & Quiz LSC`,
          title: preg.enunciado,
          subtitle: preg.videoUrl ? 'Observa el video en LSC y selecciona la respuesta correcta.' : 'Selecciona la respuesta correcta en Lengua de Señas Colombiana.',
          miliMsg: '¡Piensa en el movimiento y la expresión facial para acertar!',
          videoUrl: preg.videoUrl || '',
          options: opts.map((txt, oi) => ({
            icon: ['🤟', '✨', '🎯', '🌟'][oi % 4],
            text: txt,
            correct: oi === correctIdx
          }))
        });
      }
    });

    // 3. Constructor de Frase Natural LSC (estilo Arma la Frase)
    const ordenFrase = Array.isArray(frase.orden) ? frase.orden.filter(Boolean) : [];
    if (ordenFrase.length >= 2) {
      stages.push({
        type: 'custom_phrase',
        badge: '💬 Arma la Frase Natural en LSC',
        title: frase.objetivo || 'Construye la oración en orden visual LSC',
        subtitle: 'Haz clic en las señas en el orden correcto para formar la frase natural en LSC.',
        miliMsg: 'En LSC la estructura es visual y directa. ¡Arma la frase paso a paso!',
        orden: ordenFrase,
        distractores: Array.isArray(frase.distractores) ? frase.distractores.filter(Boolean) : []
      });
    }

    // 4. Emparejar Seña y Descripción (si hay al menos 3 parejas o 3 señas)
    const matchPairs = parejas.length >= 3
      ? parejas.slice(0, 4).map(p => ({ left: p.a, right: p.b }))
      : senas.slice(0, 4).map(s => ({
          left: (s.icono || '🤟') + ' ' + s.titulo,
          right: s.movimiento || s.fraseLSC || ('Seña de ' + s.titulo)
        }));
    if (matchPairs.length >= 2) {
      stages.push({
        type: 'matching',
        badge: '🔗 Emparejamiento LSC',
        title: 'Conecta cada seña con su movimiento o significado',
        subtitle: 'Selecciona una tarjeta a la izquierda y su pareja correspondiente a la derecha.',
        miliMsg: '¡Relaciona cada seña con su descripción para reforzar tu memoria visual!',
        pairs: matchPairs
      });
    }

    // 5. Memorama Visual LSC
    const memPairs = parejas.length >= 2
      ? parejas.slice(0, 4)
      : senas.slice(0, 4).map(s => ({ a: (s.icono || '🤟') + ' ' + s.titulo, b: s.fraseLSC || s.titulo }));
    if (memPairs.length >= 2) {
      stages.push({
        type: 'memory',
        badge: '🃏 Memorama Visual LSC',
        title: 'Encuentra todas las parejas de esta lección',
        subtitle: 'Voltea dos cartas por turno hasta descubrir todos los pares.',
        miliMsg: '¡Excelente ejercicio estilo Memorama LSC!',
        pairs: memPairs
      });
    }

    if (stages.length === 0) return null;
    return { titulo, stages };
  }

  // ══════════════════════════════════════════════════════════════════════════
  // MOTOR DE RENDERIZADO DE LA LECCIÓN
  // ══════════════════════════════════════════════════════════════════════════
  window.initHandAppInteractiveLesson = function (config) {
    const leccionId = Number(config.leccionId || 1);
    const key = resolveLessonKey(leccionId, config.vista, config.titulo);
    const customLessonData = config.customConfig ? buildCustomLessonData(config.customConfig, config.titulo) : null;
    const lessonData = customLessonData || CURRICULUM[key] || CURRICULUM['saludos'];
    const stages = lessonData.stages;

    let currentIdx = 0;
    let xp = 0;
    let streak = 0;
    let earnedPoints = 0;
    let wrongAttempts = 0;
    let activeStream = null;
    let camInterval = null;

    const stageHost = document.getElementById('li-stage-host');
    const progressFill = document.getElementById('li-progress-fill');
    const progressPct = document.getElementById('li-progress-pct');
    const formatBadge = document.getElementById('li-format-badge');
    const stepDots = document.getElementById('li-step-dots');
    const streakEl = document.getElementById('li-streak-val');
    const xpEl = document.getElementById('li-xp-val');
    const soundBtn = document.getElementById('li-sound-btn');

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
        soundBtn.title = soundEnabled ? 'Sonido activado' : 'Sonido silenciado';
      });
    }

    function stopCameraIfActive() {
      if (camInterval) {
        clearInterval(camInterval);
        camInterval = null;
      }
      if (activeStream) {
        activeStream.getTracks().forEach(t => t.stop());
        activeStream = null;
      }
    }

    function updateHUD() {
      if (streakEl) streakEl.textContent = streak;
      if (xpEl) xpEl.textContent = xp + ' XP';
      const pct = Math.round((currentIdx / stages.length) * 100);
      if (progressFill) progressFill.style.width = pct + '%';
      if (progressPct) progressPct.textContent = 'Actividad ' + Math.min(currentIdx + 1, stages.length) + ' de ' + stages.length + ' · ' + pct + '%';

      if (stepDots) {
        stepDots.innerHTML = stages.map((_, idx) => {
          let cls = 'li-step-dot';
          if (idx < currentIdx) cls += ' done';
          else if (idx === currentIdx) cls += ' current';
          return '<span class="' + cls + '"></span>';
        }).join('');
      }
    }

    function addReward(points, good) {
      if (good) {
        streak++;
        xp += points + (streak > 1 ? 5 : 0);
        earnedPoints++;
        playTone('good');
      } else {
        streak = 0;
        wrongAttempts++;
        playTone('bad');
      }
      updateHUD();
    }

    function animateMascots(mode, customText) {
      const bubble = document.getElementById('li-coach-text');
      if (bubble && customText) {
        bubble.innerHTML = customText;
      }
      if (window.HandAppMascots3D) {
        if (mode === 'good') {
          window.HandAppMascots3D.setMood('happy', 3200);
          window.HandAppMascots3D.sayBubble('mili', null, 2600);
          window.HandAppMascots3D.sayBubble('lulu', null, 2600);
        } else {
          window.HandAppMascots3D.setMood('sad', 3400);
          window.HandAppMascots3D.sayBubble('mili', null, 2400);
          window.HandAppMascots3D.sayBubble('lulu', null, 2400);
        }
      }
    }

    function nextStage() {
      stopCameraIfActive();
      currentIdx++;
      if (currentIdx < stages.length) {
        renderStage(currentIdx);
      } else {
        renderCompletion();
      }
    }

    // ------------------------------------------------------------------------
    // RENDERIZADOR PRINCIPAL POR FORMATO
    // ------------------------------------------------------------------------
    function renderStage(idx) {
      stopCameraIfActive();
      const st = stages[idx];
      updateHUD();
      if (formatBadge) formatBadge.textContent = st.badge;

      let html = `
        <div class="li-coach-bar">
          <div class="li-coach-avatars">
            <div class="li-m3d-slot seal-wrap" data-mascot3d="mili" aria-label="Mili 3D"></div>
            <div class="li-m3d-slot duck-wrap" data-mascot3d="lulu" aria-label="Lulú 3D"></div>
          </div>
          <div class="li-coach-bubble" id="li-coach-text">
            <strong>Mili y Lulú:</strong> ${st.miliMsg}
          </div>
        </div>
        <div class="li-stage-header">
          <h2 class="li-stage-title">${st.title}</h2>
          <p class="li-stage-subtitle">${st.subtitle}</p>
        </div>
        <div id="li-interactive-body"></div>
        <div class="li-feedback" id="li-feedback"></div>
        <div class="li-actions-row">
          <button type="button" class="li-btn li-btn-primary" id="li-next-btn" disabled>
            Continuar →
          </button>
        </div>
      `;
      stageHost.innerHTML = html;

      if (window.HandAppMascots3D) {
        if (typeof window.HandAppMascots3D.mountIn === 'function') {
          window.HandAppMascots3D.mountIn(stageHost);
        } else {
          window.HandAppMascots3D.refresh();
        }
        // Al iniciar etapa: Mili mueve la boca explicando y Lulú mueve sus manitos saludando
        if (typeof window.HandAppMascots3D.sayBubble === 'function') {
          window.HandAppMascots3D.sayBubble('mili', null, 2800);
          window.HandAppMascots3D.sayBubble('lulu', null, 2800);
        }
      }

      const body = document.getElementById('li-interactive-body');
      const fb = document.getElementById('li-feedback');
      const nextBtn = document.getElementById('li-next-btn');
      nextBtn.addEventListener('click', nextStage);

      function unlockNext(msg, isGood) {
        fb.className = 'li-feedback show ' + (isGood !== false ? 'good' : 'bad');
        fb.innerHTML = `<span>${isGood !== false ? '✅' : '💡'}</span><span>${msg}</span>`;
        nextBtn.disabled = false;
        nextBtn.focus();
      }

      if (st.type === 'custom_video_showcase') renderCustomVideoShowcase(st, body, unlockNext);
      else if (st.type === 'custom_quiz') renderCustomQuiz(st, body, unlockNext);
      else if (st.type === 'custom_phrase') renderCustomPhrase(st, body, unlockNext);
      else if (st.type === 'flashcards') renderVideoShowcase(st, body, unlockNext, key);
      else if (st.type === 'spelling') renderVideoRecognitionQuiz(st, body, unlockNext, key);
      else if (st.type === 'matching') renderMatching(st, body, unlockNext);
      else if (st.type === 'sequence') renderSequence(st, body, unlockNext);
      else if (st.type === 'decoder') renderNaturalPhraseBuilder(st, body, unlockNext, key);
      else if (st.type === 'memory') renderMemory(st, body, unlockNext);
      else if (st.type === 'camera_practice') renderCameraPractice(st, body, unlockNext, key);
      else if (st.type === 'scenario_quiz') renderScenarioQuiz(st, body, unlockNext);
    }

    // ── RENDERIZADORES DEL ESTUDIO DEL EDITOR (VIDEOS REALES, QUIZ Y FRASES) ──
    function renderCustomVideoShowcase(st, body, unlockNext) {
      const senas = st.senas || [];
      const seen = new Set();
      let activeIdx = 0;

      function draw() {
        const cur = senas[activeIdx] || senas[0];
        seen.add(activeIdx);
        const videoHtml = cur.videoUrl
          ? `<div style="position:relative;border-radius:18px;overflow:hidden;background:#0f111c;border:2px solid rgba(46,221,207,0.45);max-width:540px;margin:0 auto 14px;">
               <video id="custom-lesson-vid" src="${cur.videoUrl}" autoplay loop muted playsinline controls style="width:100%;max-height:300px;object-fit:contain;display:block;background:#090b12;"></video>
               <div style="display:flex;justify-content:center;gap:8px;padding:8px;background:rgba(15,17,28,0.92);">
                 <button type="button" class="li-btn li-btn-secondary" id="btn-slow-05" style="padding:4px 12px;font-size:0.78rem;">🐢 Cámara lenta 0.5x</button>
                 <button type="button" class="li-btn li-btn-secondary" id="btn-slow-10" style="padding:4px 12px;font-size:0.78rem;">▶ Normal 1.0x</button>
               </div>
             </div>`
          : `<div style="padding:26px;border-radius:18px;background:linear-gradient(135deg,rgba(99,102,241,0.14),rgba(46,221,207,0.16));border:2px dashed rgba(99,102,241,0.4);text-align:center;max-width:540px;margin:0 auto 14px;">
               <div style="font-size:3rem;margin-bottom:6px;">${cur.icono || '🤟'}</div>
               <div style="font-weight:800;font-size:1.1rem;">${cur.titulo}</div>
               <div style="font-size:0.8rem;opacity:0.8;margin-top:4px;">El editor aún no subió un video .mp4 para esta seña.</div>
             </div>`;

        body.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;justify-content:center;">
            ${senas.map((s, i) => `
              <button type="button" class="li-btn ${i === activeIdx ? 'li-btn-primary' : 'li-btn-secondary'}" data-ctab="${i}" style="padding:0.48rem 0.95rem;font-size:0.84rem;">
                <span>${s.icono || '🤟'}</span> <span>${s.titulo}</span> ${s.videoUrl ? '🎬' : ''} ${seen.has(i) ? '✓' : ''}
              </button>
            `).join('')}
          </div>
          ${videoHtml}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;">
            <div style="padding:14px 16px;border-radius:14px;background:rgba(99,102,241,0.10);border:1px solid rgba(99,102,241,0.28);">
              <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:#6366f1;margin-bottom:4px;">✋ Movimiento en LSC</div>
              <div style="font-size:0.88rem;line-height:1.45;">${cur.movimiento || 'Realiza el movimiento con claridad frente al pecho.'}</div>
            </div>
            <div style="padding:14px 16px;border-radius:14px;background:rgba(46,221,207,0.10);border:1px solid rgba(46,221,207,0.32);">
              <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:#0d9488;margin-bottom:4px;">😊 Expresión & Frase LSC</div>
              <div style="font-size:0.86rem;line-height:1.45;">${cur.expresion || 'Acompaña la seña con expresión facial natural.'}<br><strong>Ejemplo:</strong> <code>${cur.fraseLSC || cur.titulo.toUpperCase()}</code></div>
            </div>
          </div>
        `;

        const vid = document.getElementById('custom-lesson-vid');
        document.getElementById('btn-slow-05')?.addEventListener('click', () => { if (vid) vid.playbackRate = 0.5; });
        document.getElementById('btn-slow-10')?.addEventListener('click', () => { if (vid) vid.playbackRate = 1.0; });
        body.querySelectorAll('[data-ctab]').forEach(btn => {
          btn.addEventListener('click', () => { activeIdx = Number(btn.dataset.ctab); draw(); });
        });

        if (seen.size >= senas.length) {
          addReward(20, true);
          unlockNext('¡Excelente! Ya revisaste todas las señas y videos de esta lección. +20 XP', true);
        }
      }
      draw();
    }

    function renderCustomQuiz(st, body, unlockNext) {
      let answered = false;
      const vidHtml = st.videoUrl
        ? `<div style="max-width:460px;margin:0 auto 16px;border-radius:16px;overflow:hidden;border:2px solid rgba(46,221,207,0.45);background:#090b12;">
             <video src="${st.videoUrl}" autoplay loop muted playsinline controls style="width:100%;max-height:250px;object-fit:contain;display:block;"></video>
           </div>`
        : '';

      body.innerHTML = `
        ${vidHtml}
        <div class="quiz-options-grid">
          ${st.options.map((opt, idx) => `
            <button type="button" class="quiz-opt-card" data-idx="${idx}" data-correct="${opt.correct}">
              <span class="quiz-opt-icon">${opt.icon}</span>
              <span style="font-size:0.9rem;font-weight:700;line-height:1.4;">${opt.text}</span>
            </button>
          `).join('')}
        </div>
      `;

      const cards = body.querySelectorAll('.quiz-opt-card');
      cards.forEach(card => {
        card.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const ok = card.dataset.correct === 'true';
          cards.forEach(c => {
            c.classList.add('disabled');
            if (c.dataset.correct === 'true') c.classList.add('correct');
          });
          if (ok) {
            card.classList.add('correct');
            addReward(20, true);
            animateMascots('good', '<strong>¡Acertaste!</strong> Gran observación visual en LSC.');
            unlockNext('¡Respuesta correcta! +20 XP', true);
          } else {
            card.classList.add('wrong');
            addReward(0, false);
            animateMascots('bad', '<strong>¡Casi!</strong> Fíjate en la respuesta correcta marcada en verde.');
            unlockNext('Revisa la opción correcta y continúa.', false);
          }
        });
      });
    }

    function renderCustomPhrase(st, body, unlockNext) {
      const target = st.orden || [];
      const bank = [...target, ...(st.distractores || [])].sort(() => Math.random() - 0.5);
      let chosen = [];

      function draw() {
        body.innerHTML = `
          <div style="min-height:66px;padding:14px;border-radius:16px;background:rgba(99,102,241,0.10);border:2px dashed rgba(99,102,241,0.38);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin-bottom:16px;">
            ${chosen.length === 0
              ? '<span style="opacity:0.7;font-size:0.86rem;">Haz clic abajo en las señas en orden para construir tu frase LSC...</span>'
              : chosen.map((w, i) => `<button type="button" class="li-btn li-btn-primary" data-rem="${i}" style="padding:7px 13px;font-size:0.86rem;">${w} ×</button>`).join('')
            }
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-bottom:16px;">
            ${bank.map((w, i) => {
              const used = chosen.includes(w);
              return `<button type="button" class="li-btn li-btn-secondary" data-add="${i}" ${used ? 'disabled style="opacity:0.4;"' : ''} style="padding:8px 14px;font-size:0.88rem;">${w}</button>`;
            }).join('')}
          </div>
          <div style="text-align:center;">
            <button type="button" class="li-btn li-btn-primary" id="btn-check-cphrase" ${chosen.length < target.length ? 'disabled' : ''}>✅ Verificar Frase LSC</button>
          </div>
        `;

        body.querySelectorAll('[data-add]').forEach(b => {
          b.addEventListener('click', () => { chosen.push(bank[Number(b.dataset.add)]); draw(); });
        });
        body.querySelectorAll('[data-rem]').forEach(b => {
          b.addEventListener('click', () => { chosen.splice(Number(b.dataset.rem), 1); draw(); });
        });
        document.getElementById('btn-check-cphrase')?.addEventListener('click', () => {
          const ok = chosen.length === target.length && target.every((w, i) => chosen[i] === w);
          if (ok) {
            addReward(25, true);
            animateMascots('good', '<strong>¡Frase perfecta!</strong> Dominas el orden natural en LSC.');
            unlockNext('¡Construiste la frase LSC correctamente! +25 XP', true);
          } else {
            addReward(0, false);
            chosen = [];
            animateMascots('bad', '<strong>Intenta de nuevo:</strong> Recuerda el orden lógico de la frase LSC.');
            draw();
          }
        });
      }
      draw();
    }

    // ── FORMATO 1: VIDEOTECA DE SEÑAS REALES EN LSC (CONECTADA A BIBLIOTECA DE SEÑAS) ──
    function renderVideoShowcase(st, body, unlockNext, lessonKey) {
      const pack = LESSON_LSC_PACKS[lessonKey] || LESSON_LSC_PACKS.saludos;
      const slugs = pack.showcaseSlugs;
      const seenSet = new Set();
      let activeIdx = 0;

      const badgeEl = document.getElementById('li-format-badge');
      if (badgeEl) badgeEl.textContent = '🎬 Formato 1 · Videos de Señas Reales (Biblioteca LSC)';

      function drawShowcase() {
        const hv = window.HandAppVideos;
        const signs = slugs.map((sl) => (hv ? hv.getSign(sl) : { slug: sl, titulo: sl, icon: '🤟', movimiento: '', expresion: '', fraseLSC: sl }));
        const current = signs[activeIdx];
        seenSet.add(current.slug);

        body.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;justify-content:center;">
            ${signs.map((s, i) => `
              <button type="button" class="li-btn ${i === activeIdx ? 'li-btn-primary' : 'li-btn-secondary'}" data-vtab="${i}"
                style="padding:0.48rem 0.95rem;font-size:0.84rem;display:inline-flex;align-items:center;gap:6px;">
                <span>${s.icon}</span>
                <span>${s.titulo}</span>
                ${s.hasVideo ? '<span style="font-size:0.68rem;background:rgba(46,221,207,0.22);padding:1px 6px;border-radius:99px;">🎬</span>' : ''}
                ${seenSet.has(s.slug) ? '<span>✓</span>' : ''}
              </button>
            `).join('')}
          </div>

          <div id="li-main-video-slot" style="margin-bottom:14px;"></div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-bottom:12px;">
            <div style="padding:14px 16px;border-radius:14px;background:rgba(99,102,241,0.10);border:1px solid rgba(99,102,241,0.28);">
              <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:#6366f1;margin-bottom:4px;">✋ Movimiento Natural en LSC</div>
              <div style="font-size:0.88rem;line-height:1.45;">${current.movimiento}</div>
            </div>
            <div style="padding:14px 16px;border-radius:14px;background:rgba(46,221,207,0.10);border:1px solid rgba(46,221,207,0.32);">
              <div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:#0d9488;margin-bottom:4px;">😊 Expresión Facial & Ejemplo LSC</div>
              <div style="font-size:0.86rem;line-height:1.45;">${current.expresion}<br><strong>Frase LSC:</strong> <code>${current.fraseLSC}</code></div>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <button type="button" class="li-btn li-btn-secondary" id="li-speak-sign-btn" style="padding:0.45rem 0.95rem;font-size:0.82rem;">
              🔊 Escuchar «${current.titulo}»
            </button>
            <a href="/biblioteca" target="_blank" style="font-size:0.8rem;font-weight:700;color:#0d9488;text-decoration:none;">
              📚 Abrir Biblioteca de Señas completa →
            </a>
          </div>
        `;

        const slot = document.getElementById('li-main-video-slot');
        if (hv && slot) {
          hv.renderVideoSlot(slot, current.slug, { allowUpload: true, showGuideBelow: false });
        }

        const spBtn = document.getElementById('li-speak-sign-btn');
        if (spBtn) spBtn.addEventListener('click', () => speakText(current.titulo));

        body.querySelectorAll('[data-vtab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            playTone('flip');
            activeIdx = Number(btn.dataset.vtab);
            drawShowcase();
          });
        });

        const needed = Math.min(3, slugs.length);
        if (seenSet.size >= needed && document.getElementById('li-next-btn').disabled) {
          addReward(15, true);
          animateMascots('good', '<strong>¡Excelente!</strong> Ya observaste las señas reales en LSC (movimiento + expresión facial). ¡Listo para practicar!');
          unlockNext('¡Exploraste las señas en video de esta lección! +15 XP ganados.', true);
        }
      }

      if (window.HandAppVideos) {
        window.HandAppVideos.ready().then(drawShowcase);
      } else {
        drawShowcase();
      }
    }

    // ── FORMATO 2: RECONOCE LA SEÑA REAL EN VIDEO (SIN DEPENDENCIA DE DELETREO) ──
    function renderVideoRecognitionQuiz(st, body, unlockNext, lessonKey) {
      const pack = LESSON_LSC_PACKS[lessonKey] || LESSON_LSC_PACKS.saludos;
      let answered = false;

      const badgeEl = document.getElementById('li-format-badge');
      if (badgeEl) badgeEl.textContent = '🎬 Formato 2 · Reconoce la Seña en Video LSC';
      const titleEl = document.querySelector('.li-stage-title');
      if (titleEl) titleEl.textContent = 'Observa la seña real en LSC y elige su significado';
      const subEl = document.querySelector('.li-stage-subtitle');
      if (subEl) subEl.textContent = 'En la Lengua de Señas Colombiana nos comunicamos con señas completas (no deletreando todo). Observa el video/movimiento y responde.';

      const options = [...pack.quizOptions].sort(() => Math.random() - 0.5);
      const correctSign = window.HandAppVideos ? window.HandAppVideos.getSign(pack.quizSign) : { slug: pack.quizSign, titulo: pack.quizOptions[0], movimiento: '' };

      function drawQuiz() {
        body.innerHTML = `
          <div id="li-quiz-video-slot" style="margin-bottom:16px;"></div>
          <div class="quiz-options-grid">
            ${options.map((opt) => `
              <button type="button" class="quiz-opt-card" data-opt="${opt}">
                <span class="quiz-opt-icon">🤟</span>
                <span style="font-size:0.95rem;font-weight:700;">${opt}</span>
              </button>
            `).join('')}
          </div>
          <details style="margin-top:14px;padding:10px 14px;border-radius:12px;background:rgba(99,102,241,0.08);border:1px dashed rgba(99,102,241,0.3);font-size:0.8rem;">
            <summary style="cursor:pointer;font-weight:700;color:#6366f1;">🔤 Dato lingüístico: ¿Por qué no deletreamos todas las palabras en LSC?</summary>
            <p style="margin-top:6px;line-height:1.45;opacity:0.9;">
              La LSC tiene señas propias completas con configuración manual, ubicación, movimiento y expresión facial. El abecedario dactilológico se usa principalmente para nombres propios, lugares específicos o palabras técnicas sin seña asignada.
            </p>
          </details>
        `;

        const slot = document.getElementById('li-quiz-video-slot');
        if (window.HandAppVideos && slot) {
          window.HandAppVideos.renderVideoSlot(slot, pack.quizSign, {
            compact: true,
            hideLabel: true,
            allowUpload: true,
            showGuideBelow: true
          });
        }

        const cards = body.querySelectorAll('.quiz-opt-card');
        cards.forEach((card) => {
          card.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const chosen = card.dataset.opt;
            const isCorrect = chosen.toLowerCase() === pack.quizOptions[0].toLowerCase();
            cards.forEach((c) => {
              c.classList.add('disabled');
              if (c.dataset.opt.toLowerCase() === pack.quizOptions[0].toLowerCase()) c.classList.add('correct');
            });

            if (isCorrect) {
              card.classList.add('correct');
              addReward(20, true);
              speakText(pack.quizOptions[0]);
              animateMascots('good', `<strong>¡Seña reconocida!</strong> Identificaste <strong>${pack.quizOptions[0]}</strong> por su movimiento real en LSC.`);
              unlockNext(`¡Correcto! Esa seña corresponde a "${pack.quizOptions[0]}". +20 XP`, true);
            } else {
              card.classList.add('wrong');
              addReward(0, false);
              animateMascots('bad', `<strong>Casi:</strong> La seña correcta era <strong>${pack.quizOptions[0]}</strong>. Revisa el movimiento arriba.`);
              unlockNext(`La respuesta correcta era "${pack.quizOptions[0]}". ¡Sigamos practicando!`, false);
            }
          });
        });
      }

      if (window.HandAppVideos) {
        window.HandAppVideos.ready().then(drawQuiz);
      } else {
        drawQuiz();
      }
    }

    // ── FORMATO 1 (LEGACY CONSERVADO POR COMPATIBILIDAD) ──
    function renderFlashcards(st, body, unlockNext) {
      const seenSet = new Set();
      body.innerHTML = `
        <div class="fc-grid">
          ${st.cards.map((c, i) => `
            <div class="fc-card" data-idx="${i}">
              <div class="fc-inner">
                <div class="fc-front">
                  <span class="fc-hint-pill">${c.hint}</span>
                  <div class="fc-visual-box">${c.icon}</div>
                  <div class="fc-word">${c.word}</div>
                  <span style="font-size:0.75rem;color:var(--li-muted);font-weight:700;">🔄 Haz clic para girar en 3D</span>
                </div>
                <div class="fc-back">
                  <span class="fc-back-title">¿Cómo se hace en LSC?</span>
                  <p class="fc-back-desc">${c.how}</p>
                  <div class="fc-back-tip">💡 ${c.tip}</div>
                  <button type="button" class="fc-speak-btn" data-speak="${c.word}">🔊 Escuchar "${c.word}"</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      body.querySelectorAll('.fc-speak-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          speakText(btn.dataset.speak);
        });
      });

      body.querySelectorAll('.fc-card').forEach(card => {
        card.addEventListener('click', () => {
          playTone('flip');
          card.classList.toggle('flipped');
          card.classList.add('seen');
          const idx = card.dataset.idx;
          seenSet.add(idx);
          speakText(st.cards[idx].word);

          if (seenSet.size === st.cards.length && document.getElementById('li-next-btn').disabled) {
            addReward(15, true);
            animateMascots('good', '<strong>¡Genial!</strong> Ya exploraste todas las tarjetas 3D de esta sección. ¡Pasemos al siguiente formato!');
            unlockNext('¡Has explorado todas las tarjetas 3D! +15 XP ganados.', true);
          }
        });
      });
    }

    // ── FORMATO 2: DELETREO DACTILOLÓGICO CON FOTOS REALES LSC ──
    function renderSpelling(st, body, unlockNext) {
      const targetLetters = st.word.toUpperCase().split('');
      const allLetters = [...targetLetters, ...(st.distractors || [])];
      const pool = allLetters.map((letter, idx) => ({ id: 't' + idx, letter }))
                             .sort(() => Math.random() - 0.5);
      let placed = [];
      let showHints = true;
      let completed = false;

      function redraw() {
        body.innerHTML = `
          <div class="sp-target-banner">
            <div>
              <span style="font-size:0.75rem;font-weight:800;color:var(--li-muted);text-transform:uppercase;">Palabra a deletrear en LSC:</span>
              <div class="sp-target-word">${st.word}</div>
            </div>
            <div style="display:flex;gap:0.5rem;">
              <button type="button" class="li-btn li-btn-secondary" id="sp-toggle-hint" style="padding:0.45rem 0.85rem;font-size:0.78rem;">
                ${showHints ? '🙈 Ocultar pistas de letra' : '👁️ Mostrar pistas de letra'}
              </button>
              <button type="button" class="li-btn li-btn-secondary" id="sp-clear-btn" style="padding:0.45rem 0.85rem;font-size:0.78rem;">
                🔄 Reiniciar
              </button>
            </div>
          </div>

          <div class="sp-slots-row">
            ${targetLetters.map((_, i) => {
              const item = placed[i];
              if (item) {
                return `
                  <div class="sp-slot filled" data-slot="${i}" title="Haz clic para quitar">
                    <img src="${getLetterImg(item.letter)}" alt="Seña ${item.letter}">
                    <span class="sp-slot-letter">${item.letter}</span>
                  </div>
                `;
              }
              return `
                <div class="sp-slot" data-slot="${i}">
                  <span style="font-size:0.78rem;color:var(--li-muted);font-weight:800;">Letra #${i + 1}</span>
                </div>
              `;
            }).join('')}
          </div>

          <p style="text-align:center;font-size:0.82rem;color:var(--li-muted);margin-bottom:0.7rem;font-weight:600;">
            👇 Haz clic en las señas del abecedario LSC para colocarlas en orden:
          </p>
          <div class="sp-bank-grid">
            ${pool.map(item => {
              const isUsed = placed.some(p => p.id === item.id);
              return `
                <div class="sp-tile ${isUsed ? 'used' : ''}" data-id="${item.id}">
                  <img src="${getLetterImg(item.letter)}" alt="Seña LSC">
                  <span class="sp-tile-label ${showHints ? '' : 'hidden-hint'}">${showHints ? 'Seña ' + item.letter : '¿Letra?'}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;

        document.getElementById('sp-toggle-hint').addEventListener('click', () => {
          showHints = !showHints;
          redraw();
        });

        document.getElementById('sp-clear-btn').addEventListener('click', () => {
          if (completed) return;
          placed = [];
          redraw();
        });

        body.querySelectorAll('.sp-slot.filled').forEach(slot => {
          slot.addEventListener('click', () => {
            if (completed) return;
            const sIdx = Number(slot.dataset.slot);
            placed.splice(sIdx, 1);
            playTone('flip');
            redraw();
          });
        });

        body.querySelectorAll('.sp-tile:not(.used)').forEach(tile => {
          tile.addEventListener('click', () => {
            if (completed || placed.length >= targetLetters.length) return;
            const item = pool.find(p => p.id === tile.dataset.id);
            placed.push(item);
            playTone('flip');
            redraw();

            if (placed.length === targetLetters.length) {
              const formed = placed.map(p => p.letter).join('');
              if (formed === st.word.toUpperCase()) {
                completed = true;
                addReward(20, true);
                speakText(st.word);
                animateMascots('good', `<strong>¡Deletreo perfecto!</strong> Formaste <strong>${st.word}</strong> correctamente en Lengua de Señas Colombiana.`);
                unlockNext(`¡Excelente! Deletreaste "${st.word}" correctamente en LSC. +20 XP`, true);
              } else {
                addReward(0, false);
                animateMascots('bad', `<strong>¡Casi!</strong> Formaste "${formed}". Haz clic en las casillas o en "Reiniciar" para corregir el orden.`);
                const fb = document.getElementById('li-feedback');
                fb.className = 'li-feedback show bad';
                fb.innerHTML = `<span>❌</span><span>Orden incorrecto ("${formed}"). Haz clic en "Reiniciar" e inténtalo de nuevo.</span>`;
              }
            }
          });
        });
      }

      redraw();
    }

    // ── FORMATO 3: EMPAREJAMIENTO INTERACTIVO ──
    function renderMatching(st, body, unlockNext) {
      const leftItems = st.pairs.map((p, i) => ({ id: i, text: p.left }));
      const rightItems = st.pairs.map((p, i) => ({ id: i, text: p.right })).sort(() => Math.random() - 0.5);
      let selectedLeft = null;
      let matchedIds = new Set();

      function redraw() {
        body.innerHTML = `
          <div class="mp-board">
            <div class="mp-col">
              <span class="mp-col-title">1. Selecciona el concepto / seña</span>
              ${leftItems.map(item => `
                <button type="button" class="mp-item ${matchedIds.has(item.id) ? 'matched' : ''} ${selectedLeft === item.id ? 'selected' : ''}" data-left="${item.id}">
                  <span>${matchedIds.has(item.id) ? '✅' : '🤟'}</span>
                  <span>${item.text}</span>
                </button>
              `).join('')}
            </div>
            <div class="mp-col">
              <span class="mp-col-title">2. Conéctalo con su ejecución en LSC</span>
              ${rightItems.map(item => `
                <button type="button" class="mp-item ${matchedIds.has(item.id) ? 'matched' : ''}" data-right="${item.id}">
                  <span>${matchedIds.has(item.id) ? '🔗' : '👉'}</span>
                  <span>${item.text}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `;

        body.querySelectorAll('[data-left]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = Number(btn.dataset.left);
            if (matchedIds.has(id)) return;
            selectedLeft = id;
            playTone('flip');
            redraw();
          });
        });

        body.querySelectorAll('[data-right]').forEach(btn => {
          btn.addEventListener('click', () => {
            const rId = Number(btn.dataset.right);
            if (matchedIds.has(rId)) return;
            if (selectedLeft === null) {
              animateMascots('bad', '<strong>Tip de Mili:</strong> Primero selecciona una tarjeta de la columna izquierda y luego su pareja en la derecha.');
              return;
            }
            if (selectedLeft === rId) {
              matchedIds.add(rId);
              selectedLeft = null;
              playTone('good');
              redraw();
              if (matchedIds.size === st.pairs.length) {
                addReward(20, true);
                animateMascots('good', '<strong>¡Conexión total!</strong> Emparejaste las 4 señas sin problemas.');
                unlockNext('¡Emparejaste correctamente todas las señas con su movimiento! +20 XP', true);
              }
            } else {
              btn.classList.add('wrong-flash');
              playTone('bad');
              animateMascots('bad', '<strong>¡Ups!</strong> Esa descripción corresponde a otra seña. ¡Prueba con otra!');
              setTimeout(() => btn.classList.remove('wrong-flash'), 450);
            }
          });
        });
      }

      redraw();
    }

    // ── FORMATO 4: ORDENAR SECUENCIA DE MOVIMIENTO LSC ──
    function renderSequence(st, body, unlockNext) {
      const options = st.steps.map((text, idx) => ({ correctOrder: idx, text }))
                              .sort(() => Math.random() - 0.5);
      let chosen = [];
      let done = false;

      function redraw() {
        body.innerHTML = `
          <div class="seq-slots">
            ${st.steps.map((_, idx) => {
              const item = chosen[idx];
              return `
                <div class="seq-slot ${item ? 'filled' : ''}" data-slot="${idx}">
                  <span class="seq-step-num">${idx + 1}</span>
                  <span style="font-size:0.88rem;font-weight:600;color:${item ? 'var(--li-text)' : 'var(--li-muted)'};">
                    ${item ? item.text : 'Haz clic abajo en el paso #' + (idx + 1) + ' de la seña...'}
                  </span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="seq-options">
            ${options.map((opt, i) => {
              const used = chosen.includes(opt);
              return `
                <button type="button" class="seq-option-btn ${used ? 'used' : ''}" data-opt="${i}">
                  ✋ ${opt.text}
                </button>
              `;
            }).join('')}
          </div>
        `;

        body.querySelectorAll('.seq-slot.filled').forEach(slot => {
          slot.addEventListener('click', () => {
            if (done) return;
            chosen.splice(Number(slot.dataset.slot), 1);
            playTone('flip');
            redraw();
          });
        });

        body.querySelectorAll('.seq-option-btn:not(.used)').forEach(btn => {
          btn.addEventListener('click', () => {
            if (done || chosen.length >= st.steps.length) return;
            chosen.push(options[Number(btn.dataset.opt)]);
            playTone('flip');
            redraw();

            if (chosen.length === st.steps.length) {
              const ok = chosen.every((item, idx) => item.correctOrder === idx);
              if (ok) {
                done = true;
                addReward(20, true);
                animateMascots('good', '<strong>¡Secuencia exacta!</strong> Así se ejecuta el movimiento paso a paso en LSC.');
                unlockNext('¡Ordenaste los 3 pasos del movimiento en LSC perfectamente! +20 XP', true);
              } else {
                addReward(0, false);
                animateMascots('bad', '<strong>Orden invertido:</strong> Haz clic sobre los pasos de arriba para reordenarlos.');
                const fb = document.getElementById('li-feedback');
                fb.className = 'li-feedback show bad';
                fb.innerHTML = '<span>🔄</span><span>Algunos pasos están desordenados. Haz clic en los pasos colocados arriba para corregirlos.</span>';
              }
            }
          });
        });
      }

      redraw();
    }

    // ── FORMATO 5: CONSTRUCTOR DE FRASES NATURALES EN LSC (CON PREVIEW DE VIDEO) ──
    function renderNaturalPhraseBuilder(st, body, unlockNext, lessonKey) {
      const pack = LESSON_LSC_PACKS[lessonKey] || LESSON_LSC_PACKS.saludos;
      const target = pack.phraseOrder;
      const pool = [...target, ...(pack.phraseDistractors || [])].sort(() => Math.random() - 0.5);
      let placed = [];
      let previewSlug = target[0].slug;
      let done = false;

      const badgeEl = document.getElementById('li-format-badge');
      if (badgeEl) badgeEl.textContent = '💬 Formato 5 · Constructor de Frases Naturales LSC';
      const titleEl = document.querySelector('.li-stage-title');
      if (titleEl) titleEl.textContent = 'Arma una frase real en Lengua de Señas Colombiana';
      const subEl = document.querySelector('.li-stage-subtitle');
      if (subEl) subEl.textContent = pack.phraseGoal;

      function redraw() {
        body.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;align-items:start;">
            <div>
              <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:#6366f1;margin-bottom:8px;">
                1. Tu frase en LSC (haz clic en una ficha para quitarla):
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;min-height:58px;padding:12px;border-radius:14px;border:2px dashed rgba(46,221,207,0.55);background:rgba(46,221,207,0.08);margin-bottom:14px;">
                ${placed.length ? placed.map((item, i) => `
                  <button type="button" class="li-btn li-btn-primary" data-remove="${i}" style="padding:0.45rem 0.9rem;font-size:0.84rem;">
                    ${i + 1}. ${item.label} ✕
                  </button>
                `).join('') : '<span style="font-size:0.82rem;opacity:0.7;">Selecciona las señas de abajo en el orden natural de la frase...</span>'}
              </div>

              <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:#0d9488;margin-bottom:8px;">
                2. Banco de Señas (clic para agregar y ver su video):
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${pool.map((item, idx) => {
                  const used = placed.some((p) => p.slug === item.slug);
                  return `
                    <button type="button" class="li-btn li-btn-secondary" data-pick="${idx}" ${used ? 'disabled style="opacity:0.45;"' : ''} style="padding:0.55rem 1rem;font-size:0.86rem;">
                      ${item.label}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div>
              <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:#6366f1;margin-bottom:8px;">
                🎬 Vista previa de la seña seleccionada:
              </div>
              <div id="li-phrase-video-slot"></div>
            </div>
          </div>
        `;

        const slot = document.getElementById('li-phrase-video-slot');
        if (window.HandAppVideos && slot) {
          window.HandAppVideos.renderVideoSlot(slot, previewSlug, { compact: true, allowUpload: true });
        }

        body.querySelectorAll('[data-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (done) return;
            placed.splice(Number(btn.dataset.remove), 1);
            playTone('flip');
            redraw();
          });
        });

        body.querySelectorAll('[data-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (done || placed.length >= target.length) return;
            const item = pool[Number(btn.dataset.pick)];
            previewSlug = item.slug;
            placed.push(item);
            playTone('flip');
            redraw();

            if (placed.length === target.length) {
              const ok = placed.every((p, idx) => p.slug === target[idx].slug);
              if (ok) {
                done = true;
                addReward(25, true);
                animateMascots('good', '<strong>¡Frase natural en LSC dominada!</strong> Así se comunican las ideas completas en Lengua de Señas.');
                unlockNext('¡Excelente! Construiste la frase real en orden LSC. +25 XP', true);
              } else {
                addReward(0, false);
                animateMascots('bad', '<strong>Revisa el orden:</strong> Quita las fichas arriba y ordénalas para expresar la idea natural en LSC.');
                const fb = document.getElementById('li-feedback');
                fb.className = 'li-feedback show bad';
                fb.innerHTML = '<span>🔄</span><span>El orden no coincide con la frase natural. Haz clic en las fichas colocadas para reordenar.</span>';
              }
            }
          });
        });
      }

      if (window.HandAppVideos) {
        window.HandAppVideos.ready().then(redraw);
      } else {
        redraw();
      }
    }

    // ── FORMATO 5 (LEGACY DECODER CONSERVADO) ──
    function renderDecoder(st, body, unlockNext) {
      const letters = st.word.toUpperCase().split('');
      body.innerHTML = `
        <div class="dec-signs-row">
          ${letters.map((ch, i) => `
            <div class="dec-sign-card">
              <img src="${getLetterImg(ch)}" alt="Seña misteriosa ${i + 1}">
              <div class="dec-sign-idx">Seña #${i + 1}</div>
            </div>
          `).join('')}
        </div>
        <p style="text-align:center;font-size:0.84rem;color:var(--li-muted);margin-bottom:0.8rem;">
          💡 <strong>Pista:</strong> ${st.clue}
        </p>
        <div class="dec-input-row">
          <input type="text" id="dec-answer-input" class="dec-input" maxlength="${letters.length}" placeholder="${'_ '.repeat(letters.length).trim()}" autocomplete="off">
          <button type="button" class="li-btn li-btn-primary" id="dec-check-btn">Comprobar palabra</button>
          <button type="button" class="li-btn li-btn-secondary" id="dec-hint-btn">💡 Revelar 1ª letra</button>
        </div>
      `;

      const input = document.getElementById('dec-answer-input');
      const checkBtn = document.getElementById('dec-check-btn');
      const hintBtn = document.getElementById('dec-hint-btn');

      function verify() {
        const val = (input.value || '').trim().toUpperCase();
        if (val === st.word.toUpperCase()) {
          input.disabled = true;
          checkBtn.disabled = true;
          hintBtn.disabled = true;
          addReward(20, true);
          speakText(st.word);
          animateMascots('good', `<strong>¡Lectura dactilológica experta!</strong> Descifraste la palabra <strong>${st.word}</strong>.`);
          unlockNext(`¡Correcto! Las señas forman la palabra "${st.word}". +20 XP`, true);
        } else {
          addReward(0, false);
          animateMascots('bad', `<strong>Sigue intentando:</strong> Compara cada foto con los dedos de la palabra (${st.word.length} letras).`);
          const fb = document.getElementById('li-feedback');
          fb.className = 'li-feedback show bad';
          fb.innerHTML = `<span>❌</span><span>"${val || '...'}" no coincide con las ${letters.length} señas. ¡Usa el botón de pista si lo necesitas!</span>`;
        }
      }

      checkBtn.addEventListener('click', verify);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') verify();
      });
      hintBtn.addEventListener('click', () => {
        input.value = st.word.substring(0, 2).toUpperCase();
        input.focus();
      });
    }

    // ── FORMATO 6: MINI-JUEGO DE MEMORIA VISUAL LSC ──
    function renderMemory(st, body, unlockNext) {
      const deck = [];
      st.pairs.forEach((p, idx) => {
        deck.push({ pairId: idx, label: p.a, kind: 'Seña LSC' });
        deck.push({ pairId: idx, label: p.b, kind: 'Movimiento / Significado' });
      });
      deck.sort(() => Math.random() - 0.5);

      let flippedIndices = [];
      let matchedPairs = new Set();
      let lockBoard = false;

      body.innerHTML = `
        <div class="mem-grid">
          ${deck.map((card, i) => `
            <div class="mem-card" data-idx="${i}">
              <div class="mem-inner">
                <div class="mem-front">🤟</div>
                <div class="mem-back">
                  <span style="font-size:0.68rem;text-transform:uppercase;color:var(--li-accent);font-weight:800;">${card.kind}</span>
                  <span>${card.label}</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      const cardEls = body.querySelectorAll('.mem-card');
      cardEls.forEach(cardEl => {
        cardEl.addEventListener('click', () => {
          if (lockBoard) return;
          const idx = Number(cardEl.dataset.idx);
          const item = deck[idx];
          if (matchedPairs.has(item.pairId) || flippedIndices.includes(idx)) return;

          playTone('flip');
          cardEl.classList.add('flipped');
          flippedIndices.push(idx);

          if (flippedIndices.length === 2) {
            lockBoard = true;
            const [i1, i2] = flippedIndices;
            if (deck[i1].pairId === deck[i2].pairId) {
              matchedPairs.add(deck[i1].pairId);
              cardEls[i1].classList.add('matched');
              cardEls[i2].classList.add('matched');
              flippedIndices = [];
              lockBoard = false;
              playTone('good');

              if (matchedPairs.size === st.pairs.length) {
                addReward(25, true);
                animateMascots('good', '<strong>¡Memoria prodigiosa!</strong> Encontraste todas las parejas de LSC.');
                unlockNext('¡Completaste el tablero de Memoria Visual LSC! +25 XP', true);
              }
            } else {
              setTimeout(() => {
                cardEls[i1].classList.remove('flipped');
                cardEls[i2].classList.remove('flipped');
                flippedIndices = [];
                lockBoard = false;
              }, 750);
            }
          }
        });
      });
    }

    // ── FORMATO 7: ESTACIÓN DE PRÁCTICA EN CÁMARA JUNTO AL VIDEO DE LA BIBLIOTECA ──
    function renderCameraPractice(st, body, unlockNext, lessonKey) {
      const checkedSteps = new Set();
      let completed = false;
      const pack = LESSON_LSC_PACKS[lessonKey] || LESSON_LSC_PACKS.saludos;

      body.innerHTML = `
        <div id="li-cam-ref-video" style="margin-bottom:14px;"></div>
        <div class="cam-station">
          <div class="cam-preview-box">
            <video id="li-cam-video" autoplay playsinline muted></video>
            <div id="li-cam-placeholder">
              <div style="font-size:2.6rem;margin-bottom:0.5rem;">📷🤟</div>
              <div style="font-weight:800;font-size:0.95rem;margin-bottom:0.35rem;">Espejo de Práctica LSC: ${st.signName}</div>
              <p style="font-size:0.78rem;color:#94a3b8;margin-bottom:0.85rem;">
                Activa tu cámara para verte practicando la seña en tiempo real o usa los 3 pasos interactivos de la derecha.
              </p>
              <button type="button" class="li-btn li-btn-primary" id="li-start-cam-btn" style="padding:0.6rem 1.2rem;font-size:0.84rem;">
                📷 Activar espejo de cámara
              </button>
            </div>
          </div>

          <div class="cam-steps-panel">
            <div>
              <div style="font-size:0.78rem;font-weight:800;text-transform:uppercase;color:var(--li-accent);margin-bottom:0.5rem;">
                Lista de verificación corporal (Haz clic al realizar cada paso):
              </div>
              <div style="display:flex;flex-direction:column;gap:0.55rem;">
                ${st.checklist.map((stepText, idx) => `
                  <div class="cam-check-item" data-step="${idx}">
                    <span class="cam-check-box">✓</span>
                    <span>${stepText}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      const startCamBtn = document.getElementById('li-start-cam-btn');
      const videoEl = document.getElementById('li-cam-video');
      const placeholderEl = document.getElementById('li-cam-placeholder');

      const refSlot = document.getElementById('li-cam-ref-video');
      if (window.HandAppVideos && refSlot) {
        window.HandAppVideos.ready().then(() => {
          window.HandAppVideos.renderVideoSlot(refSlot, pack.practiceSlug, { compact: true, allowUpload: true });
        });
      }

      if (startCamBtn) {
        startCamBtn.addEventListener('click', async () => {
          try {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
              activeStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
              videoEl.srcObject = activeStream;
              videoEl.style.display = 'block';
              videoEl.style.transform = 'scaleX(-1)';
              placeholderEl.style.display = 'none';
              animateMascots('good', '<strong>¡Cámara activa!</strong> Mírate en el espejo y marca los 3 pasos de la derecha mientras haces la seña.');
            }
          } catch (err) {
            animateMascots('good', '<strong>Modo Simulador Activo:</strong> No se detectó cámara disponible, ¡marca los 3 pasos guiados de la derecha mientras practicas con tus manos!');
          }
        });
      }

      body.querySelectorAll('.cam-check-item').forEach(item => {
        item.addEventListener('click', () => {
          const idx = item.dataset.step;
          if (checkedSteps.has(idx)) {
            checkedSteps.delete(idx);
            item.classList.remove('done');
          } else {
            checkedSteps.add(idx);
            item.classList.add('done');
            playTone('flip');
          }

          if (checkedSteps.size === st.checklist.length && !completed) {
            completed = true;
            addReward(25, true);
            animateMascots('good', `<strong>¡Excelente práctica física!</strong> Tus manos ya dominan <strong>${st.signName}</strong>.`);
            unlockNext(`¡Práctica corporal de "${st.signName}" completada! +25 XP`, true);
          }
        });
      });
    }

    // ── FORMATO 8: RETO SITUACIONAL / CONVERSACIONAL ──
    function renderScenarioQuiz(st, body, unlockNext) {
      let answered = false;
      body.innerHTML = `
        <div class="quiz-scenario-box">
          💬 <strong>Situación:</strong> ${st.scenario}
        </div>
        <div class="quiz-options-grid">
          ${st.options.map((opt, idx) => `
            <button type="button" class="quiz-opt-card" data-idx="${idx}" data-correct="${opt.correct}">
              <span class="quiz-opt-icon">${opt.icon}</span>
              <span style="font-size:0.88rem;font-weight:600;line-height:1.45;">${opt.text}</span>
            </button>
          `).join('')}
        </div>
      `;

      const cards = body.querySelectorAll('.quiz-opt-card');
      cards.forEach(card => {
        card.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const isCorrect = card.dataset.correct === 'true';
          cards.forEach(c => {
            c.classList.add('disabled');
            if (c.dataset.correct === 'true') c.classList.add('correct');
          });

          if (isCorrect) {
            card.classList.add('correct');
            addReward(20, true);
            animateMascots('good', '<strong>¡Respuesta experta!</strong> Comprendes tanto las señas como la cultura de la comunidad sorda.');
            unlockNext('¡Excelente decisión comunicativa en LSC! +20 XP', true);
          } else {
            card.classList.add('wrong');
            addReward(0, false);
            animateMascots('bad', '<strong>Observa la opción en verde:</strong> En LSC el contacto visual y la estructura visual son la clave.');
            unlockNext('Revisa la respuesta correcta marcada en verde para continuar.', false);
          }
        });
      });
    }

    // ------------------------------------------------------------------------
    // PANTALLA DE FINALIZACIÓN (GANAR = FELICES / PERDER = TRISTES) + MYSQL
    // ------------------------------------------------------------------------
    function renderCompletion() {
      stopCameraIfActive();
      const totalEval = Math.max(1, earnedPoints + wrongAttempts);
      const rawAccuracy = Math.round((earnedPoints / totalEval) * 100);
      const finalScore = Math.max(0, Math.min(100, rawAccuracy));
      const gano = finalScore >= 60;

      playTone(gano ? 'win' : 'bad');
      if (progressFill) progressFill.style.width = '100%';
      if (progressPct) progressPct.textContent = gano ? '¡Lección Ganada al 100%!' : 'Lección terminada · ¡Puedes mejorar!';
      if (formatBadge) formatBadge.textContent = gano ? '🏆 ¡Lección Ganada!' : '💙 ¡Inténtalo de nuevo!';

      // Guardar puntaje y desbloquear siguiente nivel si ganó
      if (gano) {
        try {
          const csrfMeta = document.querySelector('meta[name="_csrf"]');
          const csrfHeaderMeta = document.querySelector('meta[name="_csrf_header"]');
          const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
          if (csrfMeta && csrfHeaderMeta && csrfMeta.content && csrfHeaderMeta.content) {
            headers[csrfHeaderMeta.content] = csrfMeta.content;
          }
          fetch('/estudiante/lecciones/' + leccionId + '/completar', {
            method: 'POST',
            headers: headers,
            body: 'puntaje=' + encodeURIComponent(finalScore)
          }).catch(() => {});
        } catch (e) {}
      }

      stageHost.innerHTML = `
        <div class="li-complete-view">
          <div style="display:flex;justify-content:center;align-items:center;gap:1.5rem;margin-bottom:0.85rem;flex-wrap:wrap;">
            <div class="li-m3d-slot li-m3d-slot--big seal-wrap" data-mascot3d="mili" data-initial-mood="${gano ? 'celebrate' : 'sad'}"></div>
            <div class="li-m3d-slot li-m3d-slot--big duck-wrap" data-mascot3d="lulu" data-initial-mood="${gano ? 'celebrate' : 'sad'}"></div>
          </div>
          <div style="font-size:2.4rem;margin-bottom:0.35rem;">${gano ? '🏆🎉' : '😢💙'}</div>
          <h2 style="font-size:1.75rem;font-weight:900;margin-bottom:0.4rem;">
            ${gano ? '¡Felicidades! Ganaste ' + lessonData.titulo : '¡Oh no! Perdiste esta ronda de ' + lessonData.titulo}
          </h2>
          <p style="color:var(--li-muted);max-width:540px;margin:0 auto 1.25rem;font-size:0.95rem;">
            ${gano
              ? 'Mili y Lulú están súper felices contigo. Tu progreso, tu racha diaria 🔥 y tu puntaje se guardaron en MySQL y ya desbloqueaste el siguiente nivel.'
              : 'Mili y Lulú se pusieron tristes porque tuviste varios errores (' + finalScore + '/100). ¡No te rindas, repite la lección para superarla con 60+ puntos!'
            }
          </p>

          <div class="li-complete-medals">
            <div class="li-medal-card">
              <div class="li-medal-val">${finalScore}/100</div>
              <div class="li-medal-lbl">${gano ? 'Puntaje MySQL' : 'Necesitas 60+'}</div>
            </div>
            <div class="li-medal-card">
              <div class="li-medal-val">${xp} XP</div>
              <div class="li-medal-lbl">Experiencia</div>
            </div>
            <div class="li-medal-card">
              <div class="li-medal-val">${gano ? '🔥 +1 Racha' : '💪 Ánimo'}</div>
              <div class="li-medal-lbl">${gano ? 'Nivel Desbloqueado' : wrongAttempts + ' error(es)'}</div>
            </div>
          </div>

          <div style="display:flex;justify-content:center;gap:0.85rem;flex-wrap:wrap;margin-top:1.5rem;">
            ${gano
              ? '<a href="/estudiante/lecciones" class="li-btn li-btn-primary">🗺️ Continuar el Caminito</a><a href="/estudiante/progreso" class="li-btn li-btn-secondary">🔥 Ver mis Rachas</a><button type="button" class="li-btn li-btn-secondary" id="li-replay-btn">🔄 Repetir lección</button>'
              : '<button type="button" class="li-btn li-btn-primary" id="li-replay-btn">🔄 Reintentar y Ganar</button><a href="/estudiante/lecciones" class="li-btn li-btn-secondary">🗺️ Volver al Caminito</a>'
            }
          </div>
        </div>
      `;

      if (window.HandAppMascots3D) {
        if (typeof window.HandAppMascots3D.mountIn === 'function') {
          window.HandAppMascots3D.mountIn(stageHost);
        } else {
          window.HandAppMascots3D.refresh();
        }
        window.HandAppMascots3D.setMood(gano ? 'celebrate' : 'sad', 15000);
        if (typeof window.HandAppMascots3D.announceResult === 'function') {
          window.HandAppMascots3D.announceResult(gano, lessonData.titulo, finalScore);
        }
      }

      document.getElementById('li-replay-btn').addEventListener('click', () => {
        currentIdx = 0;
        xp = 0;
        streak = 0;
        earnedPoints = 0;
        wrongAttempts = 0;
        if (window.HandAppMascots3D) window.HandAppMascots3D.setMood('wave', 2200);
        renderStage(0);
      });
    }

    // Iniciar en la etapa 0
    renderStage(0);
  };
})();
