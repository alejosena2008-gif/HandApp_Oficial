"""
Motor de visión artificial LSC 2.0 (HandApp — Cero Delay + Esqueleto Estilizado + Palabras Entrenables).

Mejoras clave:
1. Cero Delay: Captura en hilo dedicado (DirectShow en Windows, buffer=1, 640x360) + MediaPipe VIDEO tracking.
2. Estilos HandApp: Esqueleto completo de 21 articulaciones con glow Morado (#6366F1) y Aguamarina (#2EDDCF) + HUD en vivo.
3. Palabras LSC:
   - Reconocimiento inmediato de palabras geométricas/dinámicas (HOLA, TE AMO, BIEN/SÍ, PERFECTO, PAZ, ALTO, etc.).
   - Entrenador en vivo de palabras propias (KNN normalizado invariante a posición/distancia + movimiento),
     persistido en `ia_lsc/modelos/palabras_lsc.json` y re-entrenado al instante sin reiniciar.
   - Compatible con el modelo existente de letras (`modelo_lsc.pkl`).
"""
import collections
import json
import math
import os
import threading
import time

CARPETA_PYTHON = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARPETA_MODELOS = os.path.join(CARPETA_PYTHON, 'ia_lsc', 'modelos')
MODELO_TASK = os.path.join(CARPETA_MODELOS, 'hand_landmarker.task')
MODELO_PKL = os.path.join(CARPETA_MODELOS, 'modelo_lsc.pkl')
PALABRAS_JSON = os.path.join(CARPETA_MODELOS, 'palabras_lsc.json')

# Conexiones anatómicas de la mano (21 puntos MediaPipe)
PALM_CONNECTIONS = [
    (0, 1), (0, 5), (0, 17), (5, 9), (9, 13), (13, 17)
]
FINGER_CONNECTIONS = [
    (1, 2), (2, 3), (3, 4),          # Pulgar
    (5, 6), (6, 7), (7, 8),          # Índice
    (9, 10), (10, 11), (11, 12),     # Medio
    (13, 14), (14, 15), (15, 16),    # Anular
    (17, 18), (18, 19), (19, 20),    # Meñique
]
FINGERTIPS = {4, 8, 12, 16, 20}

# Colores oficiales HandApp en formato BGR para OpenCV
BGR_MORADO = (241, 102, 99)          # #6366F1
BGR_MORADO_BRILLANTE = (246, 92, 139) # #8B5CF6
BGR_AGUAMARINA = (207, 221, 46)      # #2EDDCF
BGR_AGUAMARINA_CLARO = (245, 250, 160)
BGR_BLANCO = (255, 255, 255)
BGR_OSCURO = (28, 18, 14)

letra_actual = {
    "letra": "",
    "tipo": "",
    "confianza": 0.0,
    "fps": 0.0,
    "modo": "auto",  # 'auto' | 'palabras' | 'letras'
    "grabando": False,
    "grabando_palabra": "",
    "progreso_grabacion": 0,
    "meta_grabacion": 35,
}

_lock = threading.Lock()
_modelo_letras = None
_detector = None
_inicializado = False

# Base de datos de palabras entrenadas en vivo: { "GRACIAS": [[46 floats], ...], ... }
_palabras_db: dict[str, list[list[float]]] = {}
_knn_X = None
_knn_y: list[str] = []

# Estado de grabación en vivo desde el frontend
_grabacion = {
    "activa": False,
    "palabra": "",
    "objetivo": 35,
    "muestras": [],
}

# Historial reciente para suavizado anti-parpadeo y cálculo de movimiento
_wrist_history = collections.deque(maxlen=12)
_pred_history = collections.deque(maxlen=5)

# Hilo lector de cámara para eliminar el delay de buffer de OpenCV
_cam_thread = None
_cam_stop = threading.Event()
_latest_frame = None
_latest_frame_ts = 0.0
_frame_lock = threading.Lock()
_active_clients = 0


def _cargar_palabras_db():
    global _palabras_db
    if os.path.isfile(PALABRAS_JSON):
        try:
            with open(PALABRAS_JSON, 'r', encoding='utf-8') as f:
                data = json.load(f)
                if isinstance(data, dict):
                    _palabras_db = {str(k).upper(): v for k, v in data.items() if isinstance(v, list) and v}
        except Exception as exc:
            print(f"[HandApp IA] Aviso cargando palabras_lsc.json: {exc}")
    _reconstruir_indice_knn()


