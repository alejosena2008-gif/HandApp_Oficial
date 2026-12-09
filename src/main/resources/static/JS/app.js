/**
 * HandApp - Interacciones Únicas
 * JavaScript para animaciones y funcionalidades avanzadas
 */

// ============================================
// CURSOR PERSONALIZADO
// ============================================
class CustomCursor {
    constructor() {
        this.cursor = document.querySelector('.custom-cursor');
        this.follower = document.querySelector('.cursor-follower');
        
        if (!this.cursor || !this.follower) return;
        
        this.cursorPos = { x: 0, y: 0 };
        this.followerPos = { x: 0, y: 0 };
        
        this.init();
    }
    
    init() {
        // Detectar si es dispositivo táctil
        if ('ontouchstart' in window) {
            this.cursor.style.display = 'none';
            this.follower.style.display = 'none';
            return;
        }
        
        document.addEventListener('mousemove', (e) => {
            this.cursorPos.x = e.clientX;
            this.cursorPos.y = e.clientY;
        });
        
        // Efectos hover
        const hoverElements = document.querySelectorAll('a, button, input, .feature-card, .game-card, .dropdown-item');
        
        hoverElements.forEach(el => {
            el.addEventListener('mouseenter', () => {
                this.cursor.classList.add('hover');
                this.follower.classList.add('hover');
            });
            
            el.addEventListener('mouseleave', () => {
                this.cursor.classList.remove('hover');
                this.follower.classList.remove('hover');
            });
        });
        
        this.animate();
    }
    
    animate() {
        // Cursor principal - seguimiento instantáneo
        this.cursor.style.left = `${this.cursorPos.x}px`;
        this.cursor.style.top = `${this.cursorPos.y}px`;
        
        // Follower - seguimiento suave
        this.followerPos.x += (this.cursorPos.x - this.followerPos.x) * 0.15;
        this.followerPos.y += (this.cursorPos.y - this.followerPos.y) * 0.15;
        
        this.follower.style.left = `${this.followerPos.x}px`;
        this.follower.style.top = `${this.followerPos.y}px`;
        
        requestAnimationFrame(() => this.animate());
    }
}

// ============================================
// PARTÍCULAS DE FONDO
// ============================================
class ParticleSystem {
    constructor() {
        this.container = document.getElementById('particles');
        if (!this.container) return;
        
        this.particleCount = 30;
        this.init();
    }
    
    init() {
        for (let i = 0; i < this.particleCount; i++) {
            this.createParticle(i);
        }
    }
    
