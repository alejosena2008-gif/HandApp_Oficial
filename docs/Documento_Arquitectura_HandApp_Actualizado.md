# 🏛️ ARQUITECTURA DEL SISTEMA — HANDAPP
**Sistema de Información para el Aprendizaje y Traducción de Lengua de Señas Colombiana (LSC)**  
**Bogotá D.C. — Servicio Nacional de Aprendizaje (SENA)**  
**Coordinación de Tecnología e Innovación — Tecnólogo en Análisis y Desarrollo de Software (ADSO 228118)**

**Elaboró:**
* Alejandro Mora
* Katherin Torrez
* Dilan Ospina

---

**Versión:** `V-06-2026`

> Queda prohibido cualquier tipo de explotación y, en particular, la reproducción, distribución, comunicación pública y/o transformación, total o parcial, por cualquier medio, de este documento sin el previo consentimiento expreso, protegido bajo la **Ley 23 de 1982**, conocida como la *"Ley de Derechos de Autor Colombiana"*.

---

## 📋 CONTROL DE CAMBIOS

| VERSIÓN | FECHA | RESPONSABLE | DESCRIPCIÓN |
| :---: | :---: | :--- | :--- |
| **V-01** | 10-03-2026 | Scrum Master | Desarrollo inicial del sistema. Se implementó parcialmente el abecedario, el traductor aún no era funcional y no existían los módulos de lecciones ni de registro de usuarios. |
| **V-02** | 24-04-2026 | Scrum Master | Se completó la estructura del abecedario. Se inició el desarrollo de la interfaz; las lecciones aún no estaban implementadas y se ajustaron los formularios de registro. |
| **V-03** | 18-06-2026 | Scrum Master | Se incorporó el diseño CSS3 y se organizaron las plantillas HTML5. Se implementó el prototipo inicial del traductor con MediaPipe. |
| **V-04** | 15-07-2026 | Scrum Master | Se habilitaron las primeras lecciones y el sistema de registro de usuarios con Spring Boot. El traductor quedó operativo y se realizaron mejoras generales en navegación. |
| **V-05** | 23-08-2026 | Scrum Master | Se integró el traductor dentro del sistema web, se amplió la biblioteca de señas y se incorporaron los paneles de Administrador y Editor con generación de reportes. |
| **V-06** | 30-11-2026 | Equipo Scrum HandApp | Integración híbrida **Spring Boot + Django + MySQL**, encriptación **BCrypt**, login/registro con **Google y Apple**, recuperación de cuenta con Google, asignación automática de roles por dominio (`@handapp.com` y `@editorhand.com`), **6 lecciones interactivas con 8 formatos distintos**, mini-juegos (**Memoria** y **Contrarreloj**), mascotas 3D interactivas (**Mili y Lulú**), pantalla de carga en video y **Chatbot IA de LSC con Google Gemini API**. |

---

## 📑 TABLA DE CONTENIDO

1. **Introducción**
   * Alcance del proyecto
   * Propósito y Objetivo general
   * Objetivos específicos
   * Glosario Técnico y Especificación del Lenguaje
   * Relación con otros documentos
2. **Levantamiento de Información**
   * Planteamiento y descripción del problema
   * Método de recolección de información y análisis
   * Contexto del sistema y descripción por módulos
   * Metodología de desarrollo (Scrum), Sprints y Stakeholders
3. **Requerimientos del Sistema**
   * Requisitos Funcionales (`RF-01` a `RF-24`) — 100% Completados
   * Requisitos No Funcionales (`RNF-01` a `RNF-15`) — 100% Completados
   * Reglas de negocio y seguridad por dominios
   * Historias de Usuario y Estrategia de Control de Versiones (Git / GitHub)
4. **Arquitectura de Base de Datos (MySQL / MariaDB)**
   * Modelo Conceptual y Modelo Relacional (`usuarios`, `lecciones`, `progreso_estudiante`)
   * Tamaño, Performance y Tiempos de Respuesta
5. **Modelado del Sistema (UML) y Macro Arquitectura**
   * Vista Lógica (Arquitectura Multicapa Spring Boot + Django IA)
   * Vista Física y de Despliegue
   * Vista de Procesos
6. **Atributos y Normas de Calidad del Software**
   * Atributos de Calidad (Calidad, Usabilidad, Eficiencia, Seguridad, Confiabilidad, Mantenibilidad)
   * Aplicación de Normas Internacionales **ISO/IEC 25010** e **ISO/IEC 9126**

---

## 1. INTRODUCCIÓN

El presente proyecto consiste en el desarrollo de **HandApp**, una plataforma web educativa e inclusiva orientada a la enseñanza, práctica y traducción de la **Lengua de Señas Colombiana (LSC)**, con el propósito de facilitar el aprendizaje interactivo y promover la inclusión social entre personas sordas y oyentes.