def _guardar_palabras_db():
    os.makedirs(CARPETA_MODELOS, exist_ok=True)
    with open(PALABRAS_JSON, 'w', encoding='utf-8') as f:
        json.dump(_palabras_db, f, ensure_ascii=False)


def _reconstruir_indice_knn():
    global _knn_X, _knn_y
    import numpy as np
    xs = []
    ys = []
    for palabra, muestras in _palabras_db.items():
        for vec in muestras:
            if len(vec) == 46:
                xs.append(vec)
                ys.append(palabra)
    if xs:
        _knn_X = np.array(xs, dtype=np.float32)
        _knn_y = ys
    else:
        _knn_X = None
        _knn_y = []


def obtener_palabras_entrenadas() -> list[dict]:
    with _lock:
        if not _palabras_db and os.path.isfile(PALABRAS_JSON):
            _cargar_palabras_db()
        return [
            {"palabra": k, "muestras": len(v)}
            for k, v in sorted(_palabras_db.items())
        ]


def establecer_modo(modo: str) -> str:
    m = (modo or "auto").strip().lower()
    if m not in ("auto", "palabras", "letras"):
        m = "auto"
    letra_actual["modo"] = m
    _pred_history.clear()
    return m


def iniciar_grabacion_palabra(palabra: str, objetivo: int = 35) -> dict:
    clean = (palabra or "").strip().upper()
    if not clean:
        return {"ok": False, "error": "Escribe el nombre de la palabra que deseas entrenar."}
    objetivo = max(15, min(60, int(objetivo or 35)))
    with _lock:
        _grabacion["activa"] = True
        _grabacion["palabra"] = clean
        _grabacion["objetivo"] = objetivo
        _grabacion["muestras"] = []
        letra_actual["grabando"] = True
        letra_actual["grabando_palabra"] = clean
        letra_actual["progreso_grabacion"] = 0
        letra_actual["meta_grabacion"] = objetivo
    return {"ok": True, "palabra": clean, "meta": objetivo}


def cancelar_grabacion_palabra():
    with _lock:
        _grabacion["activa"] = False
        _grabacion["muestras"] = []
        letra_actual["grabando"] = False
        letra_actual["grabando_palabra"] = ""
        letra_actual["progreso_grabacion"] = 0


def eliminar_palabra_entrenada(palabra: str) -> bool:
    clean = (palabra or "").strip().upper()
    with _lock:
        if clean in _palabras_db:
            del _palabras_db[clean]
            _guardar_palabras_db()
            _reconstruir_indice_knn()
            return True
    return False


def _extraer_vector_normalizado(landmarks) -> list[float]:
    """
    Extrae 46 características invariantes a la posición y distancia de la mano:
    - 42 coords (x, y) relativas a la muñeca normalizadas por el radio máximo de la mano.
    - 4 métricas de movimiento reciente de la muñeca (dx, dy, velocidad, oscilación).
    """
    wx, wy = landmarks[0].x, landmarks[0].y
    rel_x = [lm.x - wx for lm in landmarks]
    rel_y = [lm.y - wy for lm in landmarks]
    max_d = max((math.hypot(x, y) for x, y in zip(rel_x, rel_y)), default=1e-5)
    if max_d < 1e-5:
        max_d = 1e-5

    norm_x = [x / max_d for x in rel_x]
    norm_y = [y / max_d for y in rel_y]

    _wrist_history.append((wx, wy))
    if len(_wrist_history) >= 4:
        x0, y0 = _wrist_history[0]
        x1, y1 = _wrist_history[-1]
        dx = (x1 - x0) * 3.0
        dy = (y1 - y0) * 3.0
        xs_h = [p[0] for p in _wrist_history]
        ys_h = [p[1] for p in _wrist_history]
        speed = sum(
            math.hypot(xs_h[i] - xs_h[i - 1], ys_h[i] - ys_h[i - 1])
            for i in range(1, len(xs_h))
        ) * 2.5
        osc_x = (max(xs_h) - min(xs_h)) * 4.0
    else:
        dx = dy = speed = osc_x = 0.0

    return norm_x + norm_y + [dx, dy, speed, osc_x]