    createParticle(index) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Posición aleatoria
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100 + 100}%`;
        
        // Tamaño aleatorio
        const size = Math.random() * 4 + 2;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        
        // Delay aleatorio para la animación
        particle.style.animationDelay = `${Math.random() * 15}s`;
        particle.style.animationDuration = `${15 + Math.random() * 10}s`;
        
        this.container.appendChild(particle);
    }
}

// ============================================
// NAVEGACIÓN CON SCROLL
// ============================================
class Navigation {
    constructor() {
        this.header = document.getElementById('header');
        this.mobileMenuToggle = document.getElementById('mobileMenuToggle');
        this.mobileMenu = document.getElementById('mobileMenu');
        this.searchToggle = document.getElementById('searchToggle');
        this.searchContainer = document.getElementById('searchContainer');
        this.searchClose = document.getElementById('searchClose');
        this.searchInput = document.getElementById('searchInput');
        
        this.init();
    }
    
    init() {
        const authenticated = this.searchContainer?.dataset.authenticated === 'true';

        if (!authenticated) {
            this.searchToggle?.addEventListener('click', () => {
                this.searchContainer?.classList.add('locked');
            });
        }

        // Scroll handler
        this.handleScroll();
        window.addEventListener('scroll', () => this.handleScroll(), { passive: true });
        
        // Mobile menu
        if (this.mobileMenuToggle && this.mobileMenu) {
            this.mobileMenuToggle.addEventListener('click', () => this.toggleMobileMenu());
            
            // Cerrar menú al hacer clic en enlaces
            this.mobileMenu.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => this.closeMobileMenu());
            });
        }
        
        // Search functionality
        if (authenticated && this.searchToggle && this.searchContainer) {
            this.searchToggle.addEventListener('click', () => this.openSearch());
            this.searchClose?.addEventListener('click', () => this.closeSearch());
            
            // Cerrar con Escape
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    this.closeSearch();
                    this.closeMobileMenu();
                }
            });
        }
        
        // Accordions móviles
        this.initMobileAccordions();
        
        // Dropdown keyboard navigation
        this.initDropdownKeyboard();
    }
    
    handleScroll() {
        const scrollY = window.scrollY;
        
        if (scrollY > 50) {
            this.header?.classList.add('scrolled');
        } else {
            this.header?.classList.remove('scrolled');
        }
    }
    
    toggleMobileMenu() {
        this.mobileMenuToggle.classList.toggle('active');
        this.mobileMenu.classList.toggle('active');
        document.body.style.overflow = this.mobileMenu.classList.contains('active') ? 'hidden' : '';
    }
    
    closeMobileMenu() {
        this.mobileMenuToggle?.classList.remove('active');
        this.mobileMenu?.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    openSearch() {
        this.searchContainer.classList.add('active');
        if (this.searchInput) {
            this.searchInput.removeAttribute('readonly');
            this.searchInput.focus();
        }
    }
    
    closeSearch() {
        this.searchContainer?.classList.remove('active');
        if (this.searchInput) {
            this.searchInput.value = '';
            this.searchInput.setAttribute('readonly', 'readonly');
        }
        const drop = document.getElementById('handappSearchDropdown');
        if (drop) drop.style.display = 'none';
    }
    
    initMobileAccordions() {
        const accordions = document.querySelectorAll('.mobile-accordion');
        
        accordions.forEach(accordion => {
            const trigger = accordion.querySelector('.mobile-accordion-trigger');
            
            trigger?.addEventListener('click', () => {
                // Cerrar otros
                accordions.forEach(a => {
                    if (a !== accordion) a.classList.remove('active');
                });
                
                accordion.classList.toggle('active');
            });
        });
    }
    
    initDropdownKeyboard() {
        const dropdownTriggers = document.querySelectorAll('.dropdown-trigger');
        
        dropdownTriggers.forEach(trigger => {
            trigger.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const parent = trigger.closest('.has-dropdown');
                    parent?.classList.toggle('dropdown-open');
                }
            });
        });
    }
}

// ============================================
// ANIMACIÓN DE MANO EN HERO
// ============================================
class HandAnimation {
    constructor() {
        this.hand = document.getElementById('animatedHand');
        this.letterDisplay = document.getElementById('currentLetter');
        
        if (!this.hand || !this.letterDisplay) return;
        
        this.letters = ['A', 'B', 'C', 'H', 'O', 'L', 'A'];
        this.currentIndex = 0;
        this.handPositions = {
            'A': { thumb: 100, index: 30, middle: 20, ring: 30, pinky: 50 },
            'B': { thumb: 100, index: 30, middle: 20, ring: 30, pinky: 50 },
            'C': { thumb: 80, index: 50, middle: 40, ring: 50, pinky: 60 },
            'H': { thumb: 100, index: 30, middle: 20, ring: 100, pinky: 100 },
            'O': { thumb: 60, index: 60, middle: 60, ring: 60, pinky: 60 },
            'L': { thumb: 35, index: 30, middle: 100, ring: 100, pinky: 100 }
        };
        
        this.init();
    }
    
    init() {
        this.animateLetter();
        setInterval(() => this.animateLetter(), 2000);
    }
    
    animateLetter() {
        const letter = this.letters[this.currentIndex];
        const positions = this.handPositions[letter] || this.handPositions['A'];
        
        // Actualizar display de letra con animación
        this.letterDisplay.style.transform = 'scale(0.8)';
        this.letterDisplay.style.opacity = '0';
        
        setTimeout(() => {
            this.letterDisplay.textContent = letter;
            this.letterDisplay.style.transform = 'scale(1)';
            this.letterDisplay.style.opacity = '1';
        }, 200);
        
        // Animar dedos
        const fingers = this.hand.querySelectorAll('.finger');
        fingers.forEach((finger, index) => {
            const fingerNames = ['thumb', 'index', 'middle', 'ring', 'pinky'];
            const rotation = (positions[fingerNames[index]] - 50) * 0.5;
            finger.style.transition = 'transform 0.5s ease-out';
            finger.style.transformOrigin = 'center bottom';
            finger.style.transform = `rotate(${rotation}deg)`;
        });
        
        this.currentIndex = (this.currentIndex + 1) % this.letters.length;
    }
}

// ============================================
// CONTADOR ANIMADO DE ESTADÍSTICAS
// ============================================
class StatsCounter {
    constructor() {
        this.stats = document.querySelectorAll('.stat-number[data-count]');
        this.animated = false;
        
        if (this.stats.length === 0) return;
        
        this.init();
    }
    
    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !this.animated) {
                    this.animated = true;
                    this.animateAll();
                }
            });
        }, { threshold: 0.5 });
        
        this.stats.forEach(stat => observer.observe(stat));
    }
    
    animateAll() {
        this.stats.forEach(stat => {
            const target = parseInt(stat.dataset.count, 10);
            this.animateCounter(stat, target);
        });
    }
    
    animateCounter(element, target) {
        const duration = 2000;
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out)
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(target * easeOut);
            
            element.textContent = current;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.textContent = target;
            }
        };
        
        requestAnimationFrame(animate);
    }
}

// ============================================
// ANIMACIONES DE SCROLL (AOS alternativo)
// ============================================
class ScrollAnimations {
    constructor() {
        this.elements = document.querySelectorAll('[data-aos]');
        
        if (this.elements.length === 0) return;
        
        this.init();
    }
    
    init() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('aos-animate');
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });
        
        this.elements.forEach(el => observer.observe(el));
    }
}

// ============================================
// SMOOTH SCROLL PARA ENLACES INTERNOS
// ============================================
class SmoothScroll {
    constructor() {
        this.init();
    }
    
    init() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                const href = anchor.getAttribute('href');
                if (href === '#') return;
                
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    
                    const headerHeight = document.querySelector('.header')?.offsetHeight || 0;
                    const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight - 20;
                    
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }
}

// ============================================
// EFECTO PARALLAX PARA EL HERO
// ============================================
class ParallaxEffect {
    constructor() {
        this.floatingHands = document.querySelectorAll('.floating-hand');
        this.heroGradient = document.querySelector('.hero-gradient');
        
        if (this.floatingHands.length === 0) return;
        
        this.init();
    }
    
    init() {
        window.addEventListener('scroll', () => this.handleScroll(), { passive: true });
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e), { passive: true });
    }
    
    handleScroll() {
        const scrollY = window.scrollY;
        
        this.floatingHands.forEach(hand => {
            const speed = parseFloat(hand.dataset.speed) || 1;
            hand.style.transform = `translateY(${scrollY * speed * 0.1}px)`;
        });
        
        if (this.heroGradient) {
            this.heroGradient.style.transform = `translateY(${scrollY * 0.3}px)`;
        }
    }
    
    handleMouseMove(e) {
        const { clientX, clientY } = e;
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;
        
        const moveX = (clientX - centerX) / centerX;
        const moveY = (clientY - centerY) / centerY;
        
        this.floatingHands.forEach((hand, index) => {
            const intensity = (index + 1) * 10;
            hand.style.transform = `translate(${moveX * intensity}px, ${moveY * intensity}px)`;
        });
    }
}

// ============================================
// TIPEO ANIMADO (Typewriter Effect)
// ============================================
class TypeWriter {
    constructor(element, words, wait = 3000) {
        this.element = element;
        this.words = words;
        this.txt = '';
        this.wordIndex = 0;
        this.wait = parseInt(wait, 10);
        this.isDeleting = false;
        
        this.type();
    }
    
    type() {
        const current = this.wordIndex % this.words.length;
        const fullTxt = this.words[current];
        
        if (this.isDeleting) {
            this.txt = fullTxt.substring(0, this.txt.length - 1);
        } else {
            this.txt = fullTxt.substring(0, this.txt.length + 1);
        }
        
        this.element.innerHTML = `<span class="txt">${this.txt}</span>`;
        
        let typeSpeed = 100;
        
        if (this.isDeleting) {
            typeSpeed /= 2;
        }
        
        if (!this.isDeleting && this.txt === fullTxt) {
            typeSpeed = this.wait;
            this.isDeleting = true;
        } else if (this.isDeleting && this.txt === '') {
            this.isDeleting = false;
            this.wordIndex++;
            typeSpeed = 500;
        }
        
        setTimeout(() => this.type(), typeSpeed);
    }
}

// ============================================
// EFECTO RIPPLE EN BOTONES
// ============================================
class RippleEffect {
    constructor() {
        this.init();
    }
    
    init() {
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.createRipple(e, btn));
        });
    }
    
    createRipple(event, button) {
        const ripple = document.createElement('span');
        const rect = button.getBoundingClientRect();
        
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        ripple.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            left: ${x}px;
            top: ${y}px;
            background: rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            transform: scale(0);
            animation: ripple-animation 0.6s ease-out;
            pointer-events: none;
        `;
        
        button.style.position = 'relative';
        button.style.overflow = 'hidden';
        button.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);
    }
}