La plataforma integra múltiples módulos especializados:
* **6 Lecciones Interactivas Multi-Formato** (con 8 dinámicas distintas: tarjetas 3D con voz, deletreo dactilológico con fotos reales, emparejamiento, secuencias de movimiento, decodificador visual, memoria, espejo de cámara y retos situacionales).
* **Arcade de Mini-Juegos LSC** (*Memoria Visual* y *Reto Contrarreloj de 45 segundos*).
* **Abecedario Interactivo LSC** con las 27 letras (A–Z incluyendo la Ñ) y vista modal.
* **Biblioteca de Señas en Video** con barra de búsqueda global y filtros por categoría.
* **Traductor de Señas con Inteligencia Artificial en Tiempo Real** mediante cámara web (**Django + MediaPipe + RandomForest `modelo_lsc.pkl`**) y síntesis de voz.
* **Chatbot Asistente IA especializado en LSC** conectado a la **API de Google Gemini (`gemini-2.0-flash`)**.
* **Asistentes Virtuales 3D (Mili y Lulú)** con seguimiento de cursor parallax y diálogos contextuales en formularios.
* **Paneles de Gestión por Rol en MySQL:** Panel de Administrador (`@handapp.com`) y Panel de Editor (`@editorhand.com`) con reportes estadísticos multicriterio exportables a **PDF, Excel y Word**.

El proyecto se desarrolló aplicando las fases del ciclo de vida del software (**análisis, planeación, ejecución y evaluación**) bajo el marco ágil **Scrum**.

### 1.1 Propósito y Objetivo General
Desarrollar un sistema web interactivo para el aprendizaje y traducción de la Lengua de Señas Colombiana (LSC) mediante lecciones multi-formato, un abecedario digital, una biblioteca con buscador, un asistente conversacional con IA Gemini y un sistema de visión artificial para detección de señas en tiempo real que facilite el aprendizaje y promueva la inclusión social.

### 1.2 Objetivos Específicos
1. Analizar las necesidades comunicativas y pedagógicas de los usuarios interesados en aprender Lengua de Señas Colombiana (LSC).
2. Diseñar una interfaz moderna, accesible y adaptable (con modo claro/oscuro, pantalla de carga en video y mascotas 3D guía **Mili y Lulú**).
3. Implementar 6 módulos de lecciones interactivas con 8 formatos pedagógicos diferentes, un abecedario digital de 27 letras y mini-juegos de práctica.
4. Desarrollar e integrar un motor de visión artificial en **Python (Django + MediaPipe + scikit-learn)** para la detección y traducción de señas de la mano en tiempo real con síntesis de voz.
5. Integrar un **Chatbot de Inteligencia Artificial con Google Gemini API** especializado en resolver dudas sobre señas, gramática y cultura sorda colombiana.
6. Implementar un sistema de autenticación seguro en **MySQL** con encriptación **BCrypt**, acceso social (**Google / Apple**), asignación de roles por dominio (`@handapp.com` y `@editorhand.com`) y paneles de reportes estadísticos multicriterio.
7. Realizar pruebas funcionales, de integración, rendimiento y usabilidad de la plataforma.

### 1.3 Alcance
El proyecto comprende una plataforma web educativa enfocada en la enseñanza de la Lengua de Señas Colombiana (LSC). Permite a los usuarios autenticados acceder a 6 lecciones multi-formato organizadas progresivamente, consultar el abecedario interactivo de 27 letras, explorar la biblioteca de señas con barra de búsqueda, practicar en el traductor de cámara con IA y consultar al Chatbot Gemini LSC. Incluye bloqueo de seguridad para visitantes no autenticados, panel administrativo para gestión de usuarios y exportación de reportes, y panel editorial para gestión de lecciones y métricas de desempeño.

### 1.4 Glosario Técnico y Especificación de Tecnologías
* **DAS:** Documento de Arquitectura de Software.
* **Spring Boot (Java):** Framework backend principal encargado de la seguridad (`Spring Security`), controladores MVC, servicios de negocio, exportación de reportes (PDF, Excel, Word) y persistencia JPA sobre MySQL en el puerto `8081`.
* **Django (Python 3.12):** Framework backend integrado que gestiona el servicio de visión artificial en tiempo real (`/video` y `/letra`), el puente de plantillas y la integración con modelos de Machine Learning.
* **MySQL / MariaDB (XAMPP):** Sistema Gestor de Base de Datos Relacional (puerto `3306`, base de datos `handapp`) donde se almacenan las tablas `usuarios`, `lecciones` y `progreso_estudiante`.
* **MediaPipe & scikit-learn (`modelo_lsc.pkl`):** Tecnologías de visión por computador e Inteligencia Artificial que detectan los 21 puntos articulares de la mano y clasifican la seña realizada frente a la cámara.
* **Google Gemini API (`gemini-2.0-flash`):** Modelo de Inteligencia Artificial Generativa integrado en `/api/chatbot` para responder consultas sobre Lengua de Señas Colombiana y deletrear palabras visualmente.
* **Thymeleaf + HTML5 / CSS3 / JavaScript (ES6):** Tecnologías de Front-End utilizadas para renderizar vistas dinámicas, animaciones 3D de Mili y Lulú, modo claro/oscuro y juegos interactivos.
* **BCrypt (`$2a$10$`):** Algoritmo de hashing criptográfico utilizado para almacenar las contraseñas de forma segura en MySQL.
* **Product Backlog & Scrum:** Marco de trabajo ágil estructurado en 4 Sprints, 12 Historias de Usuario y 24 Issues técnicos en GitHub.
* **Modelo Multicapa (N-Tier):** Arquitectura que separa la Capa de Presentación (Templates/Static), Capa de Controladores/API, Capa de Lógica de Negocio (Services/IA) y Capa de Persistencia de Datos (Repositories/MySQL).

