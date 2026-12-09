/**
 * HandApp 3D Mascots Engine — Renders Oficiales Pixar de Mili (Foca) y Lulú (Patito)
 *
 * - Usa los renders oficiales Pixar de alta calidad con fondo transparente:
 *   Mili: left, front (boca abierta), right, talk_closed (boca cerrada), wave (saludando), happy (feliz), sad (triste)
 *   Lulú: left, right, wave (1 manito arriba, pico cerrado), hands_up (2 manitos arriba, pico cerrado), happy (feliz), sad (triste)
 * - Saludo animado al entrar o hacer clic.
 * - Mili MUEVE LA BOCA sincronizada cada vez que aparecen sus globos de texto.
 * - Lulú mantiene su pico cerrado y SOLO MUEVE SUS MANITOS al saludar o hablar.
 * - Aparecen en inicio, formularios, juegos y dentro de cada lección reaccionando
 *   FELICES al acertar/ganar y TRISTES al fallar/perder.
 */
(function () {
    'use strict';

    const SPRITES = {
        mili: {
            left:       '/IMG/mascotas3d/mili_left.png',
            front:      '/IMG/mascotas3d/mili_front.png',
            right:      '/IMG/mascotas3d/mili_right.png',
            talkClosed: '/IMG/mascotas3d/mili_talk_closed.png',
            wave:       '/IMG/mascotas3d/mili_wave.png',
            happy:      '/IMG/mascotas3d/mili_happy.png',
            sad:        '/IMG/mascotas3d/mili_sad.png'
        },
        lulu: {
            left:       '/IMG/mascotas3d/lulu_left.png',
            front:      '/IMG/mascotas3d/lulu_wave.png',
            right:      '/IMG/mascotas3d/lulu_right.png',
            wave:       '/IMG/mascotas3d/lulu_wave.png',
            handsUp:    '/IMG/mascotas3d/lulu_hands_up.png',
            happy:      '/IMG/mascotas3d/lulu_happy.png',
            sad:        '/IMG/mascotas3d/lulu_sad.png'
        }
    };

    const FRASES_GENERAL_MILI = [
        '¡Hola! Soy Mili 🦭 ¿Practicamos una seña nueva hoy?',
        '¡Recuerda mantener tu mano bien iluminada en el traductor!',
        '¡Cada seña que aprendes acerca a más personas! 💜',
        '¡Qué orgullo verte avanzar paso a paso en HandApp!'
    ];

    const FRASES_GENERAL_LULU = [
        '¡Hola! Soy Lulú 🐥 *saluda moviendo sus manitos* ✨',
        '¡Vamos a romper tu récord en el Caminito de Lecciones! 🗺️',
        '¡Explora los videos reales de la Biblioteca de Señas LSC! 🎬',
        '¡La práctica constante te hará experto en LSC! 🙌'
    ];

    const FORM_DIALOGUES = {
        login: {
            initial: {
                mili: '¡Hola de nuevo! 🦭 Ingresa tu correo y contraseña en el formulario para retomar tus clases de LSC.',
                lulu: '¡Te estábamos esperando! 🐥 Si aún no tienes cuenta, dale clic abajo en "Regístrate gratis".'
            },
            error: {
                mili: '¡Uy! Parece que el correo o la contraseña no coinciden. ¡Inténtalo de nuevo con calma!',
                lulu: 'Tip: toca el ícono del ojito 👁️ en la contraseña para revisar que esté bien escrita.'
            },
            registrado: {
                mili: '¡Felicidades por crear tu cuenta! 🎉 Escribe tu correo y contraseña para entrar por primera vez.',
                lulu: '¡Qué emoción! Ya tenemos todo listo para empezar tu primera lección de señas.'
            },
            logout: {
                mili: 'Cerraste tu sesión de forma segura. ¡Vuelve a ingresar cuando quieras seguir practicando!',
                lulu: '¡Aquí cuidaremos tu progreso hasta que regreses! 🐥✨'
            },
            recuperado: {
                mili: '¡Cuenta recuperada con Google! 🎉 Ya puedes ingresar con tu nueva contraseña.',
                lulu: '¡Qué alivio tenerte de vuelta! 🐥 Tus lecciones siguen intactas.'
            },
            requerido: {
                mili: '¡Para entrar a Abecedario, Lecciones, Juegos, Traductor o usar el Buscador primero debes iniciar sesión! 🦭🔒',
                lulu: '¡Si todavía no tienes cuenta, dale clic abajo en "Regístrate gratis" o entra con Google! 🐥✨'
            },
            fields: {
                correo: {
                    mili: 'Escribe aquí el correo electrónico con el que te registraste en HandApp.',
                    lulu: 'Si olvidaste tu clave, usa el botón "Iniciar sesión con Google (Recuperar cuenta)" de abajo.'
                },
                password: {
                    mili: 'Ingresa tu contraseña secreta para desbloquear tus lecciones y tu progreso.',
                    lulu: 'Puedes presionar el botón del ojito 👁️ a la derecha o recuperarla con Google.'
                }
            }
        },
        recuperar: {
            initial: {
                mili: '¡Tranquilo! 🦭 Con tu cuenta de Google recuperaremos tu acceso a HandApp en segundos.',
                lulu: '¡Haz clic en "Continuar con Google" para verificar tu identidad de forma segura! 🐥🔐'
            },
            steps: {
                selector: {
                    mili: 'Selecciona tu cuenta de Google en la lista o elige "Usar otra cuenta de Google".',
                    lulu: 'Google verificará que eres el dueño del correo sin que tengas que recordar tu clave anterior.'
                },
                otra: {
                    mili: 'Escribe tu correo de Gmail y tu nombre para vincular y recuperar tu cuenta.',
                    lulu: 'Luego presiona "Verificar con Google" para pasar al cambio de contraseña. ✨'
                },
                verificado: {
                    mili: '¡Identidad verificada con Google! ✅ Ya puedes entrar directo o crear tu nueva contraseña abajo.',
                    lulu: '¡Genial! Si quieres cambiar tu contraseña, escríbela en los dos campos y guarda los cambios. 🎉'
                }
            },
            fields: {
                otraCuentaCorreo: {
                    mili: 'Ingresa el correo de tu cuenta de Google (ej. usuario@gmail.com).',
                    lulu: 'Con este correo buscaremos tu progreso en HandApp.'
                },
                otraCuentaNombre: {
                    mili: 'Escribe tu nombre para que podamos saludarte en la plataforma.',
                    lulu: '¡Así sabremos cómo llamarte cuando entres a practicar señas! 🐥'
                },
                nuevaContrasena: {
                    mili: 'Escribe una nueva contraseña que sea fácil de recordar para ti pero segura.',
                    lulu: 'Mínimo 4 caracteres; la barra de colores te mostrará qué tan fuerte es. 💪'
                },
                confirmarContrasena: {
                    mili: 'Repite tu nueva contraseña para confirmar que no haya errores de escritura.',
                    lulu: '¡Al presionar "Guardar nueva contraseña e ingresar" entrarás directo a HandApp! 🚀'
                }
            }
        },
        register: {
            initial: {
                mili: '¡Bienvenido a HandApp! 🦭 Puedes registrarte en un clic con Google o Apple, o llenar el formulario.',
                lulu: '¡Qué alegría tener un nuevo estudiante! 🐥 Elige Google, Apple o escribe tus datos paso a paso.'
            },
            social: {
                google: {
                    mili: '¡Elegiste Google! 🌐 Selecciona tu cuenta de Gmail o escribe tu correo para crear tu perfil al instante.',
                    lulu: '¡Con Google no necesitas memorizar otra contraseña y entras directo a tus lecciones! 🐥✨'
                },
                apple: {
                    mili: '¡Elegiste Apple ID! 🍎 Selecciona tu cuenta de iCloud o vincúlala para registrarte de forma rápida y segura.',
                    lulu: '¡Súper rápido! Con tu Apple ID guardaremos todo tu progreso en Lengua de Señas. 🎉'
                }
            },
            fields: {
                nombre: {
                    mili: 'Escribe tu nombre completo; así te saludaremos en tu perfil y en los reportes.',
                    lulu: '¡Me encanta conocer nuevos amigos que quieren aprender Lengua de Señas! 🐥'
                },
                correo: {
                    mili: 'Ingresa un correo electrónico válido; será tu usuario para iniciar sesión.',
                    lulu: 'Con tu correo guardaremos tu racha y el avance de cada lección.'
                },
                contrasena: {
                    mili: 'Crea una contraseña segura de al menos 6 caracteres para proteger tu cuenta.',
                    lulu: '¡Consejo! Combina letras mayúsculas y números para que la barra se ponga verde. 💪'
                },
                confirmarContrasena: {
                    mili: 'Repite exactamente la misma contraseña para confirmar que la escribiste bien.',
                    lulu: '¡Si ambas contraseñas coinciden, ya casi estamos listos para empezar!'
                },
                terminos: {
                    mili: '¡Excelente! Al aceptar los términos y condiciones ya puedes presionar "Crear mi cuenta".',
                    lulu: '¡Todo listo para despegar! 🚀 Dale clic al botón para unirte a HandApp.'
                }
            }
        },
        adminUsuario: {
            initial: {
                mili: 'Aquí puedes cambiar el rol asignado y actualizar la foto de perfil del usuario.',
                lulu: '¡Los cambios se guardan al instante en MySQL y se ven en el panel y reportes! 🐥'
            },
            fields: {
                rol: {
                    mili: 'Selecciona el rol: Estudiante, Editor de lecciones o Administrador del sistema.',
                    lulu: 'Cada rol desbloquea permisos específicos dentro de la plataforma HandApp.'
                }
            }
        },
        editorLeccion: {
            initial: {
                mili: '¡Diseñemos una lección increíble en LSC! Sube videos reales y arma retos divertidos.',
                lulu: '¡La vista previa te muestra al instante cómo la verán los estudiantes! 🎬🐥'
            },
            fields: {
                titulo: {
                    mili: 'Escribe un título claro y motivador para este nivel del caminito.',
                    lulu: '¡Un buen título despierta la curiosidad de todos los estudiantes! ✨'
                },
                descripcion: {
                    mili: 'Resume qué señas o frases aprenderán los estudiantes dentro de esta lección.',
                    lulu: 'Una descripción breve les ayuda a saber qué practicarán hoy.'
                }
            }
        }
    };

    const loadedImages = { mili: {}, lulu: {} };
    const instances = [];
    const pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    let dockControllers = { mili: null, lulu: null };

    function preloadSprites() {
        ['mili', 'lulu'].forEach((who) => {
            Object.keys(SPRITES[who]).forEach((pose) => {
                const img = new Image();
                img.src = SPRITES[who][pose];
                loadedImages[who][pose] = img;
            });
        });
    }

    window.addEventListener('mousemove', (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
    }, { passive: true });

    function detectFormType() {
        if (document.getElementById('recoveryForm') || window.location.pathname.includes('/recuperar-cuenta')) return 'recuperar';
        if (document.getElementById('loginForm')) return 'login';
        if (document.getElementById('registerForm')) return 'register';
        const path = window.location.pathname;
        if (path.includes('/admin/usuarios')) return 'adminUsuario';
        if (path.includes('/editor/lecciones')) return 'editorLeccion';
        return null;
    }

    function isUserAuthenticated() {
        if (typeof window.HANDAPP_AUTHENTICATED === 'boolean') return window.HANDAPP_AUTHENTICATED;
        if (document.querySelector('[data-authenticated="true"]')) return true;
        if (document.getElementById('userMenuToggle')) return true;
        if (document.getElementById('lesson-card') || document.getElementById('li-stage-host') || document.querySelector('.mascots-construccion')) return true;
        return false;
    }

    function injectStyles() {
        if (document.getElementById('handapp-mascot3d-styles')) return;
        const style = document.createElement('style');
        style.id = 'handapp-mascot3d-styles';
        style.textContent = `
            .seal-wrap, .duck-wrap, .mascot-wrap, .li-m3d-slot {
                position: relative !important;
                display: inline-flex !important;
                align-items: center;
                justify-content: center;
                cursor: grab;
                user-select: none;
                -webkit-user-select: none;
                perspective: 760px;
            }
            .seal-wrap:active, .duck-wrap:active, .mascot-wrap:active, .li-m3d-slot:active { cursor: grabbing; }
            .mascot-3d-canvas {
                width: 100% !important;
                height: 100% !important;
                display: block;
                pointer-events: auto;
                filter: drop-shadow(0 12px 22px rgba(15, 23, 42, 0.28));
                transition: filter 0.25s ease;
                will-change: transform;
            }
            .seal-wrap:hover .mascot-3d-canvas,
            .duck-wrap:hover .mascot-3d-canvas,
            .mascot-wrap:hover .mascot-3d-canvas,
            .handapp-side-dock__stage:hover .mascot-3d-canvas {
                filter: drop-shadow(0 16px 28px rgba(99, 102, 241, 0.38));
            }
            .mascot-svg-hidden {
                position: absolute !important; width: 0 !important; height: 0 !important;
                opacity: 0 !important; pointer-events: none !important; overflow: hidden !important;
            }
            .handapp-side-dock {
                position: fixed; z-index: 9990;
                display: flex; flex-direction: column; align-items: center;
                pointer-events: none;
                transition: transform 0.35s cubic-bezier(.2,.8,.2,1), opacity 0.3s ease;
            }
            .handapp-side-dock--left { left: 22px; bottom: 68px; }
            .handapp-side-dock--right { right: 22px; bottom: 76px; }
            .handapp-side-dock.is-form-mode.handapp-side-dock--left { left: 3vw; bottom: 50%; transform: translateY(52%); }
            .handapp-side-dock.is-form-mode.handapp-side-dock--right { right: 3vw; bottom: 50%; transform: translateY(52%); }
            .handapp-side-dock.is-minimized .handapp-side-dock__stage,
            .handapp-side-dock.is-minimized .handapp-side-dock__bubble { display: none !important; }
            .handapp-side-dock__stage {
                width: 215px; height: 230px; position: relative; pointer-events: auto; cursor: pointer; perspective: 800px;
            }
            .handapp-side-dock__bar {
                display: flex; align-items: center; gap: 6px; margin-top: -6px; pointer-events: auto;
                background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(10px);
                border: 1px solid rgba(99, 102, 241, 0.28); padding: 4px 12px; border-radius: 999px;
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.14);
            }
            html[data-theme="dark"] .handapp-side-dock__bar {
                background: rgba(30, 23, 41, 0.92); border-color: rgba(167, 139, 250, 0.35);
            }
            .handapp-side-dock__name {
                font-family: 'Inter', sans-serif; font-size: 0.76rem; font-weight: 800;
                letter-spacing: 0.06em; text-transform: uppercase; color: #6366f1;
            }
            html[data-theme="dark"] .handapp-side-dock__name { color: #c4b5fd; }
            .handapp-side-dock--right .handapp-side-dock__name { color: #d97706; }
            html[data-theme="dark"] .handapp-side-dock--right .handapp-side-dock__name { color: #fbbf24; }
            .handapp-side-dock__toggle {
                border: none; background: rgba(99, 102, 241, 0.14); color: inherit;
                width: 20px; height: 20px; border-radius: 50%;
                font-size: 12px; font-weight: 800; line-height: 1; cursor: pointer; display: grid; place-items: center;
            }
            .handapp-side-dock__bubble {
                position: absolute; bottom: 236px; width: 245px; padding: 12px 15px;
                border-radius: 18px; background: rgba(255, 255, 255, 0.97);
                border: 1.5px solid rgba(99, 102, 241, 0.38);
                box-shadow: 0 14px 32px rgba(15, 23, 42, 0.22);
                color: #1e293b; font-family: 'Inter', sans-serif;
                font-size: 0.82rem; font-weight: 600; line-height: 1.42;
                pointer-events: auto; opacity: 0;
                transform: translateY(8px) scale(0.95);
                transition: opacity 0.25s ease, transform 0.25s ease;
                z-index: 10;
            }
            .handapp-side-dock--right .handapp-side-dock__bubble { border-color: rgba(245, 158, 11, 0.45); }
            html[data-theme="dark"] .handapp-side-dock__bubble {
                background: rgba(28, 22, 43, 0.97); color: #f4efff;
                border-color: rgba(167, 139, 250, 0.45);
            }
            .handapp-side-dock__speaker {
                display: block; font-size: 0.7rem; font-weight: 800;
                text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 4px; color: #6366f1;
            }
            .handapp-side-dock--right .handapp-side-dock__speaker { color: #d97706; }
            html[data-theme="dark"] .handapp-side-dock--right .handapp-side-dock__speaker { color: #fbbf24; }
            .handapp-side-dock--left .handapp-side-dock__bubble { left: 4px; border-bottom-left-radius: 4px; }
            .handapp-side-dock--right .handapp-side-dock__bubble { right: 4px; border-bottom-right-radius: 4px; }
            .handapp-side-dock__bubble.show { opacity: 1; transform: translateY(0) scale(1); }

            @media (max-width: 1100px) {
                .handapp-side-dock__stage { width: 155px; height: 168px; }
                .handapp-side-dock__bubble { bottom: 175px; width: 195px; font-size: 0.75rem; }
            }
            @media (max-width: 760px) {
                .handapp-side-dock__stage { width: 105px; height: 115px; }
                .handapp-side-dock__bubble { bottom: 120px; width: 160px; font-size: 0.7rem; padding: 8px 10px; }
            }
        `;
        document.head.appendChild(style);
    }

    function drawStar(ctx, cx, cy, radius, rot, color) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? radius : radius * 0.44;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = color || '#fbbf24';
        ctx.shadowColor = color || '#fbbf24';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
    }

    function isImgReady(img) {
        return img && img.complete && img.naturalWidth > 0;
    }

    function selectPoseImage(inst, now) {
        const set = loadedImages[inst.type];
        const t = now * 0.001 + inst.phaseOffset;
        const moodActive = inst.mood !== 'default' && (!inst.moodUntil || now < inst.moodUntil);
        const isSpeaking = now < (inst.speakingUntil || 0);

        if (moodActive) {
            if (inst.mood === 'sad' && isImgReady(set.sad)) return set.sad;
            if ((inst.mood === 'happy' || inst.mood === 'celebrate') && isImgReady(set.happy)) {
                if (inst.type === 'lulu' && isImgReady(set.handsUp)) {
                    return Math.sin(t * 9.5) > -0.25 ? set.happy : set.handsUp;
                }
                if (inst.type === 'mili' && isSpeaking && isImgReady(set.talkClosed)) {
                    return (Math.sin(t * 18) + Math.sin(t * 11)) > -0.1 ? set.happy : set.talkClosed;
                }
                return set.happy;
            }
            if (inst.mood === 'wave') {
                if (inst.type === 'mili' && isImgReady(set.wave)) {
                    if (isSpeaking && isImgReady(set.talkClosed)) {
                        return (Math.sin(t * 19) + Math.sin(t * 12)) > -0.15 ? set.wave : set.talkClosed;
                    }
                    return set.wave;
                }
                if (inst.type === 'lulu' && isImgReady(set.wave) && isImgReady(set.handsUp)) {
                    return Math.sin(t * 10.5) > 0 ? set.handsUp : set.wave;
                }
            }
        }

        // Mili mueve la boca al salir sus globos; Lulú solo mueve las manitos (pico cerrado)
        if (isSpeaking) {
            if (inst.type === 'mili') {
                const mouthOpen = (Math.sin(t * 21) + Math.sin(t * 13) * 0.7) > -0.1;
                if (mouthOpen && isImgReady(set.front)) return set.front;
                if (!mouthOpen && isImgReady(set.talkClosed)) return set.talkClosed;
            } else if (inst.type === 'lulu') {
                const bothHands = Math.sin(t * 9.0) > 0;
                if (bothHands && isImgReady(set.handsUp)) return set.handsUp;
                if (isImgReady(set.wave)) return set.wave;
            }
        }

        const rect = inst.canvas.getBoundingClientRect();
        const centerX = rect.left + rect.width * 0.5;
        const dx = pointer.x - centerX;
        const normDx = dx / Math.max(window.innerWidth * 0.35, 180) + inst.userYaw;

        if (normDx < -0.30 && isImgReady(set.left)) return set.left;
        if (normDx > 0.30 && isImgReady(set.right)) return set.right;

        if (inst.type === 'mili') {
            return isImgReady(set.talkClosed) ? set.talkClosed : set.front;
        }
        if (inst.type === 'lulu') {
            const idleWave = Math.sin(t * 0.85) > 0.82;
            if (idleWave && isImgReady(set.handsUp)) return set.handsUp;
            return isImgReady(set.wave) ? set.wave : set.front;
        }
        return set.front;
    }

    function renderInstance(inst, now) {
        const { ctx, canvas, width: w, height: h, phaseOffset } = inst;
        const t = now * 0.001 + phaseOffset;
        const elapsed = (now - inst.reactionStart) * 0.001;
        const isSpeaking = now < (inst.speakingUntil || 0);

        if (inst.mood !== 'default' && inst.moodUntil && now >= inst.moodUntil) {
            inst.mood = 'default';
            inst.moodUntil = 0;
        }

        ctx.clearRect(0, 0, w, h);

        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const relX = Math.max(-1, Math.min(1, (pointer.x - cx) / Math.max(window.innerWidth * 0.5, 200))) + inst.userYaw;
        const relY = Math.max(-1, Math.min(1, (pointer.y - cy) / Math.max(window.innerHeight * 0.5, 200))) + inst.userPitch;

        let floatY = Math.sin(t * 2.6) * (h * 0.024);
        let scaleX = 1 + Math.sin(t * 2.6) * 0.016;
        let scaleY = 1 - Math.sin(t * 2.6) * 0.016;
        let rotZ = Math.sin(t * 1.7) * 0.024 + relX * 0.04;

        if (isSpeaking && inst.mood !== 'sad') {
            if (inst.type === 'mili') {
                floatY -= Math.abs(Math.sin(t * 11.5)) * (h * 0.018);
                scaleY += Math.sin(t * 19) * 0.012;
                rotZ += Math.sin(t * 4.2) * 0.035;
            } else {
                floatY -= Math.abs(Math.sin(t * 7.5)) * (h * 0.026);
                rotZ += Math.sin(t * 8.5) * 0.065;
            }
        }

        if (inst.mood === 'wave') {
            floatY -= Math.abs(Math.sin(t * 5.2)) * (h * 0.042);
            rotZ += Math.sin(t * 8.2) * (inst.type === 'lulu' ? 0.085 : 0.065);
        } else if (inst.mood === 'happy') {
            const hop = Math.abs(Math.sin(elapsed * Math.PI * 2.8));
            floatY -= hop * (h * 0.095);
            scaleX = 1 + Math.sin(elapsed * Math.PI * 5.6) * 0.045;
            scaleY = 1 - Math.sin(elapsed * Math.PI * 5.6) * 0.045;
            rotZ += Math.sin(elapsed * Math.PI * 3.2) * 0.06;
        } else if (inst.mood === 'celebrate') {
            const hop = Math.abs(Math.sin(t * 6.2));
            floatY -= hop * (h * 0.115);
            scaleX = 1 + Math.sin(t * 12.4) * 0.04;
            scaleY = 1 - Math.sin(t * 12.4) * 0.04;
            rotZ += Math.sin(t * 5.5) * 0.095;
        } else if (inst.mood === 'sad') {
            floatY = h * 0.04 + Math.sin(t * 1.4) * (h * 0.008);
            scaleX = 1.02;
            scaleY = 0.96;
            rotZ = (elapsed < 0.7 ? Math.sin(elapsed * Math.PI * 7) * 0.08 : 0) + Math.sin(t * 1.6) * 0.035;
        }

        const tiltY = Math.max(-20, Math.min(20, relX * 16)) + inst.spinDeg;
        const tiltX = Math.max(-14, Math.min(14, -relY * 12 + (inst.mood === 'sad' ? -8 : 0)));
        canvas.style.transform = `perspective(760px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`;

        const heightLift = Math.max(0, -floatY / (h * 0.14));
        const shadowScale = Math.max(0.65, 1 - heightLift * 0.28);
        ctx.save();
        const shadowGrad = ctx.createRadialGradient(w * 0.5, h * 0.93, 2, w * 0.5, h * 0.93, w * 0.34 * shadowScale);
        shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
        shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.93, w * 0.33 * shadowScale, h * 0.055 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const poseImg = selectPoseImage(inst, now);
        if (isImgReady(poseImg)) {
            ctx.save();
            ctx.translate(w * 0.5, h * 0.51 + floatY);
            ctx.rotate(rotZ);
            ctx.scale(scaleX, scaleY);
            const drawSize = Math.min(w, h) * 0.92;
            ctx.drawImage(poseImg, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
            ctx.restore();
        }

        if (inst.mood === 'sad') {
            ctx.save();
            ctx.fillStyle = 'rgba(96, 165, 250, 0.85)';
            const tearY = (h * 0.49) + ((t * 36) % (h * 0.18));
            ctx.beginPath();
            ctx.ellipse(w * 0.31, tearY, w * 0.022, h * 0.036, 0, 0, Math.PI * 2);
            ctx.ellipse(w * 0.69, tearY + h * 0.03, w * 0.022, h * 0.036, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        if (inst.mood === 'celebrate' || inst.mood === 'happy') {
            const starCount = inst.mood === 'celebrate' ? 6 : 4;
            const palette = ['#fbbf24', '#2eddcf', '#8b5cf6', '#38bdf8'];
            for (let s = 0; s < starCount; s++) {
                const angle = t * 2.5 + (s * Math.PI * 2) / starCount;
                const sx = w * 0.5 + Math.cos(angle) * (w * 0.43);
                const sy = h * 0.17 + Math.sin(angle) * (h * 0.09) + floatY * 0.5;
                const sr = Math.max(4, w * 0.05);
                drawStar(ctx, sx, sy, sr, t * 2.8 + s, palette[s % palette.length]);
            }
        }
    }

    function createMascotInstance(container, type, options = {}) {
        if (!container || container.dataset.mascot3dReady === 'true') return null;
        container.dataset.mascot3dReady = 'true';

        container.querySelectorAll('svg, img').forEach((el) => el.classList.add('mascot-svg-hidden'));

        const width = Math.max(container.clientWidth || 120, 56);
        const height = Math.max(container.clientHeight || 120, 56);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const canvas = document.createElement('canvas');
        canvas.className = 'mascot-3d-canvas';
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.title = (type === 'mili' ? 'Mili' : 'Lulú') + ' — Haz clic para saludar';

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        container.appendChild(canvas);

        const nowInit = performance.now();
        const initialMood = options.initialMood || container.getAttribute('data-initial-mood') || 'wave';
        const state = {
            type, container, canvas, ctx, width, height, dpr, options,
            mood: initialMood,
            moodUntil: initialMood === 'wave' ? nowInit + 2600 : (initialMood === 'default' ? 0 : nowInit + 15000),
            speakingUntil: 0,
            phaseOffset: type === 'lulu' ? 1.6 : 0,
            reactionStart: nowInit,
            spinDeg: 0,
            userYaw: options.initialYaw || 0,
            userPitch: 0
        };

        let dragging = false, moved = false, lastX = 0, lastY = 0;

        canvas.addEventListener('pointerdown', (e) => {
            dragging = true; moved = false; lastX = e.clientX; lastY = e.clientY;
            canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - lastX, dy = e.clientY - lastY;
            if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
            state.userYaw = Math.max(-1.2, Math.min(1.2, state.userYaw + dx * 0.012));
            state.userPitch = Math.max(-0.6, Math.min(0.6, state.userPitch + dy * 0.01));
            lastX = e.clientX; lastY = e.clientY;
        });
        canvas.addEventListener('pointerup', () => {
            dragging = false;
            if (!moved) {
                const nowClick = performance.now();
                state.spinDeg = 360;
                state.mood = 'wave';
                state.moodUntil = nowClick + 2200;
                state.speakingUntil = nowClick + 2400;
                state.reactionStart = nowClick;
                if (typeof options.onClick === 'function') options.onClick(state);
            }
        });

        if (window.ResizeObserver) {
            const ro = new ResizeObserver(() => {
                const nw = container.clientWidth, nh = container.clientHeight;
                if (nw > 0 && nh > 0 && (nw !== state.width || nh !== state.height)) {
                    state.width = nw; state.height = nh;
                    canvas.width = nw * state.dpr; canvas.height = nh * state.dpr;
                    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
                }
            });
            ro.observe(container);
        }

        instances.push(state);
        return state;
    }

    function createOppositeScreenCompanions(formType) {
        if (document.getElementById('handapp-dock-mili')) return;

        const isFormMode = Boolean(formType);
        const formDlg = formType ? FORM_DIALOGUES[formType] : null;
        let initialMili = FRASES_GENERAL_MILI[0];
        let initialLulu = FRASES_GENERAL_LULU[0];

        if (formDlg) {
            const params = new URLSearchParams(window.location.search);
            if (formType === 'login' && (params.has('error') || document.querySelector('.alert.err.show'))) {
                initialMili = formDlg.error.mili; initialLulu = formDlg.error.lulu;
            } else if (formType === 'login' && params.has('registrado')) {
                initialMili = formDlg.registrado.mili; initialLulu = formDlg.registrado.lulu;
            } else if (formType === 'login' && params.has('recuperado')) {
                initialMili = formDlg.recuperado.mili; initialLulu = formDlg.recuperado.lulu;
            } else if (formType === 'login' && params.has('requerido')) {
                initialMili = formDlg.requerido.mili; initialLulu = formDlg.requerido.lulu;
            } else if (formType === 'login' && params.has('logout')) {
                initialMili = formDlg.logout.mili; initialLulu = formDlg.logout.lulu;
            } else {
                initialMili = formDlg.initial.mili; initialLulu = formDlg.initial.lulu;
            }
        }

        const configs = [
            {
                id: 'handapp-dock-mili', type: 'mili', name: 'Mili',
                speakerLabel: 'Mili te aconseja:',
                sideClass: 'handapp-side-dock--left',
                phrases: FRASES_GENERAL_MILI, initialText: initialMili, initialYaw: 0.22
            },
            {
                id: 'handapp-dock-lulu', type: 'lulu', name: 'Lulú',
                speakerLabel: 'Lulú te recuerda:',
                sideClass: 'handapp-side-dock--right',
                phrases: FRASES_GENERAL_LULU, initialText: initialLulu, initialYaw: -0.22
            }
        ];

        configs.forEach((cfg, idx) => {
            const dock = document.createElement('aside');
            dock.id = cfg.id;
            dock.className = `handapp-side-dock ${cfg.sideClass}` + (isFormMode ? ' is-form-mode' : '');

            const bubble = document.createElement('div');
            bubble.className = 'handapp-side-dock__bubble';

            const speakerEl = document.createElement('strong');
            speakerEl.className = 'handapp-side-dock__speaker';
            speakerEl.textContent = cfg.speakerLabel;

            const textEl = document.createElement('span');
            textEl.textContent = cfg.initialText;
            bubble.appendChild(speakerEl);
            bubble.appendChild(textEl);

            const stage = document.createElement('div');
            stage.className = 'handapp-side-dock__stage';

            const bar = document.createElement('div');
            bar.className = 'handapp-side-dock__bar';
            const nameSpan = document.createElement('span');
            nameSpan.className = 'handapp-side-dock__name';
            nameSpan.textContent = cfg.name;

            const minBtn = document.createElement('button');
            minBtn.type = 'button';
            minBtn.className = 'handapp-side-dock__toggle';
            minBtn.textContent = '–';
            minBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const minimized = dock.classList.toggle('is-minimized');
                minBtn.textContent = minimized ? '+' : '–';
            });

            bar.appendChild(nameSpan);
            bar.appendChild(minBtn);
            dock.appendChild(bubble);
            dock.appendChild(stage);
            dock.appendChild(bar);
            document.body.appendChild(dock);

            let phraseIdx = 0, bubbleTimer = null, instRef = null;

            const setSay = (msg, persistent = isFormMode, customSpeakMs) => {
                textEl.textContent = msg;
                bubble.classList.add('show');
                const speakMs = customSpeakMs || Math.min(4600, Math.max(2400, String(msg || '').length * 46));
                if (instRef) instRef.speakingUntil = performance.now() + speakMs;
                if (bubbleTimer) clearTimeout(bubbleTimer);
                if (!persistent) {
                    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), Math.max(4800, speakMs + 400));
                }
            };

            const inst = createMascotInstance(stage, cfg.type, {
                initialMood: 'wave',
                initialYaw: cfg.initialYaw,
                onClick: () => {
                    if (isFormMode && formDlg) {
                        setSay(cfg.type === 'mili' ? formDlg.initial.mili : formDlg.initial.lulu, true);
                    } else {
                        phraseIdx = (phraseIdx + 1) % cfg.phrases.length;
                        setSay(cfg.phrases[phraseIdx], false);
                    }
                }
            });
            instRef = inst;
            dockControllers[cfg.type] = { setSay, inst };

            if (isFormMode) {
                setSay(cfg.initialText, true);
            } else {
                setTimeout(() => {
                    inst.mood = 'wave';
                    inst.moodUntil = performance.now() + 2600;
                    setSay(cfg.initialText, false);
                }, 650 + idx * 600);
            }
        });

        if (isFormMode && formDlg && formDlg.fields) {
            document.querySelectorAll('input, select, textarea').forEach((inp) => {
                const fieldKey = inp.name || inp.id;
                const handleFieldFocus = () => {
                    const pair = formDlg.fields[fieldKey] || formDlg.fields[inp.id];
                    if (!pair) return;
                    if (dockControllers.mili) dockControllers.mili.setSay(pair.mili, true);
                    if (dockControllers.lulu) dockControllers.lulu.setSay(pair.lulu, true);
                };
                inp.addEventListener('focus', handleFieldFocus);
            });
        }
    }

    function animate(now) {
        requestAnimationFrame(animate);
        for (let i = instances.length - 1; i >= 0; i--) {
            const inst = instances[i];
            if (!inst.container || !inst.container.isConnected) {
                instances.splice(i, 1);
                continue;
            }
            inst.userYaw *= 0.97;
            inst.userPitch *= 0.95;
            inst.spinDeg *= 0.86;
            if (Math.abs(inst.spinDeg) < 0.4) inst.spinDeg = 0;
            renderInstance(inst, now);
        }
    }

    function mountIn(rootEl) {
        const scope = rootEl || document;
        scope.querySelectorAll('.seal-wrap, [data-mascot3d="mili"]').forEach((el) => {
            createMascotInstance(el, 'mili', {
                initialYaw: 0.16,
                initialMood: el.getAttribute('data-initial-mood') || 'wave'
            });
        });
        scope.querySelectorAll('.duck-wrap, [data-mascot3d="lulu"]').forEach((el) => {
            createMascotInstance(el, 'lulu', {
                initialYaw: -0.16,
                initialMood: el.getAttribute('data-initial-mood') || 'wave'
            });
        });
    }

    function mountAllMascots() {
        injectStyles();
        const formType = detectFormType();
        const loggedIn = isUserAuthenticated();
        if (!loggedIn && !formType) {
            document.querySelectorAll('.mascot-duo, .mascot-note, .handapp-side-dock').forEach((el) => {
                el.style.display = 'none';
            });
            return;
        }
        mountIn(document);
        const constructionWraps = document.querySelectorAll('.mascots-construccion .mascot-wrap');
        if (constructionWraps.length >= 2) {
            createMascotInstance(constructionWraps[0], 'mili', { initialMood: 'wave' });
            createMascotInstance(constructionWraps[1], 'lulu', { initialMood: 'wave' });
        }
        createOppositeScreenCompanions(formType);
    }

    function init() {
        preloadSprites();
        mountAllMascots();
        requestAnimationFrame(animate);
    }

    window.HandAppMascots3D = {
        setMood(mood, durationMs) {
            const now = performance.now();
            const dur = durationMs || (mood === 'celebrate' ? 3600 : (mood === 'sad' ? 3200 : 2600));
            instances.forEach((inst) => {
                inst.mood = mood;
                inst.moodUntil = mood === 'default' ? 0 : now + dur;
                inst.reactionStart = now;
            });
        },
        sayBubble(who, text, durationMs) {
            const now = performance.now();
            const dur = durationMs || 2800;
            if (text && dockControllers[who]) {
                dockControllers[who].setSay(text, false, dur);
            }
            instances.forEach((inst) => {
                if (!who || inst.type === who) {
                    inst.speakingUntil = Math.max(inst.speakingUntil || 0, now + dur);
                }
            });
        },
        announceResult(gano, titulo, score) {
            const mood = gano ? 'celebrate' : 'sad';
            this.setMood(mood, 12000);
            const miliMsg = gano
                ? `¡Wuuujuuu! 🎉 ¡Ganaste "${titulo}" con ${score}/100! ¡Qué orgullo!`
                : `¡Ay no! 😢 Sacaste ${score}/100 en "${titulo}". ¡Intentémoslo juntos otra vez!`;
            const luluMsg = gano
                ? `🙌✨ ¡Increíble! *mueve sus manitos celebrando tu victoria en LSC*`
                : `🥺💙 *baja sus manitos con tristeza* ¡Sé que en el próximo intento ganarás!`;
            if (dockControllers.mili) dockControllers.mili.setSay(miliMsg, false, 4500);
            if (dockControllers.lulu) dockControllers.lulu.setSay(luluMsg, false, 4500);
        },
        mountIn: mountIn,
        onGoogleStep(stepName, email) {
            const recDlg = FORM_DIALOGUES.recuperar && FORM_DIALOGUES.recuperar.steps ? FORM_DIALOGUES.recuperar.steps[stepName] : null;
            if (!recDlg) return;
            const miliMsg = email && stepName === 'verificado'
                ? `¡Identidad verificada como ${email}! ✅ Entra directo con Google o define tu nueva contraseña.`
                : recDlg.mili;
            if (dockControllers.mili) {
                dockControllers.mili.setSay(miliMsg, true);
                dockControllers.mili.inst.mood = stepName === 'verificado' ? 'celebrate' : 'happy';
                dockControllers.mili.inst.moodUntil = performance.now() + 3000;
                dockControllers.mili.inst.reactionStart = performance.now();
            }
            if (dockControllers.lulu) {
                dockControllers.lulu.setSay(recDlg.lulu, true);
                dockControllers.lulu.inst.mood = stepName === 'verificado' ? 'celebrate' : 'happy';
                dockControllers.lulu.inst.moodUntil = performance.now() + 3000;
                dockControllers.lulu.inst.reactionStart = performance.now();
            }
        },
        onSocialRegister(provider) {
            const socDlg = FORM_DIALOGUES.register && FORM_DIALOGUES.register.social ? FORM_DIALOGUES.register.social[provider] : null;
            if (!socDlg) return;
            if (dockControllers.mili) {
                dockControllers.mili.setSay(socDlg.mili, true);
                dockControllers.mili.inst.mood = 'celebrate';
                dockControllers.mili.inst.moodUntil = performance.now() + 3500;
                dockControllers.mili.inst.reactionStart = performance.now();
            }
            if (dockControllers.lulu) {
                dockControllers.lulu.setSay(socDlg.lulu, true);
                dockControllers.lulu.inst.mood = 'celebrate';
                dockControllers.lulu.inst.moodUntil = performance.now() + 3500;
                dockControllers.lulu.inst.reactionStart = performance.now();
            }
        },
        refresh: mountAllMascots
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