def _predecir_palabra_knn(vec: list[float]) -> tuple[str, float]:
    """Clasifica con KNN ponderado por distancia sobre las palabras entrenadas por el usuario."""
    if _knn_X is None or not _knn_y:
        return "", 0.0
    import numpy as np

    v = np.array(vec, dtype=np.float32)
    # Dar ligeramente menos peso a las 4 features de movimiento si la seña es casi estática
    pesos = np.ones(46, dtype=np.float32)
    pesos[42:] = 0.45
    dists = np.linalg.norm((_knn_X - v) * pesos, axis=1)

    k = min(7, len(dists))
    idx_top = np.argpartition(dists, k - 1)[:k]
    votos: dict[str, float] = {}
    min_dist = float(dists[idx_top].min())

    for idx in idx_top:
        d = float(dists[idx])
        etiqueta = _knn_y[int(idx)]
        votos[etiqueta] = votos.get(etiqueta, 0.0) + 1.0 / (d + 0.08)

    mejor_palabra = max(votos, key=votos.get)
    total_v = sum(votos.values())
    ratio = votos[mejor_palabra] / total_v if total_v > 0 else 0.0

    # Umbral de distancia estricta para evitar falsos positivos con señas no entrenadas
    if min_dist > 1.35 or ratio < 0.52:
        return "", 0.0

    confianza = max(55.0, min(99.5, (1.0 - min_dist / 1.9) * 100.0 * (0.55 + 0.45 * ratio)))
    return mejor_palabra, round(confianza, 1)


def _predecir_palabra_geometrica(landmarks) -> tuple[str, float]:
    """
    Detector instantáneo de palabras/gestos LSC comunes sin entrenamiento previo
    (funciona de inmediato desde el primer segundo).
    """
    wx, wy = landmarks[0].x, landmarks[0].y
    hand_scale = max(math.hypot(landmarks[9].x - wx, landmarks[9].y - wy), 1e-4)

    def dist(a, b):
        return math.hypot(landmarks[a].x - landmarks[b].x, landmarks[a].y - landmarks[b].y) / hand_scale

    # Detectar extensión de cada dedo comparando distancia a la muñeca (tip vs pip)
    idx_up = dist(8, 0) > dist(6, 0) * 1.18 and landmarks[8].y < landmarks[6].y
    mid_up = dist(12, 0) > dist(10, 0) * 1.18 and landmarks[12].y < landmarks[10].y
    rng_up = dist(16, 0) > dist(14, 0) * 1.15 and landmarks[16].y < landmarks[14].y
    pnk_up = dist(20, 0) > dist(18, 0) * 1.15 and landmarks[20].y < landmarks[18].y
    thb_out = dist(4, 5) > 0.58 and dist(4, 17) > dist(3, 17) * 1.08

    # Movimiento lateral reciente (para distinguir HOLA saludando vs ALTO/CINCO)
    osc_x = 0.0
    if len(_wrist_history) >= 6:
        xs_h = [p[0] for p in _wrist_history]
        osc_x = max(xs_h) - min(xs_h)

    # 1. TE AMO (ILY: pulgar + índice + meñique arriba; medio y anular cerrados)
    if thb_out and idx_up and not mid_up and not rng_up and pnk_up:
        return "TE AMO", 96.0

    # 2. PERFECTO / OK (pulgar e índice formando círculo + medio, anular y meñique arriba)
    if dist(4, 8) < 0.38 and mid_up and rng_up and pnk_up:
        return "PERFECTO", 93.0

    # 3. HOLA (mano abierta con movimiento lateral) vs ALTO / CINCO (mano abierta quieta)
    if idx_up and mid_up and rng_up and pnk_up and thb_out:
        if osc_x > 0.045:
            return "HOLA", 95.0
        return "ALTO / CINCO", 90.0

    # 4. AMIGO / LLAMAR (pulgar + meñique extendidos, 3 dedos centrales cerrados)
    if thb_out and not idx_up and not mid_up and not rng_up and pnk_up:
        return "LLAMAR", 91.0

    # 5. BIEN / SÍ (pulgar claramente hacia arriba y 4 dedos cerrados)
    four_curled = (
        dist(8, 0) < dist(5, 0) * 1.22
        and dist(12, 0) < dist(9, 0) * 1.22
        and dist(16, 0) < dist(13, 0) * 1.22
        and dist(20, 0) < dist(17, 0) * 1.22
    )
    if four_curled and dist(4, 5) > 0.62:
        if landmarks[4].y < landmarks[2].y - 0.04:
            return "BIEN / SÍ", 94.0
        if landmarks[4].y > landmarks[2].y + 0.04:
            return "MAL / NO", 92.0

    # 6. PAZ / DOS (índice y medio arriba en V, resto cerrado)
    if idx_up and mid_up and not rng_up and not pnk_up and dist(8, 12) > 0.35:
        return "PAZ / DOS", 91.0

    # 7. UNO (solo índice extendido)
    if idx_up and not mid_up and not rng_up and not pnk_up and not thb_out:
        return "UNO", 89.0

    return "", 0.0