### 1.5 Relación con Otros Documentos
1. **Documento de Planificación Ágil ([`docs/Sprints_Historias_Issues_HandApp.md`](Sprints_Historias_Issues_HandApp.md)):** Registra los 4 Sprints, las 12 Historias de Usuario en formato oficial SENA ADSO con criterios Gherkin y los 24 Issues de GitHub.
2. **Script de Base de Datos ([`database/HandApp.sql`](../database/HandApp.sql)):** Contiene la estructura DDL y DML oficial de las tablas `usuarios`, `lecciones` y `progreso_estudiante` en MySQL.
3. **Documento de Diseño Funcional y Mockups:** Representa las interfaces de usuario, el flujo de autenticación con Google/Apple, el laboratorio de lecciones multi-formato, los paneles de Administrador y Editor y los asistentes 3D Mili y Lulú.

---

## 2. LEVANTAMIENTO DE INFORMACIÓN Y DESCRIPCIÓN DE MÓDULOS

### 2.1 Método de Recolección y Análisis
Se seleccionó la **encuesta estructurada** porque permite recopilar información de múltiples usuarios de manera ágil para identificar necesidades, intereses y barreras en el aprendizaje de la Lengua de Señas Colombiana (LSC). El análisis demostró que los usuarios requieren plataformas visuales, gamificadas (estilo Duolingo) y con retroalimentación práctica en cámara e inteligencia artificial, evitando métodos puramente teóricos.

### 2.2 Planteamiento del Problema
En Colombia existen barreras comunicativas significativas entre la población oyente y la comunidad sorda debido a la escasez de herramientas digitales accesibles, interactivas y gratuitas para aprender la **Lengua de Señas Colombiana (LSC)**. Esta brecha dificulta la inclusión en entornos educativos, laborales y sociales. **HandApp** resuelve esta problemática ofreciendo un ecosistema web gamificado con visión artificial y asistencia por IA.

### 2.3 Descripción General del Sistema por Módulos

1. **Módulo de Autenticación, Acceso Social y Control de Roles por Dominio:**
   Permite el registro e inicio de sesión seguro con contraseñas encriptadas en **BCrypt**, registro e inicio rápido con **Google** y **Apple**, y **Recuperación de Cuenta con Google** (`/recuperar-cuenta`). Asigna automáticamente los permisos según el dominio del correo:
   * `@handapp.com` ➔ Rol **`ADMINISTRADOR`** (redirige a `/admin/panel`).
   * `@editorhand.com` ➔ Rol **`EDITOR`** (redirige a `/editor/panel`).
   * Otros dominios ➔ Rol **`ESTUDIANTE`** (acceso a módulos de aprendizaje).
   Además, bloquea todos los apartados y la barra de búsqueda si el visitante no ha iniciado sesión, y reproduce el video oficial de pantalla de carga (`pantalla_carga.mp4`) al entrar a cada sección.

2. **Módulo de Lecciones Interactivas Multi-Formato y Arcade de Juegos:**
   Ofrece **6 lecciones completas** (*1. Saludos y Cortesía, 2. Números del 1 al 10, 3. Colores en LSC, 4. Mi Familia, 5. Emociones y Expresiones, 6. Frases y Vida Cotidiana*). Cada lección integra **8 formatos interactivos distintos**:
   * Tarjetas 3D giratorias con síntesis de voz (`Flashcards 3D`).
   * Deletreo dactilológico con fotos reales del abecedario LSC.
   * Emparejamiento interactivo de señas y movimientos.
   * Constructor de secuencias paso a paso (`Paso 1 → Paso 2 → Paso 3`).
   * Decodificador visual de palabras en señas.
   * Tablero de Memoria Visual 4×2.
   * Estación de práctica corporal con espejo de cámara web en vivo.
   * Retos situacionales de conversación y cultura sorda.
   Incluye además el **Modo Arcade** con **Juego de Memoria LSC** y **Reto Contrarreloj de 45 segundos**.

3. **Módulo de Seguimiento y Progreso en MySQL:**
   Registra automáticamente en la tabla `progreso_estudiante` las lecciones completadas, el puntaje obtenido (`0–100`), la pregunta/etapa actual y la fecha de última actividad.

4. **Módulo de Traductor IA con Detección de Movimientos de Manos (`/traductor`):**
   Impulsado por **Django + MediaPipe (`hand_landmarker.task`) + RandomForest (`modelo_lsc.pkl`)**. Captura el video de la cámara web en tiempo real, dibuja los 21 puntos articulares de la mano, detecta la letra en LSC con su porcentaje de confianza, confirma la seña tras mantenerla 1.5 segundos, construye palabras/frases y las pronuncia en voz alta mediante síntesis de voz (`Text-to-Speech`).

5. **Módulo de Chatbot IA Gemini LSC y Mascotas 3D (Mili y Lulú):**
   * **Chatbot IA Gemini (`/api/chatbot`):** Asistente conversacional flotante conectado a **Google Gemini API (`gemini-2.0-flash`)** y a un motor experto local de LSC que responde dudas sobre señas, gramática y cultura sorda, y deletrea palabras mostrando las fotografías reales de las señas dentro del chat.
   * **Mascotas 3D (Mili y Lulú):** La foca azul **Mili** (izquierda) y el pato amarillo **Lulú** (derecha) acompañan al usuario con rotación 3D parallax y burbujas de diálogo contextuales en cada campo de los formularios.