// Agregar estilos de ripple
const rippleStyles = document.createElement('style');
rippleStyles.textContent = `
    @keyframes ripple-animation {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(rippleStyles);

// ============================================
// MAGNETIC BUTTONS (efecto magnético)
// ============================================
class MagneticButtons {
    constructor() {
        this.buttons = document.querySelectorAll('.btn-primary, .btn-large');
        
        if (this.buttons.length === 0 || 'ontouchstart' in window) return;
        
        this.init();
    }
    
    init() {
        this.buttons.forEach(btn => {
            btn.addEventListener('mousemove', (e) => this.handleMouseMove(e, btn));
            btn.addEventListener('mouseleave', (e) => this.handleMouseLeave(e, btn));
        });
    }
    
    handleMouseMove(e, btn) {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
    }
    
    handleMouseLeave(e, btn) {
        btn.style.transform = 'translate(0, 0)';
    }
}

// ============================================
// TEXT REVEAL ON SCROLL
// ============================================
class TextReveal {
    constructor() {
        this.elements = document.querySelectorAll('.hero-title .title-line');
        
        if (this.elements.length === 0) return;
        
        this.init();
    }
    
    init() {
        // Ya se animan con CSS, pero podemos agregar más efectos
        this.elements.forEach((el, index) => {
            el.style.animationDelay = `${0.1 + index * 0.15}s`;
        });
    }
}

// ============================================
// SEARCH FUNCTIONALITY
// ============================================
class SearchFunctionality {
    constructor() {
        this.searchInput = document.getElementById('searchInput');
        this.searchContainer = document.getElementById('searchContainer');

        if (!this.searchInput) return;

        // Catálogo público de sugerencias reales de HandApp (NUNCA incluye códigos secretos)
        this.publicItems = [
            { icon: '🎬', title: 'Biblioteca de Señas en Video', desc: 'Videos reales de señas LSC por categoría', url: '/biblioteca', keys: 'biblioteca videos senas hola gracias adios' },
            { icon: '📚', title: 'Todas las Lecciones LSC', desc: 'Ruta completa de aprendizaje interactivo', url: '/estudiante/lecciones', keys: 'lecciones cursos aprender estudiar' },
            { icon: '👋', title: 'Lección 1 · Saludos y Cortesía', desc: 'Hola, Buenos días, Gracias, Por favor', url: '/estudiante/lecciones/1', keys: 'saludos hola buenos dias gracias cortesia' },
            { icon: '🔢', title: 'Lección 2 · Números del 1 al 10', desc: 'Configuraciones numéricas en LSC', url: '/estudiante/lecciones/2', keys: 'numeros contar uno dos tres cinco diez' },
            { icon: '🎨', title: 'Lección 3 · Colores en LSC', desc: 'Rojo, azul, amarillo, verde, negro, blanco', url: '/estudiante/lecciones/3', keys: 'colores rojo azul amarillo verde negro blanco' },
            { icon: '👨‍👩‍👧‍👦', title: 'Lección 4 · Mi Familia', desc: 'Mamá, papá, hermanos, familia', url: '/estudiante/lecciones/4', keys: 'familia mama papa hermano hijo abuelo' },
            { icon: '😄', title: 'Lección 5 · Emociones', desc: 'Feliz, triste, enojado, amor, sorpresa', url: '/estudiante/lecciones/5', keys: 'emociones feliz triste enojado amor sorpresa' },
            { icon: '🏡', title: 'Lección 6 · Vida Cotidiana', desc: 'Casa, aprender, ayudar, comer, agua', url: '/estudiante/lecciones/6', keys: 'cotidiana frases casa aprender ayudar comer agua' },
            { icon: '🎮', title: 'Arcade HandApp (5 Juegos LSC)', desc: 'Cine Señas, Relámpago, Lluvia, Memorama y Frases', url: '/juegos', keys: 'juegos arcade cine lluvia relampago memorama frases jugar' },
            { icon: '🔤', title: 'Abecedario Dactilológico LSC', desc: 'Todas las letras de la A a la Z en LSC', url: '/abecedario', keys: 'abecedario letras deletreo dactilologico' },
            { icon: '🤖', title: 'Traductor IA en Tiempo Real', desc: 'Reconocimiento de señas con cámara e IA', url: '/traductor', keys: 'traductor camara ia inteligencia artificial' }
        ];

        this.init();
    }

    init() {
        // Bloquear autocompletado de contraseñas del navegador (Chrome/Opera/Edge)
        this.searchInput.setAttribute('autocomplete', 'new-password');
        this.searchInput.setAttribute('data-lpignore', 'true');
        this.searchInput.addEventListener('pointerdown', () => {
            if (!this.searchInput.disabled) this.searchInput.removeAttribute('readonly');
        });
        this.searchInput.addEventListener('focus', () => {
            if (!this.searchInput.disabled) {
                this.searchInput.removeAttribute('readonly');
                this.renderSuggestions();
            }
        });

        // Contenedor de sugerencias reales de HandApp
        let dropdown = document.getElementById('handappSearchDropdown');
        if (!dropdown && this.searchContainer) {
            dropdown = document.createElement('div');
            dropdown.id = 'handappSearchDropdown';
            dropdown.style.cssText = `
                display: none;
                position: absolute;
                top: calc(100% + 10px);
                right: 0;
                width: min(350px, 88vw);
                max-height: 360px;
                overflow-y: auto;
                padding: 8px;
                border-radius: 18px;
                background: var(--theme-surface, #171627);
                border: 1.5px solid rgba(99, 102, 241, 0.35);
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.38);
                z-index: 99999;
                font-family: 'Inter', sans-serif;
            `;
            this.searchContainer.style.position = 'relative';
            this.searchContainer.appendChild(dropdown);
        }
        this.dropdown = dropdown;

        this.searchInput.addEventListener('input', () => this.renderSuggestions());

        // Cerrar sugerencias al hacer clic fuera
        document.addEventListener('click', (e) => {
            if (this.dropdown && this.searchContainer && !this.searchContainer.contains(e.target)) {
                this.dropdown.style.display = 'none';
            }
        });

        // Enter: código secreto /09 o búsqueda en biblioteca
        this.searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const query = this.searchInput.value.trim();
                if (query === '/09') {
                    e.preventDefault();
                    window.location.href = '/09';
                    return;
                }
                if (query) {
                    window.location.href = `/biblioteca?buscar=${encodeURIComponent(query)}`;
                }
            }
        });
    }

    renderSuggestions() {
        if (!this.dropdown) return;
        const raw = this.searchInput.value.trim();

        // Código secreto: SOLO visible si escribe exactamente /09 (nunca en sugerencias públicas)
        if (raw === '/09') {
            this.dropdown.innerHTML = `
                <a href="/09" style="display:block;padding:13px 15px;border-radius:13px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#4f46e5 0%,#0d9488 55%,#ec4899 100%);border:1px solid rgba(251,207,232,0.75);">
                    <div style="font-size:0.68rem;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#fbcfe8;">✨ Código Secreto</div>
                    <div style="font-size:0.95rem;font-weight:800;margin-top:2px;">/09 · Para María Alejandra 💖</div>
                    <div style="font-size:0.74rem;opacity:0.92;margin-top:2px;">Haz clic o presiona Enter para abrir →</div>
                </a>
            `;
            this.dropdown.style.display = 'block';
            return;
        }

        // Si empieza por "/" (escribiendo un código secreto), no revelar ningún código ni sugerencia
        if (raw.startsWith('/')) {
            this.dropdown.style.display = 'none';
            return;
        }

        const q = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const matches = q
            ? this.publicItems.filter((it) => {
                const hay = (it.title + ' ' + it.desc + ' ' + it.keys).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                return hay.includes(q);
            })
            : this.publicItems.slice(0, 5);

        if (!matches.length) {
            this.dropdown.innerHTML = `
                <a href="/biblioteca?buscar=${encodeURIComponent(raw)}" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;text-decoration:none;color:var(--theme-text,#f8fafc);font-size:0.84rem;font-weight:600;">
                    <span>🔍</span>
                    <span>Buscar «${raw.replace(/</g, '&lt;')}» en la Biblioteca de Señas →</span>
                </a>
            `;
            this.dropdown.style.display = 'block';
            return;
        }

        this.dropdown.innerHTML = matches.slice(0, 6).map((it) => `
            <a href="${it.url}" style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;text-decoration:none;color:var(--theme-text,#f8fafc);transition:background 0.15s;"
               onmouseover="this.style.background='rgba(99,102,241,0.16)'" onmouseout="this.style.background='transparent'">
                <span style="font-size:1.2rem;flex-shrink:0;">${it.icon}</span>
                <span style="display:flex;flex-direction:column;line-height:1.28;">
                    <strong style="font-size:0.84rem;">${it.title}</strong>
                    <span style="font-size:0.72rem;color:var(--theme-muted,#94a3b8);">${it.desc}</span>
                </span>
            </a>
        `).join('');
        this.dropdown.style.display = 'block';
    }
}

// ============================================
// INICIALIZACIÓN
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // Inicializar todos los módulos
    new CustomCursor();
    new ParticleSystem();
    new Navigation();
    new HandAnimation();
    new StatsCounter();
    new ScrollAnimations();
    new SmoothScroll();
    new ParallaxEffect();
    new RippleEffect();
    new MagneticButtons();
    new TextReveal();
    new SearchFunctionality();
    
    // Preloader (opcional)
    document.body.classList.add('loaded');
    
    console.log('🤟 HandApp initialized successfully!');
});

// ============================================
// UTILIDADES
// ============================================

// Debounce function para optimizar eventos
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Throttle function para limitar ejecuciones
function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Detectar preferencia de movimiento reducido
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (prefersReducedMotion) {
    console.log('Reduced motion preference detected. Some animations disabled.');
}

// Exportar utilidades para uso externo
window.HandApp = {
    debounce,
    throttle,
    prefersReducedMotion
};