def inicializar_detector():
    global _modelo_letras, _detector, _inicializado
    if _inicializado:
        return _detector is not None
    with _lock:
        if _inicializado:
            return _detector is not None
        _cargar_palabras_db()
        try:
            import joblib
            import mediapipe as mp
            from mediapipe.tasks.python import vision
            from mediapipe.tasks.python.vision import HandLandmarker

            if os.path.isfile(MODELO_PKL):
                _modelo_letras = joblib.load(MODELO_PKL)

            base_options = mp.tasks.BaseOptions(model_asset_path=MODELO_TASK)
            options = vision.HandLandmarkerOptions(
                base_options=base_options,
                running_mode=vision.RunningMode.VIDEO,
                num_hands=1,
                min_hand_detection_confidence=0.6,
                min_hand_presence_confidence=0.6,
                min_tracking_confidence=0.6,
            )
            _detector = HandLandmarker.create_from_options(options)
            _inicializado = True
            return True
        except Exception as exc:
            print(f"[HandApp Django IA] Aviso al cargar modelo MediaPipe/LSC: {exc}")
            _inicializado = True
            return False


def _abrir_camara_segura():
    import cv2
    # Intentar primero DirectShow (baja latencia en Windows) en 640x480 estándar,
    # con verificación real de lectura de frame y respaldo automático a backend por defecto.
    for backend in (cv2.CAP_DSHOW, cv2.CAP_ANY):
        cap = cv2.VideoCapture(0, backend) if backend != cv2.CAP_ANY else cv2.VideoCapture(0)
        if not cap.isOpened():
            cap.release()
            continue
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        cap.set(cv2.CAP_PROP_FPS, 30)
        # Probar hasta 5 lecturas rápidas para confirmar que entrega imagen real
        for _ in range(5):
            ok, test_frame = cap.read()
            if ok and test_frame is not None and test_frame.size > 0:
                return cap, test_frame
            time.sleep(0.03)
        cap.release()
    return None, None


def _camera_reader_loop():
    """Hilo dedicado que mantiene siempre el frame más reciente sin retraso de buffer."""
    global _latest_frame, _latest_frame_ts
    cap, first_frame = _abrir_camara_segura()
    if cap is None:
        print("[HandApp IA] No se pudo abrir la webcam en índice 0.")
        return

    with _frame_lock:
        _latest_frame = first_frame
        _latest_frame_ts = time.monotonic()

    try:
        while not _cam_stop.is_set():
            ret, frame = cap.read()
            if not ret or frame is None:
                time.sleep(0.015)
                continue
            with _frame_lock:
                _latest_frame = frame
                _latest_frame_ts = time.monotonic()
    finally:
        cap.release()


def _asegurar_hilo_camara():
    global _cam_thread
    if _cam_thread is None or not _cam_thread.is_alive():
        _cam_stop.clear()
        _cam_thread = threading.Thread(target=_camera_reader_loop, daemon=True)
        _cam_thread.start()