6. **Módulo de Administración (`@handapp.com`) y Módulo de Edición (`@editorhand.com`):**
   * **Panel Administrador (`/admin/panel` y `/admin/reportes`):** Gestión CRUD de usuarios en MySQL, métricas porcentuales de distribución por rol, **filtros multicriterio configurables** (búsqueda por texto + filtro por rol), cálculo de promedio de notas y exportación de reportes en **PDF, Excel y Word**.
   * **Panel Editor (`/editor/panel` y `/editor/reportes`):** Gestión CRUD de lecciones LSC (`Publicada` / `Borrador`) y dashboard estadístico con gráficos circulares (**Donut Charts**) de porcentaje de completado, puntaje promedio e intentos por lección.

### 2.4 Identificación de Stakeholders y Responsabilidades

| STAKEHOLDER / ROL | DESCRIPCIÓN | ESCENARIO EN HANDAPP | CASOS DE USO PRINCIPALES |
| :--- | :--- | :--- | :--- |
| **Administrador (`@handapp.com`)** | Encargado de supervisar la seguridad, gestionar cuentas de usuarios y auditar reportes globales de la plataforma. | Ingresa con correo `@handapp.com` a `/admin/panel` y `/admin/reportes`. | • Crear, editar, filtrar y eliminar usuarios en MySQL.<br>• Consultar métricas porcentuales por rol.<br>• Aplicar filtros multicriterio y exportar reportes en **PDF, Excel y Word**. |
| **Editor de Contenido (`@editorhand.com`)** | Responsable de estructurar, crear, publicar y evaluar el desempeño pedagógico de las lecciones de LSC. | Ingresa con correo `@editorhand.com` a `/editor/panel` y `/editor/reportes`. | • Crear, editar, publicar/archivar y eliminar lecciones LSC.<br>• Asignar plantillas interactivas y orden.<br>• Consultar gráficos circulares (*Donut Charts*) de porcentaje de completado y puntaje promedio por lección. |
| **Estudiante / Usuario Registrado** | Persona interesada en aprender y practicar Lengua de Señas Colombiana de forma interactiva. |Se registra con correo o Google/Apple e ingresa a los módulos educativos. | • Consultar Abecedario (27 letras) y Biblioteca de Señas con buscador.<br>• Realizar las 6 lecciones multi-formato y mini-juegos.<br>• Usar el Traductor IA por cámara y el Chatbot Gemini LSC. |
| **Equipo Scrum (Desarrolladores / Scrum Master)** | Equipo responsable del análisis, diseño, construcción, pruebas y despliegue de HandApp. | Gestión del repositorio GitHub, ejecución de los 4 Sprints y mantenimiento de la arquitectura. | • Desarrollar backend Spring Boot + Django IA.<br>• Administrar base de datos MySQL y modelos MediaPipe.<br>• Gestionar Milestones, Historias de Usuario e Issues. |

---

## 3. REQUISITOS DEL SISTEMA

### Control del Documento de Requisitos

| Campo | Detalle |
| :--- | :--- |
| **Proyecto** | HandApp — Plataforma de Aprendizaje y Traducción LSC |
| **Versión** | 2.0 (V-06-2026) |
| **Fecha de Actualización** | 30 - 11 - 2026 |
| **Elaborado por** | Equipo Scrum HandApp (Alejandro Mora, Katherin Torrez, Dilan Ospina) |
| **Estado General** | **100% Implementado y Verificado** |

### 3.1 Requisitos Funcionales (RF)

