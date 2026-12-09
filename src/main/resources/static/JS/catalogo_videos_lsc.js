/**
 * HandApp — Catálogo Unificado de Videos de Señas LSC (Biblioteca · Lecciones · Juegos)
 *
 * Conecta automáticamente los videos reales de la Biblioteca de Señas (/VIDEOS/*.mp4)
 * con todas las Lecciones Interactivas y todos los Juegos Arcade LSC.
 * Cuando se agrega o sube un video nuevo a la Biblioteca de Señas, aparece al instante
 * en Biblioteca, Lecciones y Juegos sin modificar código.
 */
(function () {
  'use strict';

  const CATALOGO_BASE = [
    // ── 1. SALUDOS Y CORTESÍA ──
    { slug: 'hola', titulo: 'Hola', categoria: 'saludos', catLabel: 'Saludos', icon: '👋',
      movimiento: 'Mano abierta a la altura de la sien/frente que se proyecta hacia afuera.',
      expresion: 'Sonrisa cálida y contacto visual directo.',
      fraseLSC: 'HOLA · TÚ CÓMO-ESTAR?' },
    { slug: 'adios', titulo: 'Adiós', categoria: 'saludos', catLabel: 'Saludos', icon: '🙋',
      movimiento: 'Mano abierta elevada al lado del rostro moviendo los dedos suavemente de lado a lado.',
      expresion: 'Expresión amable de despedida.',
      fraseLSC: 'HASTA-LUEGO · ADIÓS' },
    { slug: 'buenos_dias', titulo: 'Buenos días', categoria: 'saludos', catLabel: 'Saludos', icon: '🌅',
      movimiento: 'Yemas en la barbilla ("Bueno") y luego brazos abriéndose hacia arriba como el amanecer ("Día").',
      expresion: 'Rostro luminoso y saludo energético.',
      fraseLSC: 'BUENOS-DÍAS · TODOS' },
    { slug: 'buenas_tardes', titulo: 'Buenas tardes', categoria: 'saludos', catLabel: 'Saludos', icon: '🌇',
      movimiento: 'Seña de "Bueno" seguida de la mano abierta descendiendo en arco desde la frente al pecho.',
      expresion: 'Gesto tranquilo y cordial.',
      fraseLSC: 'BUENAS-TARDES · AMIGO' },
    { slug: 'buenas_noches', titulo: 'Buenas noches', categoria: 'saludos', catLabel: 'Saludos', icon: '🌙',
      movimiento: 'Seña de "Bueno" seguida de ambas manos cruzándose o bajando suavemente simulando el anochecer.',
      expresion: 'Expresión serena de descanso.',
      fraseLSC: 'BUENAS-NOCHES · DESCANSAR' },
    { slug: 'gracias', titulo: 'Gracias', categoria: 'saludos', catLabel: 'Saludos', icon: '🙏',
      movimiento: 'Yemas de los dedos tocan la barbilla/labios y la mano se extiende hacia la otra persona.',
      expresion: 'Leve inclinación de cabeza y sonrisa sincera.',
      fraseLSC: 'MUCHAS GRACIAS · TÚ AYUDAR-A-MÍ' },
    { slug: 'por_favor', titulo: 'Por favor', categoria: 'saludos', catLabel: 'Saludos', icon: '🤲',
      movimiento: 'Palma abierta sobre el pecho realizando un movimiento circular suave.',
      expresion: 'Cejas suavemente elevadas con gesto amable.',
      fraseLSC: 'POR-FAVOR · REPETIR SEÑA' },
    { slug: 'como_estas', titulo: '¿Cómo estás?', categoria: 'saludos', catLabel: 'Saludos', icon: '🤝',
      movimiento: 'Señalar al interlocutor y girar las manos frente al pecho con gesto abierto.',
      expresion: 'Expresión interrogativa (cejas ligeramente fruncidas o elevadas según pregunta).',
      fraseLSC: 'HOLA · TÚ CÓMO-ESTAR?' },
    { slug: 'con_mucho_gusto', titulo: 'Con mucho gusto', categoria: 'saludos', catLabel: 'Saludos', icon: '💖',
      movimiento: 'Palma abierta deslizando en círculo cálido sobre el centro del pecho.',
      expresion: 'Sonrisa abierta de satisfacción.',
      fraseLSC: 'CON-MUCHO-GUSTO · SIEMPRE' },

    // ── 2. NÚMEROS ──
    { slug: 'uno', titulo: 'Uno (1)', categoria: 'numeros', catLabel: 'Números', icon: '☝️',
      movimiento: 'Dedo índice extendido verticalmente; los demás dedos cerrados en la palma.',
      expresion: 'Neutra y clara.',
      fraseLSC: 'YO TENER HERMANO UNO' },
    { slug: 'dos', titulo: 'Dos (2)', categoria: 'numeros', catLabel: 'Números', icon: '✌️',
      movimiento: 'Dedos índice y medio extendidos formando una V clara.',
      expresion: 'Neutra.',
      fraseLSC: 'AMIGO DOS VENIR' },
    { slug: 'tres', titulo: 'Tres (3)', categoria: 'numeros', catLabel: 'Números', icon: '🤟',
      movimiento: 'Tres dedos extendidos con separación nítida frente al pecho.',
      expresion: 'Neutra.',
      fraseLSC: 'HORA TRES ESTUDIAR' },
    { slug: 'cinco', titulo: 'Cinco (5)', categoria: 'numeros', catLabel: 'Números', icon: '🖐️',
      movimiento: 'Los cinco dedos abiertos y separados con palma visible.',
      expresion: 'Neutra.',
      fraseLSC: 'MINUTO CINCO ESPERAR' },
    { slug: 'diez', titulo: 'Diez (10)', categoria: 'numeros', catLabel: 'Números', icon: '🔟',
      movimiento: 'Puño cerrado con el pulgar extendido realizando un pequeño giro de muñeca.',
      expresion: 'Neutra.',
      fraseLSC: 'NOTA DIEZ · MUY-BIEN' },

    // ── 3. COLORES ──
    { slug: 'rojo', titulo: 'Rojo', categoria: 'colores', catLabel: 'Colores', icon: '🔴',
      movimiento: 'Punta del dedo índice toca el centro del labio inferior y desliza suavemente hacia abajo.',
      expresion: 'Neutra, labios relajados.',
      fraseLSC: 'MANZANA ROJO RICO' },
    { slug: 'azul', titulo: 'Azul', categoria: 'colores', catLabel: 'Colores', icon: '🔵',
      movimiento: 'Mano configurada en A/índice haciendo un giro corto al costado del pecho.',
      expresion: 'Neutra.',
      fraseLSC: 'CAMISA AZUL BONITO' },
    { slug: 'amarillo', titulo: 'Amarillo', categoria: 'colores', catLabel: 'Colores', icon: '🟡',
      movimiento: 'Configuración manual vibrando/girando brevemente a la altura del hombro.',
      expresion: 'Luminosa.',
      fraseLSC: 'SOL AMARILLO BRILLAR' },
    { slug: 'verde', titulo: 'Verde', categoria: 'colores', catLabel: 'Colores', icon: '🟢',
      movimiento: 'Mano configurada en letra V realizando un pequeño desplazamiento o giro frente al pecho.',
      expresion: 'Neutra.',
      fraseLSC: 'PARQUE VERDE GRANDE' },
    { slug: 'negro', titulo: 'Negro', categoria: 'colores', catLabel: 'Colores', icon: '⚫',
      movimiento: 'Dedo índice extendido recorre horizontalmente la ceja de adentro hacia afuera.',
      expresion: 'Neutra.',
      fraseLSC: 'GATO NEGRO DORMIR' },
    { slug: 'blanco', titulo: 'Blanco', categoria: 'colores', catLabel: 'Colores', icon: '⚪',
      movimiento: 'Mano abierta sobre el pecho se despega hacia adelante cerrando las puntas de los dedos.',
      expresion: 'Neutra.',
      fraseLSC: 'NUBE BLANCO CIELO' },

    // ── 4. FAMILIA ──
    { slug: 'familia', titulo: 'Familia', categoria: 'familia', catLabel: 'Familia', icon: '👨‍👩‍👧‍👦',
      movimiento: 'Ambas manos en configuración F inician juntas al frente y trazan un círculo hasta unirse afuera.',
      expresion: 'Cálida y afectuosa.',
      fraseLSC: 'MI FAMILIA MUY FELIZ' },
    { slug: 'mama', titulo: 'Mamá', categoria: 'familia', catLabel: 'Familia', icon: '👩',
      movimiento: 'Toque suave cerca del mentón/mejilla con movimiento afectuoso.',
      expresion: 'Tierna y sonriente.',
      fraseLSC: 'MI MAMÁ COCINAR RICO' },
    { slug: 'papa', titulo: 'Papá', categoria: 'familia', catLabel: 'Familia', icon: '👨',
      movimiento: 'Configuración firme cerca de la parte superior del rostro/frente según variante LSC.',
      expresion: 'Respetuosa y cálida.',
      fraseLSC: 'MI PAPÁ TRABAJAR MUCHO' },
    { slug: 'hermano', titulo: 'Hermano / Hermana', categoria: 'familia', catLabel: 'Familia', icon: '👫',
      movimiento: 'Ambos dedos índices extendidos se colocan paralelos y se unen/deslizan hacia adelante.',
      expresion: 'Cercana y amigable.',
      fraseLSC: 'YO TENER HERMANO DOS' },
    { slug: 'hijo', titulo: 'Hijo / Hija', categoria: 'familia', catLabel: 'Familia', icon: '👶',
      movimiento: 'La seña nace desde el pecho/brazos proyectándose hacia adelante como acunando.',
      expresion: 'Afectuosa.',
      fraseLSC: 'HIJO MÍO ESTUDIAR LSC' },
    { slug: 'abuelo', titulo: 'Abuelo / Abuela', categoria: 'familia', catLabel: 'Familia', icon: '👵',
      movimiento: 'Seña de padre/madre seguida de un movimiento hacia adelante indicando generación mayor.',
      expresion: 'Cariñosa.',
      fraseLSC: 'ABUELA VIVIR CASA GRANDE' },

    // ── 5. EMOCIONES ──
    { slug: 'feliz', titulo: 'Feliz / Alegre', categoria: 'emociones', catLabel: 'Emociones', icon: '😄',
      movimiento: 'Manos abiertas frente al pecho que suben con movimiento vivo y energético.',
      expresion: 'Sonrisa amplia, ojos brillantes y postura abierta.',
      fraseLSC: 'HOY YO FELIZ MUCHO' },
    { slug: 'triste', titulo: 'Triste', categoria: 'emociones', catLabel: 'Emociones', icon: '😢',
      movimiento: 'Mano frente al rostro/pecho desciende lentamente acompañando el gesto.',
      expresion: 'Mirada baja, cejas inclinadas y hombros caídos.',
      fraseLSC: 'AYER AMIGO TRISTE' },
    { slug: 'enojado', titulo: 'Enojado / Bravo', categoria: 'emociones', catLabel: 'Emociones', icon: '😠',
      movimiento: 'Mano en garra frente al rostro/pecho con movimiento tenso hacia afuera.',
      expresion: 'Ceño fruncido y tensión facial marcada.',
      fraseLSC: 'NO ENOJADO · CALMA POR-FAVOR' },
    { slug: 'amor', titulo: 'Amor / Querer', categoria: 'emociones', catLabel: 'Emociones', icon: '❤️',
      movimiento: 'Ambas manos cruzadas abrazando el pecho sobre el corazón.',
      expresion: 'Mirada cálida y sonrisa dulce.',
      fraseLSC: 'YO AMAR MI FAMILIA' },
    { slug: 'sorpresa', titulo: 'Sorpresa', categoria: 'emociones', catLabel: 'Emociones', icon: '😲',
      movimiento: 'Dedos cerca de los ojos/sienes se abren de golpe reflejando asombro.',
      expresion: 'Ojos muy abiertos y cejas arriba.',
      fraseLSC: 'REGALO SORPRESA BONITO' },

    // ── 6. VIDA COTIDIANA ──
    { slug: 'casa', titulo: 'Casa / Hogar', categoria: 'cotidiana', catLabel: 'Cotidiana', icon: '🏡',
      movimiento: 'Puntas de los dedos de ambas manos abiertas se unen formando el techo inclinado.',
      expresion: 'Neutra y acogedora.',
      fraseLSC: 'YO IR MI CASA' },
    { slug: 'aprender', titulo: 'Aprender / Estudiar', categoria: 'cotidiana', catLabel: 'Cotidiana', icon: '📚',
      movimiento: 'La mano dominante recoge información desde la palma abierta (libro) hacia la frente.',
      expresion: 'Atenta y entusiasta.',
      fraseLSC: 'YO QUERER APRENDER LSC' },
    { slug: 'ayudar', titulo: 'Ayudar / Ayuda', categoria: 'cotidiana', catLabel: 'Cotidiana', icon: '🤝',
      movimiento: 'Puño con pulgar arriba apoyado sobre la palma abierta, elevando ambas manos juntas.',
      expresion: 'Solidaria (mueve hacia ti para "ayúdame" o hacia el otro para "te ayudo").',
      fraseLSC: 'POR-FAVOR AYUDAR-A-MÍ' },
    { slug: 'comer', titulo: 'Comer', categoria: 'cotidiana', catLabel: 'Cotidiana', icon: '🍽️',
      movimiento: 'Yemas de los dedos juntas se llevan suavemente hacia la boca en movimiento repetido.',
      expresion: 'Natural.',
      fraseLSC: 'FAMILIA COMER JUNTOS' },
    { slug: 'agua', titulo: 'Agua', categoria: 'cotidiana', catLabel: 'Cotidiana', icon: '💧',
      movimiento: 'Configuración manual cerca de la boca/mentón con toque suave repetido.',
      expresion: 'Neutra.',
      fraseLSC: 'YO QUERER AGUA POR-FAVOR' },
    { slug: 'escuela', titulo: 'Escuela / Colegio', categoria: 'cotidiana', catLabel: 'Cotidiana', icon: '🏫',
      movimiento: 'Dos palmadas suaves rítmicas frente al pecho indicando el entorno escolar.',
      expresion: 'Neutra.',
      fraseLSC: 'MAÑANA YO IR ESCUELA' }
  ];

  let videoMap = {};
  let extraSigns = [];
  let loaded = false;
  let loadPromise = null;

  function normalizeSlug(raw) {
    return (raw || '')
      .toString()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function prettifySlug(slug) {
    return (slug || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  async function refresh() {
    try {
      const resp = await fetch('/api/biblioteca/videos?t=' + Date.now(), { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        videoMap = data.mapa || {};
        const knownSlugs = new Set(CATALOGO_BASE.map((s) => s.slug));
        extraSigns = [];
        (data.archivos || []).forEach((item) => {
          if (!knownSlugs.has(item.slug)) {
            extraSigns.push({
              slug: item.slug,
              titulo: prettifySlug(item.slug),
              categoria: 'personalizadas',
              catLabel: 'Biblioteca Propia',
              icon: '🎬',
              movimiento: 'Video real cargado en tu Biblioteca de Señas LSC.',
              expresion: 'Observa el video en bucle y practica imitando la expresión facial.',
              fraseLSC: prettifySlug(item.slug).toUpperCase(),
              isCustom: true
            });
          }
        });
      }
    } catch (e) {
      // Si el servidor no responde, mantenemos el mapa actual
    }
    loaded = true;
    return getAll();
  }

  function ready() {
    if (loaded) return Promise.resolve(getAll());
    if (!loadPromise) loadPromise = refresh();
    return loadPromise;
  }

  function enrich(sign) {
    if (!sign) return null;
    const url = videoMap[sign.slug] || null;
    return Object.assign({}, sign, {
      videoUrl: url,
      hasVideo: Boolean(url),
      expectedFile: 'VIDEOS/' + sign.slug + '.mp4'
    });
  }

  function getAll() {
    return [...CATALOGO_BASE, ...extraSigns].map(enrich);
  }

  function getSign(slugOrTitle) {
    const key = normalizeSlug(slugOrTitle);
    const all = getAll();
    let found = all.find((s) => s.slug === key);
    if (!found) {
      found = all.find((s) => normalizeSlug(s.titulo) === key || s.titulo.toLowerCase().includes((slugOrTitle || '').toLowerCase()));
    }
    if (found) return found;
    return {
      slug: key || 'sena',
      titulo: slugOrTitle || 'Seña LSC',
      categoria: 'saludos',
      catLabel: 'LSC',
      icon: '🤟',
      movimiento: 'Observa el movimiento natural de manos y la expresión facial en el video.',
      expresion: 'Mantén contacto visual y expresión acorde al mensaje.',
      fraseLSC: (slugOrTitle || '').toUpperCase(),
      videoUrl: videoMap[key] || null,
      hasVideo: Boolean(videoMap[key]),
      expectedFile: 'VIDEOS/' + (key || 'sena') + '.mp4'
    };
  }

  function getByCategory(cat) {
    if (!cat || cat === 'todos') return getAll();
    return getAll().filter((s) => s.categoria === cat);
  }

  async function uploadVideo(slug, file) {
    const fd = new FormData();
    fd.append('slug', normalizeSlug(slug));
    fd.append('video', file);
    const resp = await fetch('/api/biblioteca/videos/subir', {
      method: 'POST',
      body: fd
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || 'No se pudo subir el video');
    }
    videoMap[data.slug] = data.url + '?v=' + Date.now();
    await refresh();
    window.dispatchEvent(new CustomEvent('handapp:video-updated', { detail: data }));
    return data;
  }

  function injectSharedStyles() {
    if (document.getElementById('handapp-video-stage-css')) return;
    const st = document.createElement('style');
    st.id = 'handapp-video-stage-css';
    st.textContent = `
      .ha-vstage {
        border-radius: 18px;
        overflow: hidden;
        border: 1.5px solid rgba(46, 221, 207, 0.42);
        background: linear-gradient(145deg, rgba(99, 102, 241, 0.14), rgba(15, 23, 42, 0.94) 55%, rgba(46, 221, 207, 0.14));
        box-shadow: 0 14px 34px rgba(15, 23, 42, 0.25);
        color: #f8fafc;
        position: relative;
      }
      html[data-theme="light"] .ha-vstage.is-placeholder {
        background: linear-gradient(145deg, rgba(99, 102, 241, 0.10), #ffffff 55%, rgba(46, 221, 207, 0.16));
        color: #1e293b;
        border-color: rgba(99, 102, 241, 0.35);
      }
      .ha-vstage__media {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        max-height: 310px;
        background: #070913;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .ha-vstage.is-compact .ha-vstage__media {
        max-height: 210px;
      }
      .ha-vstage__media video {
        width: 100%;
        height: 100%;
        object-fit: contain;
        background: #070913;
        display: block;
      }
      .ha-vstage__badge {
        position: absolute;
        top: 10px;
        left: 10px;
        background: rgba(15, 23, 42, 0.82);
        backdrop-filter: blur(8px);
        color: #2eddcf;
        border: 1px solid rgba(46, 221, 207, 0.45);
        font-size: 0.7rem;
        font-weight: 800;
        padding: 4px 10px;
        border-radius: 999px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        z-index: 2;
      }
      .ha-vstage__controls {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 10px 14px;
        background: rgba(15, 23, 42, 0.92);
        border-top: 1px solid rgba(46, 221, 207, 0.25);
      }
      .ha-vstage__btns {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .ha-vbtn {
        background: rgba(99, 102, 241, 0.22);
        color: #e0e7ff;
        border: 1px solid rgba(129, 140, 248, 0.4);
        border-radius: 999px;
        padding: 4px 11px;
        font-size: 0.75rem;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.18s;
      }
      .ha-vbtn:hover, .ha-vbtn.active {
        background: linear-gradient(135deg, #6366f1, #14b8a6);
        color: #ffffff;
        border-color: transparent;
      }
      .ha-vstage__empty {
        padding: 22px 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 10px;
        min-height: 205px;
      }
      .ha-vstage.is-compact .ha-vstage__empty {
        min-height: 155px;
        padding: 14px 14px;
      }
      .ha-vstage__icon {
        width: 66px;
        height: 66px;
        border-radius: 20px;
        background: linear-gradient(135deg, rgba(99, 102, 241, 0.22), rgba(46, 221, 207, 0.24));
        border: 2px solid rgba(46, 221, 207, 0.5);
        display: grid;
        place-items: center;
        font-size: 2.1rem;
        box-shadow: 0 8px 20px rgba(99, 102, 241, 0.18);
      }
      .ha-vstage__slot-title {
        font-size: 1rem;
        font-weight: 800;
        color: inherit;
      }
      .ha-vstage__guide {
        font-size: 0.85rem;
        line-height: 1.48;
        max-width: 520px;
        opacity: 0.92;
      }
      .ha-vstage__meta-row {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 4px;
      }
      .ha-vstage__file-pill {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 0.73rem;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.16);
        border: 1px dashed rgba(99, 102, 241, 0.45);
        color: #818cf8;
        font-weight: 700;
      }
      html[data-theme="light"] .ha-vstage__file-pill {
        color: #4338ca;
        background: rgba(99, 102, 241, 0.10);
      }
      .ha-vstage__upload-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: linear-gradient(135deg, #6366f1, #0d9488);
        color: #fff;
        border: none;
        border-radius: 999px;
        padding: 6px 14px;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 6px 16px rgba(99, 102, 241, 0.25);
        transition: transform 0.18s;
      }
      .ha-vstage__upload-btn:hover { transform: translateY(-1px); }
    `;
    document.head.appendChild(st);
  }

  /**
   * Renderiza el espacio oficial de video de una seña LSC (reproductor real si existe
   * el archivo en Biblioteca de Señas, o espacio listo para subir video + guía gestual).
   */
  function renderVideoSlot(container, slugOrTitle, opts) {
    injectSharedStyles();
    const options = Object.assign({
      compact: false,
      hideLabel: false,
      allowUpload: true,
      autoplay: true,
      loop: true,
      showGuideBelow: true
    }, opts || {});

    const sign = getSign(slugOrTitle);
    const el = typeof container === 'string' ? document.querySelector(container) : container;
    if (!el) return;

    const inputId = 'ha-up-' + sign.slug + '-' + Math.random().toString(36).slice(2, 7);

    if (sign.hasVideo) {
      el.innerHTML = `
        <div class="ha-vstage ${options.compact ? 'is-compact' : ''}">
          <div class="ha-vstage__media">
            <span class="ha-vstage__badge">🎬 Video Biblioteca LSC${options.hideLabel ? '' : ' · ' + sign.titulo}</span>
            <video ${options.autoplay ? 'autoplay' : ''} ${options.loop ? 'loop' : ''} muted playsinline controls src="${sign.videoUrl}"></video>
          </div>
          <div class="ha-vstage__controls">
            <div class="ha-vstage__btns">
              <button type="button" class="ha-vbtn" data-speed="0.5">🐢 0.5x</button>
              <button type="button" class="ha-vbtn" data-speed="0.75">0.75x</button>
              <button type="button" class="ha-vbtn active" data-speed="1">1x Normal</button>
              <button type="button" class="ha-vbtn" data-replay="1">🔁 Repetir</button>
            </div>
            ${options.allowUpload ? `
              <div>
                <input type="file" id="${inputId}" accept="video/mp4,video/webm,video/ogg,video/quicktime" style="display:none;">
                <button type="button" class="ha-vbtn" data-trigger-upload="1">📹 Cambiar video</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      const videoEl = el.querySelector('video');
      el.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sp = parseFloat(btn.getAttribute('data-speed')) || 1;
          if (videoEl) videoEl.playbackRate = sp;
          el.querySelectorAll('[data-speed]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
      const repBtn = el.querySelector('[data-replay]');
      if (repBtn && videoEl) {
        repBtn.addEventListener('click', () => {
          videoEl.currentTime = 0;
          videoEl.play().catch(() => {});
        });
      }
    } else {
      el.innerHTML = `
        <div class="ha-vstage is-placeholder ${options.compact ? 'is-compact' : ''}">
          <div class="ha-vstage__empty">
            <div class="ha-vstage__icon">${sign.icon}</div>
            <div class="ha-vstage__slot-title">
              🎬 Espacio de Video LSC${options.hideLabel ? '' : ': «' + sign.titulo + '»'}
            </div>
            ${options.showGuideBelow ? `
              <div class="ha-vstage__guide">
                <strong>Cómo se hace en LSC:</strong> ${sign.movimiento}
                <br><span style="opacity:.82;">😊 <strong>Expresión facial:</strong> ${sign.expresion}</span>
              </div>
            ` : `
              <div class="ha-vstage__guide">
                <strong>Gesto en LSC:</strong> ${sign.movimiento}
              </div>
            `}
            <div class="ha-vstage__meta-row">
              <span class="ha-vstage__file-pill">📁 ${sign.expectedFile}</span>
              ${options.allowUpload ? `
                <input type="file" id="${inputId}" accept="video/mp4,video/webm,video/ogg,video/quicktime" style="display:none;">
                <button type="button" class="ha-vstage__upload-btn" data-trigger-upload="1">📹 Subir video .mp4 aquí</button>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }

    const triggerBtn = el.querySelector('[data-trigger-upload]');
    const fileInput = el.querySelector('#' + inputId);
    if (triggerBtn && fileInput) {
      triggerBtn.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', async () => {
        const f = fileInput.files && fileInput.files[0];
        if (!f) return;
        const prevText = triggerBtn.textContent;
        triggerBtn.disabled = true;
        triggerBtn.textContent = '⏳ Guardando en Biblioteca...';
        try {
          await uploadVideo(sign.slug, f);
          renderVideoSlot(el, sign.slug, options);
        } catch (err) {
          alert('⚠️ ' + (err.message || 'Error al subir video'));
          triggerBtn.disabled = false;
          triggerBtn.textContent = prevText;
        }
      });
    }
  }

  // Cargar catálogo en segundo plano apenas cargue el script
  ready();

  window.HandAppVideos = {
    ready,
    refresh,
    getAll,
    getSign,
    getByCategory,
    uploadVideo,
    renderVideoSlot,
    normalizeSlug
  };
})();