def _dibujar_esqueleto_handapp(frame, landmarks, w: int, h: int, etiqueta: str, confianza: float, tipo: str, fps: float):
    """Dibuja las líneas y puntos de la mano con estilo futurista Morado & Aguamarina de HandApp."""
    import cv2

    pts = [(int(lm.x * w), int(lm.y * h)) for lm in landmarks]

    # Capa de brillo (glow) suave sobre las líneas
    glow = frame.copy()
    for a, b in PALM_CONNECTIONS:
        cv2.line(glow, pts[a], pts[b], BGR_MORADO_BRILLANTE, 8, cv2.LINE_AA)
    for a, b in FINGER_CONNECTIONS:
        cv2.line(glow, pts[a], pts[b], BGR_AGUAMARINA, 7, cv2.LINE_AA)
    cv2.addWeighted(glow, 0.32, frame, 0.68, 0, frame)

    # Líneas principales nítidas
    for a, b in PALM_CONNECTIONS:
        cv2.line(frame, pts[a], pts[b], BGR_MORADO, 3, cv2.LINE_AA)
    for a, b in FINGER_CONNECTIONS:
        cv2.line(frame, pts[a], pts[b], BGR_AGUAMARINA, 3, cv2.LINE_AA)
        cv2.line(frame, pts[a], pts[b], BGR_BLANCO, 1, cv2.LINE_AA)

    # Puntos estilizados por articulación
    for idx, (x, y) in enumerate(pts):
        if idx in FINGERTIPS:
            # Puntas de dedos: aura morada + anillo blanco + núcleo aguamarina
            cv2.circle(frame, (x, y), 10, BGR_MORADO, 2, cv2.LINE_AA)
            cv2.circle(frame, (x, y), 6, BGR_BLANCO, -1, cv2.LINE_AA)
            cv2.circle(frame, (x, y), 4, BGR_AGUAMARINA, -1, cv2.LINE_AA)
        elif idx == 0:
            # Muñeca: diamante/círculo morado destacado
            cv2.circle(frame, (x, y), 9, BGR_AGUAMARINA, 2, cv2.LINE_AA)
            cv2.circle(frame, (x, y), 5, BGR_MORADO, -1, cv2.LINE_AA)
        else:
            # Articulaciones intermedias: borde morado + centro blanco/aguamarina
            cv2.circle(frame, (x, y), 6, BGR_MORADO, -1, cv2.LINE_AA)
            cv2.circle(frame, (x, y), 3, BGR_AGUAMARINA_CLARO, -1, cv2.LINE_AA)

    # HUD elegante superior izquierdo
    overlay = frame.copy()
    if _grabacion["activa"]:
        prog = len(_grabacion["muestras"])
        meta = _grabacion["objetivo"]
        texto_hud = f"GRABANDO '{_grabacion['palabra']}'  {prog}/{meta}"
        cv2.rectangle(overlay, (14, 14), (min(w - 14, 410), 62), (45, 18, 95), -1)
        cv2.addWeighted(overlay, 0.78, frame, 0.22, 0, frame)
        cv2.rectangle(frame, (14, 14), (min(w - 14, 410), 62), BGR_AGUAMARINA, 2, cv2.LINE_AA)
        cv2.circle(frame, (32, 38), 7, (70, 70, 255), -1, cv2.LINE_AA)
        cv2.putText(frame, texto_hud, (48, 44), cv2.FONT_HERSHEY_SIMPLEX, 0.62, BGR_BLANCO, 2, cv2.LINE_AA)
    elif etiqueta:
        badge_w = max(220, min(w - 28, 120 + len(etiqueta) * 18))
        cv2.rectangle(overlay, (14, 14), (14 + badge_w, 66), BGR_OSCURO, -1)
        cv2.addWeighted(overlay, 0.72, frame, 0.28, 0, frame)
        borde = BGR_AGUAMARINA if tipo == "palabra" else BGR_MORADO_BRILLANTE
        cv2.rectangle(frame, (14, 14), (14 + badge_w, 66), borde, 2, cv2.LINE_AA)
        prefijo = "PALABRA" if tipo == "palabra" else "LETRA"
        cv2.putText(frame, f"{prefijo} · {confianza:.0f}%", (26, 33), cv2.FONT_HERSHEY_SIMPLEX, 0.44, BGR_AGUAMARINA, 1, cv2.LINE_AA)
        cv2.putText(frame, etiqueta, (26, 57), cv2.FONT_HERSHEY_SIMPLEX, 0.72, BGR_BLANCO, 2, cv2.LINE_AA)

    # Indicador discreto de FPS arriba a la derecha
    cv2.putText(frame, f"{fps:.0f} FPS", (w - 86, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.52, BGR_AGUAMARINA, 2, cv2.LINE_AA)


def generar_frames_mjpeg():
    global letra_actual, _active_clients
    import cv2
    import numpy as np
    import mediapipe as mp

    ok_ia = inicializar_detector()
    _asegurar_hilo_camara()

    with _lock:
        _active_clients += 1

    last_processed_ts = 0.0
    last_mp_ts_ms = 0
    fps_smooth = 25.0
    t_prev = time.monotonic()

    try:
        while True:
            with _frame_lock:
                frame_raw = _latest_frame
                f_ts = _latest_frame_ts

            if frame_raw is None or f_ts == last_processed_ts:
                time.sleep(0.008)
                continue

            last_processed_ts = f_ts
            now = time.monotonic()
            dt = max(now - t_prev, 1e-3)
            t_prev = now
            fps_smooth = fps_smooth * 0.85 + (1.0 / dt) * 0.15

            frame = cv2.flip(frame_raw, 1)
            h, w = frame.shape[:2]

            if ok_ia and _detector is not None:
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
                ts_ms = int(now * 1000)
                if ts_ms <= last_mp_ts_ms:
                    ts_ms = last_mp_ts_ms + 1
                last_mp_ts_ms = ts_ms

                resultado = _detector.detect_for_video(mp_image, ts_ms)

                if resultado.hand_landmarks:
                    landmarks = resultado.hand_landmarks[0]
                    vec = _extraer_vector_normalizado(landmarks)

                    # Si el usuario está entrenando una palabra en vivo: capturar muestra
                    if _grabacion["activa"]:
                        with _lock:
                            if _grabacion["activa"]:
                                _grabacion["muestras"].append(vec)
                                prog = len(_grabacion["muestras"])
                                letra_actual["progreso_grabacion"] = prog
                                if prog >= _grabacion["objetivo"]:
                                    pal = _grabacion["palabra"]
                                    prev = _palabras_db.get(pal, [])
                                    # Guardar hasta 80 muestras recientes por palabra
                                    _palabras_db[pal] = (prev + _grabacion["muestras"])[-80:]
                                    _guardar_palabras_db()
                                    _reconstruir_indice_knn()
                                    _grabacion["activa"] = False
                                    _grabacion["muestras"] = []
                                    letra_actual["grabando"] = False
                                    letra_actual["grabando_palabra"] = ""
                                    letra_actual["letra"] = pal
                                    letra_actual["tipo"] = "palabra"
                                    letra_actual["confianza"] = 100.0
                        _dibujar_esqueleto_handapp(frame, landmarks, w, h, "", 0.0, "palabra", fps_smooth)
                    else:
                        modo = letra_actual.get("modo", "auto")
                        etiqueta = ""
                        tipo = ""
                        confianza = 0.0

                        # 1. Primero intentar palabras entrenadas por el usuario (KNN)
                        if modo in ("auto", "palabras"):
                            p_knn, c_knn = _predecir_palabra_knn(vec)
                            if p_knn:
                                etiqueta, tipo, confianza = p_knn, "palabra", c_knn

                        # 2. Si no hubo match KNN, intentar palabras geométricas/dinámicas integradas
                        if not etiqueta and modo in ("auto", "palabras"):
                            p_geo, c_geo = _predecir_palabra_geometrica(landmarks)
                            if p_geo:
                                etiqueta, tipo, confianza = p_geo, "palabra", c_geo

                        # 3. Modelo de letras del abecedario (modelo_lsc.pkl)
                        if not etiqueta and modo in ("auto", "letras") and _modelo_letras is not None:
                            xs = [lm.x for lm in landmarks]
                            ys = [lm.y for lm in landmarks]
                            datos = np.array(xs + ys).reshape(1, -1)
                            etiqueta = str(_modelo_letras.predict(datos)[0])
                            confianza = round(float(_modelo_letras.predict_proba(datos).max() * 100), 1)
                            tipo = "letra"

                        # Suavizado rápido (voto mayoritario sobre últimos 5 frames -> evita parpadeos sin lag)
                        if etiqueta:
                            _pred_history.append((etiqueta, tipo, confianza))
                            conteo = collections.Counter(x[0] for x in _pred_history)
                            ganador = conteo.most_common(1)[0][0]
                            mismas = [x for x in _pred_history if x[0] == ganador]
                            etiqueta = ganador
                            tipo = mismas[-1][1]
                            confianza = round(sum(x[2] for x in mismas) / len(mismas), 1)

                        letra_actual["letra"] = etiqueta
                        letra_actual["tipo"] = tipo
                        letra_actual["confianza"] = confianza
                        letra_actual["fps"] = round(fps_smooth, 1)

                        _dibujar_esqueleto_handapp(frame, landmarks, w, h, etiqueta, confianza, tipo, fps_smooth)
                else:
                    _wrist_history.clear()
                    _pred_history.clear()
                    letra_actual["letra"] = ""
                    letra_actual["tipo"] = ""
                    letra_actual["confianza"] = 0.0
                    letra_actual["fps"] = round(fps_smooth, 1)
                    cv2.putText(frame, f"{fps_smooth:.0f} FPS", (w - 86, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.52, BGR_AGUAMARINA, 2, cv2.LINE_AA)

            ok_jpg, buffer = cv2.imencode('.jpg', frame, [int(cv2.IMWRITE_JPEG_QUALITY), 74])
            if not ok_jpg:
                continue
            frame_bytes = buffer.tobytes()
            yield (
                b'--frame\r\n'
                b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n'
            )
    finally:
        with _lock:
            _active_clients = max(0, _active_clients - 1)
            if _active_clients == 0:
                _cam_stop.set()