| Código | Nombre del Requisito | Descripción | Prioridad | Estado |
| :---: | :--- | :--- | :---: | :---: |
| **RF-01** | **Registro de Usuarios y Roles por Dominio** | El sistema permite registrar usuarios en MySQL con encriptación BCrypt, acceso con Google/Apple y asignación automática de rol (`@handapp.com` → Admin, `@editorhand.com` → Editor, otros → Estudiante). | Alta | **Completado** |
| **RF-02** | **Inicio de Sesión y Redirección por Rol** | El sistema autentica credenciales contra MySQL y redirige automáticamente a `/admin/panel`, `/editor/panel` o `/` según el rol del usuario. | Alta | **Completado** |
| **RF-03** | **Recuperación de Cuenta con Google** | El sistema permite verificar la identidad del usuario con su cuenta de Google en `/recuperar-cuenta` y restablecer su contraseña en MySQL. | Alta | **Completado** |
| **RF-04** | **Abecedario Interactivo LSC** | El sistema permite consultar y aprender las 27 letras del abecedario en Lengua de Señas Colombiana (`A–Z` incluyendo `Ñ`) con vista modal ampliada. | Media | **Completado** |
| **RF-05** | **Catálogo Visual de Imágenes LSC** | El sistema muestra fotografías reales de cada letra del abecedario LSC desde `/IMG/abecedario/` tanto en el abecedario como en los ejercicios y el chatbot. | Media | **Completado** |
| **RF-06** | **Catálogo de 6 Lecciones LSC** | El sistema dispone de 6 lecciones publicadas en MySQL (*Saludos, Números, Colores, Familia, Emociones y Vida Cotidiana*) accesibles desde el menú y `/estudiante/lecciones`. | Alta | **Completado** |
| **RF-07** | **Control de Progreso en MySQL** | El sistema registra y actualiza en la tabla `progreso_estudiante` el estado de completado, puntaje (`0–100`), experiencia (`XP`) y fecha de finalización. | Alta | **Completado** |
| **RF-08** | **Bloqueo de Apartados sin Sesión** | El sistema bloquea Abecedario, Biblioteca, Lecciones, Juegos, Traductor y Barra de Búsqueda a visitantes no autenticados, mostrando modal de acceso y redirigiendo a `/login?requerido=1`. | Alta | **Completado** |
| **RF-09** | **Actividades Multi-Formato y Arcade** | Cada lección integra 8 formatos interactivos (Tarjetas 3D, Deletreo LSC, Emparejamiento, Secuencias, Decodificador, Memoria, Cámara y Retos) más Arcade de Memoria y Contrarreloj. | Alta | **Completado** |
| **RF-10** | **Validación Interactiva en Tiempo Real** | El sistema valida instantáneamente cada respuesta o movimiento del estudiante, otorgando puntos XP, racha de aciertos (`🔥`) y retroalimentación sonora/visual. | Alta | **Completado** |
| **RF-11** | **Pantalla de Resultados y Calificación** | Al finalizar cada lección, el sistema presenta el trofeo, puntaje sobre 100, XP acumulada y persiste la nota automáticamente en MySQL. | Alta | **Completado** |
| **RF-12** | **Biblioteca de Señas en Video** | El sistema permite explorar una biblioteca de señas en video organizada por categorías (*Saludos, Emociones, Números, Familia, Colores*). | Media | **Completado** |
| **RF-13** | **Barra de Búsqueda Global y Local** | El sistema permite buscar señas desde el encabezado principal o dentro de `/biblioteca` con filtrado instantáneo. | Media | **Completado** |
| **RF-14** | **Descripción Pedagógica de Señas** | Cada tarjeta 3D, video y respuesta del chatbot muestra la descripción detallada de configuración manual, orientación y expresión facial. | Media | **Completado** |
| **RF-15** | **Consulta de Avances del Estudiante** | El estudiante visualiza su porcentaje de avance y estado de completado en el menú de lecciones y en `/estudiante/lecciones`. | Alta | **Completado** |
| **RF-16** | **Acceso Exclusivo Panel Administrador** | El sistema habilita `/admin/panel` exclusivamente para usuarios autenticados con rol `ADMINISTRADOR` (`@handapp.com`). | Alta | **Completado** |
| **RF-17** | **Consulta y Filtrado de Usuarios** | El administrador visualiza la tabla de usuarios registrados con buscador instantáneo, filtro por rol y barras porcentuales de distribución. | Alta | **Completado** |
| **RF-18** | **CRUD Completo de Usuarios** | El administrador puede crear, editar y eliminar usuarios en MySQL validando la coherencia entre el rol y el dominio del correo. | Alta | **Completado** |
| **RF-19** | **Panel Editor y CRUD de Lecciones** | El editor (`@editorhand.com`) cuenta con `/editor/panel` para crear, modificar, publicar/archivar y eliminar lecciones LSC en MySQL. | Alta | **Completado** |
| **RF-20** | **Reportes Multicriterio y Estadísticas** | El sistema genera reportes con **filtros multicriterio configurables** (texto + rol), exportación a **PDF, Excel y Word** (`/admin/reportes`) y gráficas circulares estadísticas (`/editor/reportes`). | Alta | **Completado** |
| **RF-21** | **Cierre de Sesión Seguro** | El sistema permite cerrar la sesión activa en cualquier momento mediante `/logout`, limpiando las credenciales y redirigiendo a `/login?logout`. | Media | **Completado** |
| **RF-22** | **Traductor IA en Cámara Web** | El sistema detecta las señas de la mano en tiempo real mediante **Django + MediaPipe + `modelo_lsc.pkl`**, forma palabras y las reproduce con síntesis de voz. | Alta | **Completado** |
| **RF-23** | **Chatbot IA Gemini sobre LSC** | El sistema integra un asistente conversacional (`/api/chatbot`) conectado a **Google Gemini API** capaz de explicar señas y deletrear palabras con imágenes reales de LSC. | Alta | **Completado** |
| **RF-24** | **Mascotas 3D (Mili y Lulú) y Video de Carga** | El sistema despliega a las mascotas 3D Mili y Lulú con seguimiento de cursor y frases guía en formularios, además del video `pantalla_carga.mp4` al cambiar de apartado. | Media | **Completado** |

### 3.2 Requisitos No Funcionales (RNF)

| Código | Categoría | Descripción | Prioridad | Estado |
| :---: | :--- | :--- | :---: | :---: |
| **RNF-01** | **Usabilidad** | La interfaz es intuitiva, gamificada y guiada paso a paso por las mascotas 3D Mili y Lulú. | Alta | **Completado** |
| **RNF-02** | **Accesibilidad** | La aplicación emplea alto contraste, selector de Modo Claro/Oscuro (`tema.css`), síntesis de voz y recursos visuales claros para el aprendizaje de LSC. | Alta | **Completado** |
| **RNF-03** | **Rendimiento** | Las consultas a MySQL responden en menos de `50 ms` y el streaming de video/inferencia IA opera de forma fluida en tiempo real. | Alta | **Completado** |
| **RNF-04** | **Seguridad Criptográfica** | Todas las contraseñas se almacenan encriptadas mediante hashes **BCrypt (`$2a$10$`)** en MySQL; nunca en texto plano. | Alta | **Completado** |
| **RNF-05** | **Autenticación** | Todos los módulos educativos, el traductor y el buscador están protegidos tanto en cliente (`proteccion_y_carga.js`) como en servidor. | Alta | **Completado** |
| **RNF-06** | **Autorización por Rol y Dominio** | Las rutas `/admin/**` y `/editor/**` están restringidas estrictamente a los roles `ADMINISTRADOR` (`@handapp.com`) y `EDITOR` (`@editorhand.com`). | Alta | **Completado** |
| **RNF-07** | **Compatibilidad** | La plataforma funciona en todos los navegadores modernos (Chrome, Opera GX, Edge, Firefox y Safari) con soporte de HTTP Range (206) para video MP4. | Media | **Completado** |
| **RNF-08** | **Adaptabilidad (Responsive)** | Todas las vistas cuentan con diseño adaptable (*Responsive CSS Grid & Flexbox*) y menú móvil tipo acordeón para computadores, tablets y celulares. | Alta | **Completado** |
| **RNF-09** | **Disponibilidad y Tolerancia a Fallos** | El Chatbot Gemini LSC y las lecciones cuentan con motor híbrido que garantiza disponibilidad del 100% incluso ante cortes de red externa. | Alta | **Completado** |
| **RNF-10** | **Mantenibilidad** | El proyecto está organizado limpiamente en carpetas (`database/`, `docs/`, `src/main/java/`, `src/main/PYTHON/`, `src/main/resources/static/` y `templates/`). | Alta | **Completado** |
| **RNF-11** | **Escalabilidad** | La arquitectura desacoplada permite agregar nuevas lecciones desde el Panel Editor y reentrenar el modelo `modelo_lsc.pkl` en `ia_lsc/entrenamiento/`. | Alta | **Completado** |
| **RNF-12** | **Integridad de Datos** | La base de datos MySQL utiliza llaves primarias, llaves foráneas con integridad referencial (`ON DELETE CASCADE`) y restricción única `(estudiante_id, leccion_id)`. | Alta | **Completado** |
| **RNF-13** | **Recuperación** | Respaldo completo del esquema y semilla inicial en [`database/HandApp.sql`](../database/HandApp.sql) y sincronización automática al iniciar el servidor. | Alta | **Completado** |
| **RNF-14** | **Privacidad** | Cumplimiento de principios éticos de ingeniería de software y protección de datos personales de los estudiantes. | Media | **Completado** |
| **RNF-15** | **Consistencia Visual** | Identidad gráfica unificada con paleta institucional (`#6366f1`, `#8b5cf6`, `#2eddcf`), tipografía `Inter` y soporte universal de tema claro/oscuro. | Alta | **Completado** |

---

## 3.3 DIAGRAMAS Y DOCUMENTACIÓN DE CASOS DE USO Y MODELADO UML

### Diagrama 1: Modelo Entidad–Relación (MER) Conceptual
![Modelo Entidad Relación HandApp](diagramas/01_mer.png)

### Diagrama 2: Diagrama de Casos de Uso de Alto Nivel (Administrador, Editor, Estudiante y Visitante)
![Diagrama de Casos de Uso HandApp](diagramas/02_casos_de_uso.png)

### Diagrama 3: Diagrama de Paquetes UML para HandApp
![Diagrama de Paquetes UML HandApp](diagramas/03_paquetes_uml.jpg)

### Diagrama 4: Diagrama de Componentes UML
![Diagrama de Componentes UML HandApp](diagramas/04_componentes_uml.jpg)

### Diagrama 5: Diagrama de Despliegue UML — HandApp
![Diagrama de Despliegue UML HandApp](diagramas/05_despliegue_uml.jpg)

### Diagrama 6: Diagrama de Clases UML
![Diagrama de Clases UML HandApp](diagramas/06_clases_uml.jpg)

---

## 4. MACRO ARQUITECTURA DEL SISTEMA

### 4.1 Vista Lógica (Arquitectura Híbrida Multicapa)
La plataforma **HandApp** implementa una arquitectura multicapa que combina la robustez empresarial de **Spring Boot (Java)** con la potencia de **Django + MediaPipe (Python)** para Inteligencia Artificial:
1. **Capa de Presentación (UI/UX):** Plantillas HTML5/Thymeleaf organizadas por rol (`admin/`, `editor/`, `estudiante/`, `fragments/`), hojas de estilo centralizadas en `static/CSS/`, motor de lecciones multi-formato (`lecciones_interactivas.js`), mascotas 3D (`mascotas3d.js`), guardia de seguridad y video de carga (`proteccion_y_carga.js`) y widget flotante del Chatbot Gemini (`chatbot_lsc.js`).
2. **Capa de Controladores y API REST:**
   * `AuthController`, `HomeController`, `EstudianteController`, `AdminController`, `EditorController`, `TraductorController` y `ChatbotController` (`/api/chatbot`).
   * Endpoints de visión artificial en Django (`/video` para stream MJPEG con landmarks y `/letra` para predicción JSON en tiempo real).
3. **Capa de Lógica de Negocio e Inteligencia Artificial:**
   * `UsuarioService` (validación de dominios `@handapp.com` y `@editorhand.com` + BCrypt), `LeccionService`, `ProgresoEstudianteService` y `ReporteExportService` (generación de documentos PDF con OpenPDF, Excel con Apache POI y Word `.docx`).
   * `PythonProcessManager` y `lsc_camera.py` (inferencia con MediaPipe `hand_landmarker.task` y clasificador `modelo_lsc.pkl`).
4. **Capa de Persistencia de Datos:** Repositorios Spring Data JPA (`UsuarioRepository`, `LeccionRepository`, `ProgresoEstudianteRepository`) y conector TCP nativo (`mysql_db.py`) sobre la base de datos relacional **MySQL (`127.0.0.1:3306/handapp`)**.

### 4.2 Vista Física y de Despliegue
La plataforma opera bajo un esquema **Cliente–Servidor**:
* **Nodo Cliente (Navegador Web Desktop / Móvil):** Ejecuta la interfaz HTML5/CSS3/JS, captura la cámara web para las prácticas, reproduce la síntesis de voz (`Web Speech API`) y se comunica por `HTTP/HTTPS` con el servidor.
* **Nodo Servidor de Aplicación:**
  * **Servidor Principal Web (Puerto `8081`):** Sirve las vistas, gestiona la seguridad, sesiones, reportes exportables y el endpoint `/api/chatbot` conectado a **Google Gemini API**.
  * **Servicio de Visión Artificial Django + MediaPipe (Puerto `5000` / integrado):** Procesa los fotogramas de la mano en tiempo real con `OpenCV`, `MediaPipe` y `scikit-learn`.
* **Nodo Servidor de Base de Datos (MySQL / MariaDB — Puerto `3306`):** Almacena de manera persistente y transaccional las tablas `usuarios`, `lecciones` y `progreso_estudiante` con codificación `utf8mb4`.

### 4.3 Vista de Procesos (Flujo Completo)
El flujo de interacción inicia cuando el visitante ingresa a la página principal de HandApp. Mientras no haya iniciado sesión, puede explorar la portada informativa y consultar al Chatbot IA sobre LSC, pero los apartados de **Abecedario, Biblioteca, Lecciones, Juegos, Traductor y Barra de Búsqueda** permanecen bloqueados por seguridad.
Al registrarse (con correo tradicional o mediante **Google / Apple**) o iniciar sesión, el sistema verifica el dominio del correo:
* Si es **Estudiante**, desbloquea todos los apartados y al navegar entre secciones reproduce el video oficial de pantalla de carga (`pantalla_carga.mp4`). El estudiante recorre las **6 lecciones multi-formato** (superando tarjetas 3D, deletreo, emparejamiento, secuencias, decodificador, memoria, práctica en cámara y retos situacionales), practica en el **Traductor IA** y su puntaje se guarda automáticamente en **MySQL**.
* Si es **Editor (`@editorhand.com`)**, es redirigido a `/editor/panel`, donde crea, edita y publica lecciones y analiza en `/editor/reportes` las gráficas circulares (*Donut Charts*) de completado y promedio de notas.
* Si es **Administrador (`@handapp.com`)**, es redirigido a `/admin/panel`, donde supervisa y administra todos los usuarios, revisa las métricas porcentuales por rol y en `/admin/reportes` aplica **filtros multicriterio configurables** para analizar el rendimiento académico y exportar informes oficiales en **PDF, Excel y Word** para la toma de decisiones.

---

## 5. VISTA DE DATOS (MODELO RELACIONAL MYSQL)

### 5.1 Estructura de Tablas en la Base de Datos `handapp`
1. **Tabla `usuarios`:**
   * `id` (`BIGINT`, PK, Auto Increment)
   * `nombre` (`VARCHAR(100)`, NOT NULL)
   * `correo` (`VARCHAR(150)`, NOT NULL, UNIQUE)
   * `contrasena` (`VARCHAR(255)`, NOT NULL — Hash BCrypt `$2a$10$`)
   * `rol` (`ENUM('ADMINISTRADOR', 'EDITOR', 'ESTUDIANTE')`, NOT NULL)
2. **Tabla `lecciones`:**
   * `id` (`BIGINT`, PK, Auto Increment)
   * `titulo` (`VARCHAR(150)`, NOT NULL)
   * `descripcion` (`VARCHAR(1000)`)
   * `contenido_url` (`VARCHAR(255)`)
   * `orden` (`INT`, NOT NULL)
   * `publicada` (`BIT(1)`, NOT NULL, DEFAULT `1`)
   * `vista` (`VARCHAR(100)` — Plantilla interactiva asignada, ej. `leccion-saludos`, `leccion-numeros`, etc.)
   * `creado_por_id` (`BIGINT`, FK → `usuarios.id`)
3. **Tabla `progreso_estudiante`:**
   * `id` (`BIGINT`, PK, Auto Increment)
   * `estudiante_id` (`BIGINT`, NOT NULL, FK → `usuarios.id` ON DELETE CASCADE)
   * `leccion_id` (`BIGINT`, NOT NULL, FK → `lecciones.id` ON DELETE CASCADE)
   * `completado` (`BIT(1)`, NOT NULL, DEFAULT `0`)
   * `puntaje` (`INT` — Calificación de `0` a `100`)
   * `pregunta_actual` (`INT`)
   * `fecha_completado` (`DATETIME(6)`)
   * `ultima_actividad` (`DATETIME(6)`)

### 5.2 Tamaño y Performance
* **Tiempo de respuesta en el acceso a la Base de Datos (MySQL `3306`):** Promedio de **`5 ms a 25 ms`** en consultas indexadas por clave primaria y clave única (`correo`, `uk_estudiante_leccion`).
* **Tiempo de respuesta de transacciones web y reportes:** Entre **`40 ms y 180 ms`** para vistas HTML y generación de reportes exportables (PDF/Excel/Word); **`30 FPS (~33 ms por frame)`** en la detección de señas con MediaPipe; y **`0.4 s a 1.5 s`** en respuestas del Chatbot Gemini LSC.
* **Espacio en disco para el cliente (Navegador):** **`0 MB` de instalación** (aplicación 100% web ejecutada desde el navegador, con ~`15 MB` de recursos multimedia e imágenes en caché temporal).
* **Espacio en disco para el servidor de Base de Datos y Aplicación:** Base de datos inicial ligera de **`~5 MB`** en InnoDB (con capacidad de crecimiento escalable a más de `100,000` registros en menos de `50 MB`), más **`~45 MB`** del paquete de aplicación y modelos entrenados (`hand_landmarker.task` y `modelo_lsc.pkl`).

---

## 6. ATRIBUTOS Y NORMAS DE CALIDAD DEL SOFTWARE

### 6.1 Argumentación de Atributos de Calidad en HandApp
* **7.2 Calidad Funcional:** Se garantiza mediante el cumplimiento del 100% de las 12 Historias de Usuario y los 24 Requisitos Funcionales, verificando que tanto el aprendizaje multi-formato como la traducción por cámara, el chatbot Gemini y la exportación de reportes multicriterio operen con exactitud.
* **7.3 Usabilidad:** Se asegura mediante una interfaz centrada en el usuario con modo claro/oscuro, navegación guiada por los asistentes 3D **Mili y Lulú**, retroalimentación auditiva y visual instantánea, y accesibilidad para el aprendizaje de la Lengua de Señas Colombiana.
* **7.4 Eficiencia:** Se logra mediante el uso del pool de conexiones **HikariCP** en Spring Boot, consultas SQL optimizadas sobre índices InnoDB, carga diferida (`defer`) de scripts y transmisión de video por bloques `HTTP 206 Partial Content`.
* **7.5 Seguridad:** Se garantiza mediante el cifrado irreversible de contraseñas con **BCrypt (`$2a$10$`)**, validación estricta de dominios corporativos (`@handapp.com` y `@editorhand.com`), protección de rutas por rol en `SecurityConfig.java` y bloqueo de módulos a usuarios no autenticados.
* **7.6 Confiabilidad:** Se asegura mediante una arquitectura híbrida tolerante a fallos: si una cámara o red externa no está disponible, las lecciones activan el simulador corporal guiado y el Chatbot Gemini utiliza su motor experto local de LSC para no interrumpir nunca la experiencia educativa.
* **7.7 Mantenibilidad:** Se facilita mediante la separación limpia por capas MVC (`controller`, `service`, `repository`, `model`, `dto`), el módulo independiente de IA (`ia_lsc/modelos` y `entrenamiento`) y la documentación técnica actualizada en la carpeta `docs/`.

### 6.2 Aplicación de Normas Internacionales de Calidad
1. **Norma ISO/IEC 25010 (SQuaRE):** HandApp aplica las 8 características del modelo de calidad de producto de la norma ISO/IEC 25010:
   * *Adecuación funcional:* Cubre el ciclo completo de enseñanza, práctica en cámara, asistencia por IA Gemini y reportes administrativos.
   * *Eficiencia de desempeño:* Tiempos de respuesta inferiores a 200 ms en transacciones MySQL.
   * *Compatibilidad e Interoperabilidad:* Integración fluida entre Java (Spring Boot), Python (Django + MediaPipe), MySQL y la API REST de Google Gemini.
   * *Usabilidad y Accesibilidad:* Diseño inclusivo orientado a cerrar brechas comunicativas en LSC.
   * *Seguridad:* Hashing BCrypt y control de acceso basado en roles (RBAC).
   * *Mantenibilidad y Portabilidad:* Código modular ejecutable en cualquier entorno con Java, Python y MySQL.
2. **Norma ISO/IEC 9126:** Se aplica mediante la evaluación de métricas internas y externas de *Funcionalidad, Fiabilidad, Usabilidad, Eficiencia, Mantenibilidad y Portabilidad* a lo largo de los 4 Sprints del proyecto, validando cada entregable con criterios de aceptación verificables antes de su despliegue en la rama principal del repositorio.
