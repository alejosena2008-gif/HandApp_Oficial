"""
Vistas y persistencia en MySQL (`127.0.0.1:3306/handapp`) en Django para HandApp.
Reglas de dominio y paneles:
- Correos terminados en @handapp.com -> rol ADMINISTRADOR -> entran a /admin/panel
- Correos terminados en @editorhand.com -> rol EDITOR -> entran a /editor/panel
- Otros correos -> rol ESTUDIANTE -> entran a /
"""
import csv
import io
from datetime import datetime
from pathlib import Path
from django.http import JsonResponse, StreamingHttpResponse, HttpResponseRedirect, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from .thymeleaf_bridge import render_thymeleaf
from .lsc_camera import (
    generar_frames_mjpeg,
    letra_actual,
    establecer_modo,
    iniciar_grabacion_palabra,
    cancelar_grabacion_palabra,
    eliminar_palabra_entrenada,
    obtener_palabras_entrenadas,
)
from .mysql_db import MySQLConnection, MySQLIntegrityError, MySQLError
from .bcrypt_pure import check_password, hash_password

DOMINIO_ADMIN = '@handapp.com'
DOMINIO_EDITOR = '@editorhand.com'

MYSQL_CONFIG = {
    'host': '127.0.0.1',
    'port': 3306,
    'user': 'root',
    'password': '',
    'database': 'handapp',
}


def get_db() -> MySQLConnection:
    return MySQLConnection(**MYSQL_CONFIG)


def determinar_rol_por_correo(correo: str) -> str:
    c = (correo or '').strip().lower()
    if c.endswith(DOMINIO_ADMIN):
        return 'ADMINISTRADOR'
    if c.endswith(DOMINIO_EDITOR):
        return 'EDITOR'
    return 'ESTUDIANTE'


def validar_dominio_rol(correo: str, rol: str) -> str | None:
    """
    Valida que:
    - Solo @handapp.com pueda ser ADMINISTRADOR
    - Solo @editorhand.com pueda ser EDITOR
    - ESTUDIANTE no use los dominios exclusivos de Admin/Editor
    Retorna mensaje de error o None si es válido.
    """
    c = (correo or '').strip().lower()
    if rol == 'ADMINISTRADOR' and not c.endswith(DOMINIO_ADMIN):
        return f'Un ADMINISTRADOR debe tener un correo terminado en {DOMINIO_ADMIN}'
    if rol == 'EDITOR' and not c.endswith(DOMINIO_EDITOR):
        return f'Un EDITOR debe tener un correo terminado en {DOMINIO_EDITOR}'
    if rol == 'ESTUDIANTE' and (c.endswith(DOMINIO_ADMIN) or c.endswith(DOMINIO_EDITOR)):
        return f'Los dominios {DOMINIO_ADMIN} y {DOMINIO_EDITOR} son exclusivos para Administradores y Editores.'
    return None


def _url_destino_usuario(user: dict) -> str:
    correo = (user.get('correo') or '').strip().lower()
    rol = (user.get('rol') or '').strip().upper()
    if rol == 'ADMINISTRADOR' or correo.endswith(DOMINIO_ADMIN):
        return '/admin/panel'
    if rol == 'EDITOR' or correo.endswith(DOMINIO_EDITOR):
        return '/editor/panel'
    return '/'


def init_db():
    """
    Sincroniza la base de datos MySQL `handapp` y normaliza todos los registros de `usuarios`
    para que:
    - Todos los ADMINISTRADOR tengan correo @handapp.com y viceversa.
    - Todos los EDITOR tengan correo @editorhand.com y viceversa.
    """
    try:
        with get_db() as conn:
            lecciones_oficiales = [
                (1, 'Saludos y Cortesía', 'Saluda, preséntate y despídete en LSC con tarjetas 3D, deletreo, memoria y cámara.', 'leccion-saludos'),
                (2, 'Números del 1 al 10', 'Domina el conteo en LSC con retos de cálculo en señas, memoria numérica y secuencias.', 'leccion-numeros'),
                (3, 'Colores en LSC', 'Identifica y combina los colores en LSC con laboratorio cromático, parejas y deletreo.', 'leccion-colores'),
                (4, 'Mi Familia', 'Aprende las señas de los integrantes de la familia con árbol interactivo, parejas y retos.', 'leccion-familia'),
                (5, 'Emociones y Expresiones', 'Expresa sentimientos en LSC combinando configuración manual y expresión facial.', 'leccion-emociones'),
                (6, 'Frases y Vida Cotidiana', 'Construye diálogos reales, días de la semana y preguntas frecuentes en LSC.', 'leccion-cotidiana'),
            ]
            for orden, titulo, desc, vista in lecciones_oficiales:
                existente = conn.execute("SELECT id FROM lecciones WHERE orden = ?", (orden,)).fetchone()
                if existente:
                    conn.execute(
                        "UPDATE lecciones SET titulo = ?, descripcion = ?, publicada = 1, vista = ? WHERE id = ?",
                        (titulo, desc, vista, existente['id']),
                    )
                else:
                    conn.execute(
                        "INSERT INTO lecciones (titulo, descripcion, contenido_url, orden, publicada, vista) VALUES (?, ?, '', ?, 1, ?)",
                        (titulo, desc, orden, vista),
                    )

            # Normalizar correos y roles en MySQL según las reglas de @handapp.com y @editorhand.com
            usuarios = conn.execute("SELECT id, nombre, correo, rol FROM usuarios").fetchall()
            for u in usuarios:
                uid = u['id']
                correo = (u['correo'] or '').strip()
                correo_low = correo.lower()
                rol = u['rol']

                if correo_low.endswith(DOMINIO_ADMIN) and rol != 'ADMINISTRADOR':
                    conn.execute("UPDATE usuarios SET rol = 'ADMINISTRADOR' WHERE id = ?", (uid,))
                elif correo_low.endswith(DOMINIO_EDITOR) and rol != 'EDITOR':
                    conn.execute("UPDATE usuarios SET rol = 'EDITOR' WHERE id = ?", (uid,))
                elif rol == 'ADMINISTRADOR' and not correo_low.endswith(DOMINIO_ADMIN):
                    prefijo = correo.split('@')[0]
                    nuevo_correo = f"{prefijo}{DOMINIO_ADMIN}"
                    conn.execute("UPDATE usuarios SET correo = ? WHERE id = ?", (nuevo_correo, uid))
                elif rol == 'EDITOR' and not correo_low.endswith(DOMINIO_EDITOR):
                    prefijo = correo.split('@')[0]
                    nuevo_correo = f"{prefijo}{DOMINIO_EDITOR}"
                    conn.execute("UPDATE usuarios SET correo = ? WHERE id = ?", (nuevo_correo, uid))

    except Exception as exc:
        print("Error inicializando MySQL handapp:", exc)


init_db()


def _usuario_actual(request):
    uid = request.session.get('usuario_id')
    if not uid:
        return None
    with get_db() as conn:
        row = conn.execute("SELECT * FROM usuarios WHERE id = ?", (uid,)).fetchone()
        return dict(row) if row else None


def _es_admin(user: dict | None) -> bool:
    if not user:
        return False
    return user.get('rol') == 'ADMINISTRADOR' and str(user.get('correo', '')).lower().endswith(DOMINIO_ADMIN)


def _es_editor(user: dict | None) -> bool:
    if not user:
        return False
    return user.get('rol') == 'EDITOR' and str(user.get('correo', '')).lower().endswith(DOMINIO_EDITOR)


def _lecciones_publicadas(usuario_id=None):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM lecciones WHERE publicada = 1 ORDER BY orden ASC"
        ).fetchall()
        progreso_map = {}
        if usuario_id:
            p_rows = conn.execute(
                "SELECT * FROM progreso_estudiante WHERE estudiante_id = ?",
                (usuario_id,),
            ).fetchall()
            for p in p_rows:
                progreso_map[p['leccion_id']] = dict(p)

        resultado = []
        for r in rows:
            d = dict(r)
            prog = progreso_map.get(d['id'])
            d['progreso_pct'] = 100 if (prog and prog.get('completado')) else 0
            resultado.append(d)
        return resultado


def _base_context(request):
    user = _usuario_actual(request)
    logueado = user is not None
    ctx = {
        'logueado': logueado,
        'lecciones': _lecciones_publicadas(user['id'] if user else None),
        'esAdmin': _es_admin(user),
        'esEditor': _es_editor(user),
    }
    if user:
        ctx['nombreUsuario'] = user['nombre']
        ctx['inicial'] = user['nombre'][:1].upper()
        ctx['usuario'] = user
    return ctx


def inicio(request):
    return render_thymeleaf(request, 'index.html', _base_context(request))


def abecedario(request):
    if not _usuario_actual(request):
        return HttpResponseRedirect('/login?requerido=1')
    return render_thymeleaf(request, 'abecedario.html', _base_context(request))


def biblioteca(request):
    if not _usuario_actual(request):
        return HttpResponseRedirect('/login?requerido=1')
    return render_thymeleaf(request, 'biblioteca_de_señas.html', _base_context(request))


def traductor(request):
    if not _usuario_actual(request):
        return HttpResponseRedirect('/login?requerido=1')
    return render_thymeleaf(request, 'traductor.html', _base_context(request))


def video_page_or_stream(request):
    accept = request.headers.get('Accept', '')
    sec_dest = request.headers.get('Sec-Fetch-Dest', '')
    if sec_dest == 'image' or ('image/' in accept and 'text/html' not in accept) or request.GET.get('stream') == '1':
        response = StreamingHttpResponse(
            generar_frames_mjpeg(),
            content_type='multipart/x-mixed-replace; boundary=frame',
        )
        response['Access-Control-Allow-Origin'] = '*'
        return response
    return render_thymeleaf(request, 'Video_introductorio.html', _base_context(request))


def _cors_json(payload: dict, status: int = 200) -> JsonResponse:
    resp = JsonResponse(payload, status=status)
    resp['Access-Control-Allow-Origin'] = '*'
    resp['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    resp['Access-Control-Allow-Headers'] = 'Content-Type'
    return resp


def letra_api(request):
    data = dict(letra_actual)
    data['palabras_entrenadas'] = obtener_palabras_entrenadas()
    return _cors_json(data)


@csrf_exempt
def ia_modo_api(request):
    if request.method == 'OPTIONS':
        return _cors_json({'ok': True})
    import json
    try:
        body = json.loads(request.body.decode('utf-8')) if request.body else {}
    except Exception:
        body = request.POST
    modo = establecer_modo(body.get('modo', 'auto'))
    return _cors_json({'ok': True, 'modo': modo})


@csrf_exempt
def ia_entrenar_iniciar_api(request):
    if request.method == 'OPTIONS':
        return _cors_json({'ok': True})
    import json
    try:
        body = json.loads(request.body.decode('utf-8')) if request.body else {}
    except Exception:
        body = request.POST
    palabra = body.get('palabra', '')
    muestras = body.get('muestras', 35)
    res = iniciar_grabacion_palabra(palabra, muestras)
    return _cors_json(res, status=200 if res.get('ok') else 400)


@csrf_exempt
def ia_entrenar_cancelar_api(request):
    if request.method == 'OPTIONS':
        return _cors_json({'ok': True})
    cancelar_grabacion_palabra()
    return _cors_json({'ok': True})


def ia_palabras_api(request):
    return _cors_json({'ok': True, 'palabras': obtener_palabras_entrenadas()})


@csrf_exempt
def ia_palabras_eliminar_api(request):
    if request.method == 'OPTIONS':
        return _cors_json({'ok': True})
    import json
    try:
        body = json.loads(request.body.decode('utf-8')) if request.body else {}
    except Exception:
        body = request.POST
    ok = eliminar_palabra_entrenada(body.get('palabra', ''))
    return _cors_json({'ok': ok, 'palabras': obtener_palabras_entrenadas()})


@csrf_exempt
def login_view(request):
    if request.method == 'POST':
        correo = (request.POST.get('correo') or '').strip()
        password = request.POST.get('password') or ''
        with get_db() as conn:
            row = conn.execute(
                "SELECT * FROM usuarios WHERE lower(correo) = lower(?)",
                (correo,),
            ).fetchone()

        if row and check_password(password, row['contrasena']):
            # Asegurar sincronización de rol con dominio al iniciar sesión
            rol_esperado = determinar_rol_por_correo(row['correo'])
            if row['rol'] != rol_esperado:
                with get_db() as conn:
                    conn.execute("UPDATE usuarios SET rol = ? WHERE id = ?", (rol_esperado, row['id']))
                row['rol'] = rol_esperado

            request.session['usuario_id'] = row['id']
            return HttpResponseRedirect(_url_destino_usuario(row))
        return HttpResponseRedirect('/login?error=1')

    return render_thymeleaf(request, 'login.html', _base_context(request))


@csrf_exempt
def registro_view(request):
    if request.method == 'POST':
        nombre = (request.POST.get('nombre') or '').strip()
        correo = (request.POST.get('correo') or '').strip()
        contrasena = request.POST.get('contrasena') or ''
        confirmar = request.POST.get('confirmarContrasena') or ''

        if not contrasena or contrasena != confirmar:
            ctx = _base_context(request)
            ctx['error'] = 'Las contraseñas no coinciden.'
            return render_thymeleaf(request, 'register.html', ctx)

        rol_asignado = determinar_rol_por_correo(correo)

        try:
            with get_db() as conn:
                existe = conn.execute(
                    "SELECT id FROM usuarios WHERE lower(correo) = lower(?)",
                    (correo,),
                ).fetchone()
                if existe:
                    ctx = _base_context(request)
                    ctx['error'] = 'Ese correo ya está registrado.'
                    return render_thymeleaf(request, 'register.html', ctx)

                hashed = hash_password(contrasena, cost=6)
                conn.execute(
                    "INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)",
                    (nombre, correo, hashed, rol_asignado),
                )
            return HttpResponseRedirect('/login?registrado=1')
        except MySQLIntegrityError:
            ctx = _base_context(request)
            ctx['error'] = 'Ese correo ya está registrado.'
            return render_thymeleaf(request, 'register.html', ctx)

    return render_thymeleaf(request, 'register.html', _base_context(request))


@csrf_exempt
def logout_view(request):
    request.session.flush()
    return HttpResponseRedirect('/login?logout=1')


@csrf_exempt
def recuperar_cuenta_view(request):
    if request.method == 'POST':
        correo = (request.POST.get('correo') or '').strip()
        nombre = (request.POST.get('nombre') or '').strip()
        nueva = request.POST.get('nuevaContrasena') or ''
        confirmar = request.POST.get('confirmarContrasena') or ''

        if not correo:
            ctx = _base_context(request)
            ctx['error'] = 'Primero verifica tu correo con Google.'
            return render_thymeleaf(request, 'recuperar-cuenta.html', ctx)

        if len(nueva) < 4 or nueva != confirmar:
            ctx = _base_context(request)
            ctx['error'] = 'Las contraseñas deben coincidir y tener al menos 4 caracteres.'
            return render_thymeleaf(request, 'recuperar-cuenta.html', ctx)

        hashed = hash_password(nueva, cost=6)
        rol_asignado = determinar_rol_por_correo(correo)

        with get_db() as conn:
            row = conn.execute(
                "SELECT * FROM usuarios WHERE lower(correo) = lower(?)",
                (correo,),
            ).fetchone()

            if row:
                conn.execute(
                    "UPDATE usuarios SET contrasena = ?, rol = ? WHERE id = ?",
                    (hashed, rol_asignado, row['id']),
                )
                user_obj = {'id': row['id'], 'correo': correo, 'rol': rol_asignado}
            else:
                nombre_final = nombre or correo.split('@')[0].replace('.', ' ').title()
                res = conn.execute(
                    "INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)",
                    (nombre_final, correo, hashed, rol_asignado),
                )
                user_obj = {'id': res.lastrowid, 'correo': correo, 'rol': rol_asignado}

        request.session['usuario_id'] = user_obj['id']
        return HttpResponseRedirect(_url_destino_usuario(user_obj))

    return render_thymeleaf(request, 'recuperar-cuenta.html', _base_context(request))


@csrf_exempt
def google_auth_view(request):
    if request.method == 'POST':
        correo = (request.POST.get('correo') or '').strip()
        nombre = (request.POST.get('nombre') or '').strip()
        provider = (request.POST.get('provider') or 'google').strip().lower()

        if not correo or '@' not in correo:
            return HttpResponseRedirect('/registro')

        rol_asignado = determinar_rol_por_correo(correo)

        with get_db() as conn:
            row = conn.execute(
                "SELECT * FROM usuarios WHERE lower(correo) = lower(?)",
                (correo,),
            ).fetchone()

            if row:
                if row['rol'] != rol_asignado:
                    conn.execute("UPDATE usuarios SET rol = ? WHERE id = ?", (rol_asignado, row['id']))
                user_obj = {'id': row['id'], 'correo': row['correo'], 'rol': rol_asignado}
            else:
                nombre_final = nombre or correo.split('@')[0].replace('.', ' ').title()
                oauth_pass = hash_password(f'{provider}_oauth_{correo}', cost=6)
                res = conn.execute(
                    "INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)",
                    (nombre_final, correo, oauth_pass, rol_asignado),
                )
                user_obj = {'id': res.lastrowid, 'correo': correo, 'rol': rol_asignado}

        request.session['usuario_id'] = user_obj['id']
        return HttpResponseRedirect(_url_destino_usuario(user_obj))

    return HttpResponseRedirect('/registro')


# ══════════════════════════════════════════════════════════════
# PANEL DE ADMINISTRADOR (Exclusivo para correos @handapp.com)
# ══════════════════════════════════════════════════════════════

def _admin_context(request, user: dict) -> dict:
    ctx = _base_context(request)
    ctx['nombreAdmin'] = user['nombre']
    ctx['inicialAdmin'] = user['nombre'][:1].upper()
    ctx['correoAdmin'] = user['correo']
    flash_msg = request.session.pop('flash_mensaje', None)
    flash_err = request.session.pop('flash_error', None)
    if flash_msg:
        ctx['mensaje'] = flash_msg
    if flash_err:
        ctx['error'] = flash_err
    return ctx


def admin_panel(request):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect('/login?requerido=1')

    with get_db() as conn:
        usuarios = conn.execute("SELECT * FROM usuarios ORDER BY id ASC").fetchall()

    total = len(usuarios)
    estudiantes = sum(1 for u in usuarios if u['rol'] == 'ESTUDIANTE')
    editores = sum(1 for u in usuarios if u['rol'] == 'EDITOR')
    administradores = sum(1 for u in usuarios if u['rol'] == 'ADMINISTRADOR')

    ctx = _admin_context(request, user)
    ctx.update({
        'usuarios': usuarios,
        'totalUsuarios': total,
        'totalEstudiantes': estudiantes,
        'totalEditores': editores,
        'totalAdministradores': administradores,
        'pctEstudiantes': 0 if total == 0 else round((estudiantes * 100.0) / total),
        'pctEditores': 0 if total == 0 else round((editores * 100.0) / total),
        'pctAdministradores': 0 if total == 0 else round((administradores * 100.0) / total),
    })
    return render_thymeleaf(request, 'admin/panel.html', ctx)


@csrf_exempt
def admin_usuario_nuevo(request):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect('/login?requerido=1')

    ctx = _admin_context(request, user)
    ctx['esNuevo'] = True

    if request.method == 'POST':
        nombre = (request.POST.get('nombre') or '').strip()
        correo = (request.POST.get('correo') or '').strip()
        contrasena = request.POST.get('contrasena') or ''
        rol = (request.POST.get('rol') or 'ESTUDIANTE').strip().upper()

        ctx['usuarioForm'] = {'nombre': nombre, 'correo': correo, 'rol': rol}

        err_dom = validar_dominio_rol(correo, rol)
        if err_dom:
            ctx['error'] = err_dom
            return render_thymeleaf(request, 'admin/usuario-form.html', ctx)

        with get_db() as conn:
            existe = conn.execute(
                "SELECT id FROM usuarios WHERE lower(correo) = lower(?)",
                (correo,),
            ).fetchone()
            if existe:
                ctx['error'] = 'Ese correo ya está registrado.'
                return render_thymeleaf(request, 'admin/usuario-form.html', ctx)

            hashed = hash_password(contrasena, cost=6)
            conn.execute(
                "INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)",
                (nombre, correo, hashed, rol),
            )

        request.session['flash_mensaje'] = 'Usuario creado correctamente en MySQL.'
        return HttpResponseRedirect('/admin/panel')

    ctx['usuarioForm'] = {'nombre': '', 'correo': '', 'rol': 'ESTUDIANTE'}
    return render_thymeleaf(request, 'admin/usuario-form.html', ctx)


@csrf_exempt
def admin_usuario_editar(request, usuario_id: int):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect('/login?requerido=1')

    with get_db() as conn:
        objetivo = conn.execute("SELECT * FROM usuarios WHERE id = ?", (usuario_id,)).fetchone()
    if not objetivo:
        return HttpResponseRedirect('/admin/panel')

    ctx = _admin_context(request, user)
    ctx['esNuevo'] = False

    if request.method == 'POST':
        nombre = (request.POST.get('nombre') or '').strip()
        correo = (request.POST.get('correo') or '').strip()
        contrasena = request.POST.get('contrasena') or ''
        rol = (request.POST.get('rol') or objetivo['rol']).strip().upper()

        ctx['usuarioForm'] = {'id': usuario_id, 'nombre': nombre, 'correo': correo, 'rol': rol}

        err_dom = validar_dominio_rol(correo, rol)
        if err_dom:
            ctx['error'] = err_dom
            return render_thymeleaf(request, 'admin/usuario-form.html', ctx)

        with get_db() as conn:
            duplicado = conn.execute(
                "SELECT id FROM usuarios WHERE lower(correo) = lower(?) AND id != ?",
                (correo, usuario_id),
            ).fetchone()
            if duplicado:
                ctx['error'] = 'Ese correo ya está en uso por otro usuario.'
                return render_thymeleaf(request, 'admin/usuario-form.html', ctx)

            if contrasena.strip():
                hashed = hash_password(contrasena, cost=6)
                conn.execute(
                    "UPDATE usuarios SET nombre = ?, correo = ?, contrasena = ?, rol = ? WHERE id = ?",
                    (nombre, correo, hashed, rol, usuario_id),
                )
            else:
                conn.execute(
                    "UPDATE usuarios SET nombre = ?, correo = ?, rol = ? WHERE id = ?",
                    (nombre, correo, rol, usuario_id),
                )

        request.session['flash_mensaje'] = 'Usuario actualizado correctamente en MySQL.'
        return HttpResponseRedirect('/admin/panel')

    ctx['usuarioForm'] = dict(objetivo)
    return render_thymeleaf(request, 'admin/usuario-form.html', ctx)


@csrf_exempt
def admin_usuario_eliminar(request, usuario_id: int):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect('/login?requerido=1')

    if request.method == 'POST':
        if usuario_id == user['id']:
            request.session['flash_error'] = 'No puedes eliminar tu propia cuenta.'
            return HttpResponseRedirect('/admin/panel')

        with get_db() as conn:
            conn.execute("DELETE FROM progreso_estudiante WHERE estudiante_id = ?", (usuario_id,))
            conn.execute("DELETE FROM usuarios WHERE id = ?", (usuario_id,))

        request.session['flash_mensaje'] = 'Usuario eliminado correctamente de MySQL.'
    return HttpResponseRedirect('/admin/panel')


def _construir_filas_reporte(busqueda: str | None, rol_filtro: str | None) -> list[dict]:
    with get_db() as conn:
        usuarios = conn.execute("SELECT * FROM usuarios ORDER BY id ASC").fetchall()
        progresos_all = conn.execute(
            """
            SELECT p.*, l.titulo AS titulo_leccion
            FROM progreso_estudiante p
            JOIN lecciones l ON l.id = p.leccion_id
            ORDER BY p.fecha_completado DESC
            """
        ).fetchall()

    prog_por_est = {}
    for p in progresos_all:
        prog_por_est.setdefault(p['estudiante_id'], []).append(p)

    b_low = (busqueda or '').strip().lower()
    r_up = (rol_filtro or '').strip().upper()

    filas = []
    for u in usuarios:
        if r_up and u['rol'] != r_up:
            continue
        if b_low and b_low not in u['nombre'].lower() and b_low not in u['correo'].lower():
            continue

        progs_list = []
        completadas = 0
        suma_pts = 0.0
        cnt_pts = 0

        if u['rol'] == 'ESTUDIANTE':
            for p in prog_por_est.get(u['id'], []):
                comp = bool(p.get('completado'))
                pts = p.get('puntaje')
                progs_list.append({
                    'tituloLeccion': p['titulo_leccion'],
                    'completado': comp,
                    'puntaje': pts,
                    'preguntaActual': p.get('pregunta_actual'),
                })
                if comp:
                    completadas += 1
                    if pts is not None:
                        suma_pts += float(pts)
                        cnt_pts += 1

        filas.append({
            'id': u['id'],
            'nombre': u['nombre'],
            'correo': u['correo'],
            'rol': u['rol'],
            'leccionesCompletadas': completadas,
            'promedioPuntaje': (suma_pts / cnt_pts) if cnt_pts > 0 else None,
            'progresos': progs_list,
        })
    return filas


def admin_reportes(request):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect('/login?requerido=1')

    busqueda = request.GET.get('busqueda', '')
    rol = request.GET.get('rol', '')
    filas = _construir_filas_reporte(busqueda, rol)

    ctx = _admin_context(request, user)
    ctx.update({
        'filas': filas,
        'busqueda': busqueda,
        'rolSeleccionado': rol,
    })
    return render_thymeleaf(request, 'admin/reportes.html', ctx)


def admin_exportar_reporte(request, formato: str):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect('/login?requerido=1')

    busqueda = request.GET.get('busqueda', '')
    rol = request.GET.get('rol', '')
    filas = _construir_filas_reporte(busqueda, rol)
    fmt = (formato or 'csv').lower()
    logo_path = Path(__file__).resolve().parent.parent / 'resources' / 'static' / 'IMG' / 'logo_handapp.png'
    if not logo_path.exists():
        logo_path = Path(__file__).resolve().parent.parent / 'resources' / 'static' / 'IMG' / 'manos.png'

    if fmt == 'excel':
        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
            from openpyxl.drawing.image import Image as XLImage

            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "Reporte Usuarios HandApp"

            purple_dark = PatternFill("solid", fgColor="4F46E5")
            purple_main = PatternFill("solid", fgColor="6366F1")
            aqua_fill = PatternFill("solid", fgColor="2EDDCF")
            zebra_purple = PatternFill("solid", fgColor="F5F3FF")
            zebra_aqua = PatternFill("solid", fgColor="F0FDFA")
            thin_border = Border(
                left=Side(style='thin', color='CBD5E1'),
                right=Side(style='thin', color='CBD5E1'),
                top=Side(style='thin', color='CBD5E1'),
                bottom=Side(style='thin', color='CBD5E1'),
            )

            ws.merge_cells("A1:G1")
            ws["A1"] = "      HANDAPP OFICIAL — REPORTE DE USUARIOS Y PROGRESO LSC"
            ws["A1"].fill = purple_dark
            ws["A1"].font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
            ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
            ws.row_dimensions[1].height = 42

            if logo_path.exists():
                img = XLImage(str(logo_path))
                img.width = 165
                img.height = 46
                ws.add_image(img, "A1")

            ws.merge_cells("A2:G2")
            ws["A2"] = f"Generado: {datetime.now().strftime('%d/%m/%Y %H:%M')}  |  Filtro: '{busqueda or 'Todos'}'  |  Rol: {rol or 'Todos'}  |  Total: {len(filas)} registros"
            ws["A2"].fill = aqua_fill
            ws["A2"].font = Font(name="Calibri", size=10, bold=True, color="0F172A")
            ws["A2"].alignment = Alignment(horizontal="center", vertical="center")
            ws.row_dimensions[2].height = 22

            headers = ['ID', 'Nombre', 'Correo', 'Rol', 'Lecciones Completadas', 'Promedio (%)', 'Detalle de Lecciones']
            ws.append([])
            ws.append(headers)
            for col_idx in range(1, 8):
                c = ws.cell(row=4, column=col_idx)
                c.fill = purple_main
                c.font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
                c.alignment = Alignment(horizontal="center", vertical="center")
            ws.row_dimensions[4].height = 26

            for idx, f in enumerate(filas, start=5):
                prom = f"{f['promedioPuntaje']:.1f}%" if f['promedioPuntaje'] is not None else 'N/A'
                det = "; ".join(f"{p['tituloLeccion']} ({p.get('puntaje') or 0}%)" for p in f.get('progresos', [])) or "Sin actividad"
                vals = [f['id'], f['nombre'], f['correo'], f['rol'], f['leccionesCompletadas'], prom, det]
                fill = zebra_purple if idx % 2 == 1 else zebra_aqua
                for col_idx, val in enumerate(vals, start=1):
                    cell = ws.cell(row=idx, column=col_idx, value=val)
                    cell.fill = fill
                    cell.border = thin_border
                    cell.font = Font(name="Calibri", size=10)

            for col_letter, width in zip(["A", "B", "C", "D", "E", "F", "G"], [8, 26, 30, 16, 22, 16, 45]):
                ws.column_dimensions[col_letter].width = width

            out = io.BytesIO()
            wb.save(out)
            resp = HttpResponse(out.getvalue(), content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            resp['Content-Disposition'] = 'attachment; filename="reporte-usuarios-handapp.xlsx"'
            return resp
        except Exception:
            pass

    if fmt == 'word':
        try:
            from docx import Document
            from docx.shared import Inches, Pt, RGBColor
            from docx.enum.text import WD_ALIGN_PARAGRAPH
            from docx.oxml import parse_xml
            from docx.oxml.ns import nsdecls

            doc = Document()
            if logo_path.exists():
                p_logo = doc.add_paragraph()
                p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_logo.add_run().add_picture(str(logo_path), width=Inches(2.3))

            p_title = doc.add_paragraph()
            p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r_t = p_title.add_run("HANDAPP OFICIAL — REPORTE DE USUARIOS Y PROGRESO LSC\n")
            r_t.bold = True
            r_t.font.size = Pt(15)
            r_t.font.color.rgb = RGBColor(0x4F, 0x46, 0xE5)

            r_sub = p_title.add_run(
                f"Identidad Visual: Morado (#6366F1) & Aguamarina (#2EDDCF) | Fecha: {datetime.now().strftime('%d/%m/%Y %H:%M')} | Registros: {len(filas)}"
            )
            r_sub.bold = True
            r_sub.font.size = Pt(9.5)
            r_sub.font.color.rgb = RGBColor(0x0D, 0x94, 0x88)

            headers = ['ID', 'Nombre', 'Correo', 'Rol', 'Completadas', 'Promedio']
            table = doc.add_table(rows=1, cols=len(headers))
            hdr_cells = table.rows[0].cells
            for i, h in enumerate(headers):
                hdr_cells[i].text = h
                shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="6366F1"/>')
                hdr_cells[i]._tc.get_or_add_tcPr().append(shd)
                for run in hdr_cells[i].paragraphs[0].runs:
                    run.bold = True
                    run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

            for idx, f in enumerate(filas):
                row_cells = table.add_row().cells
                prom = f"{f['promedioPuntaje']:.1f}%" if f['promedioPuntaje'] is not None else 'N/A'
                vals = [str(f['id']), f['nombre'], f['correo'], f['rol'], str(f['leccionesCompletadas']), prom]
                bg = "F5F3FF" if idx % 2 == 0 else "F0FDFA"
                for i, v in enumerate(vals):
                    row_cells[i].text = v
                    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{bg}"/>')
                    row_cells[i]._tc.get_or_add_tcPr().append(shd)

            out = io.BytesIO()
            doc.save(out)
            resp = HttpResponse(out.getvalue(), content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document')
            resp['Content-Disposition'] = 'attachment; filename="reporte-usuarios-handapp.docx"'
            return resp
        except Exception:
            pass

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(['ID', 'Nombre', 'Correo', 'Rol', 'Lecciones Completadas', 'Promedio Puntaje'])
    for f in filas:
        prom = f"{f['promedioPuntaje']:.1f}" if f['promedioPuntaje'] is not None else 'N/A'
        writer.writerow([f['id'], f['nombre'], f['correo'], f['rol'], f['leccionesCompletadas'], prom])

    content = '\ufeff' + buf.getvalue()
    resp = HttpResponse(content.encode('utf-8'), content_type='text/csv; charset=utf-8')
    resp['Content-Disposition'] = f'attachment; filename="reporte-usuarios-{formato}.csv"'
    return resp


# ══════════════════════════════════════════════════════════════
# PANEL DE EDITOR (Exclusivo para correos @editorhand.com)
# ══════════════════════════════════════════════════════════════

def _editor_context(request, user: dict) -> dict:
    ctx = _base_context(request)
    ctx['nombreEditor'] = user['nombre']
    ctx['inicialEditor'] = user['nombre'][:1].upper()
    ctx['correoEditor'] = user['correo']
    flash_msg = request.session.pop('flash_mensaje', None)
    flash_err = request.session.pop('flash_error', None)
    if flash_msg:
        ctx['mensaje'] = flash_msg
    if flash_err:
        ctx['error'] = flash_err
    return ctx


def editor_panel(request):
    user = _usuario_actual(request)
    if not _es_editor(user):
        return HttpResponseRedirect('/login?requerido=1')

    with get_db() as conn:
        lecciones = conn.execute("SELECT * FROM lecciones ORDER BY orden ASC").fetchall()

    total = len(lecciones)
    publicadas = sum(1 for l in lecciones if l.get('publicada'))

    ctx = _editor_context(request, user)
    ctx.update({
        'lecciones': lecciones,
        'totalLecciones': total,
        'totalPublicadas': publicadas,
        'totalBorrador': total - publicadas,
    })
    return render_thymeleaf(request, 'editor/panel.html', ctx)


@csrf_exempt
def editor_leccion_nueva(request):
    user = _usuario_actual(request)
    if not _es_editor(user):
        return HttpResponseRedirect('/login?requerido=1')

    ctx = _editor_context(request, user)
    ctx['esNueva'] = True

    if request.method == 'POST':
        titulo = (request.POST.get('titulo') or '').strip()
        descripcion = (request.POST.get('descripcion') or '').strip()
        contenido_url = (request.POST.get('contenidoUrl') or '').strip()
        orden = int(request.POST.get('orden') or 1)
        vista = (request.POST.get('vista') or '').strip()
        publicada = 1 if request.POST.get('publicada') else 0

        with get_db() as conn:
            conn.execute(
                """
                INSERT INTO lecciones (titulo, descripcion, contenido_url, orden, publicada, vista, creado_por_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (titulo, descripcion, contenido_url, orden, publicada, vista or None, user['id']),
            )

        request.session['flash_mensaje'] = 'Lección creada correctamente en MySQL.'
        return HttpResponseRedirect('/editor/panel')

    ctx['leccionForm'] = {'titulo': '', 'descripcion': '', 'contenidoUrl': '', 'orden': 1, 'vista': '', 'publicada': True}
    return render_thymeleaf(request, 'editor/leccion-form.html', ctx)


@csrf_exempt
def editor_leccion_editar(request, leccion_id: int):
    user = _usuario_actual(request)
    if not _es_editor(user):
        return HttpResponseRedirect('/login?requerido=1')

    with get_db() as conn:
        lec = conn.execute("SELECT * FROM lecciones WHERE id = ?", (leccion_id,)).fetchone()
    if not lec:
        return HttpResponseRedirect('/editor/panel')

    ctx = _editor_context(request, user)
    ctx['esNueva'] = False

    if request.method == 'POST':
        titulo = (request.POST.get('titulo') or '').strip()
        descripcion = (request.POST.get('descripcion') or '').strip()
        contenido_url = (request.POST.get('contenidoUrl') or '').strip()
        orden = int(request.POST.get('orden') or lec['orden'])
        vista = (request.POST.get('vista') or '').strip()
        publicada = 1 if request.POST.get('publicada') else 0

        with get_db() as conn:
            conn.execute(
                """
                UPDATE lecciones
                SET titulo = ?, descripcion = ?, contenido_url = ?, orden = ?, publicada = ?, vista = ?
                WHERE id = ?
                """,
                (titulo, descripcion, contenido_url, orden, publicada, vista or None, leccion_id),
            )

        request.session['flash_mensaje'] = 'Lección actualizada correctamente en MySQL.'
        return HttpResponseRedirect('/editor/panel')

    ctx['leccionForm'] = {
        'id': lec['id'],
        'titulo': lec['titulo'],
        'descripcion': lec.get('descripcion') or '',
        'contenidoUrl': lec.get('contenido_url') or '',
        'orden': lec['orden'],
        'vista': lec.get('vista') or '',
        'publicada': bool(lec.get('publicada')),
    }
    return render_thymeleaf(request, 'editor/leccion-form.html', ctx)


@csrf_exempt
def editor_leccion_eliminar(request, leccion_id: int):
    user = _usuario_actual(request)
    if not _es_editor(user):
        return HttpResponseRedirect('/login?requerido=1')

    if request.method == 'POST':
        with get_db() as conn:
            conn.execute("DELETE FROM progreso_estudiante WHERE leccion_id = ?", (leccion_id,))
            conn.execute("DELETE FROM lecciones WHERE id = ?", (leccion_id,))
        request.session['flash_mensaje'] = 'Lección eliminada correctamente de MySQL.'
    return HttpResponseRedirect('/editor/panel')


def editor_reportes(request):
    user = _usuario_actual(request)
    if not _es_editor(user):
        return HttpResponseRedirect('/login?requerido=1')

    with get_db() as conn:
        lecciones = conn.execute("SELECT * FROM lecciones ORDER BY orden ASC").fetchall()
        progresos = conn.execute("SELECT * FROM progreso_estudiante").fetchall()

    datos = []
    for lec in lecciones:
        lid = lec['id']
        intentos_lec = [p for p in progresos if p['leccion_id'] == lid]
        completados_lec = [p for p in intentos_lec if p.get('completado')]
        puntajes = [p['puntaje'] for p in completados_lec if p.get('puntaje') is not None]

        total_int = len(intentos_lec)
        total_comp = len(completados_lec)
        pct = 0 if total_int == 0 else round((total_comp * 100.0) / total_int)
        prom = round(sum(puntajes) / len(puntajes)) if puntajes else None

        datos.append({
            'leccionId': lid,
            'titulo': lec['titulo'],
            'totalIntentos': total_int,
            'totalCompletados': total_comp,
            'pctCompletado': pct,
            'promedioPuntaje': prom,
        })

    ctx = _editor_context(request, user)
    ctx['datos'] = datos
    return render_thymeleaf(request, 'editor/reportes.html', ctx)


# ══════════════════════════════════════════════════════════════
# ESTUDIANTE — LECCIONES Y QUIZ
# ══════════════════════════════════════════════════════════════

def estudiante_lecciones(request):
    if not _usuario_actual(request):
        return HttpResponseRedirect('/login?requerido=1')
    return render_thymeleaf(request, 'estudiante/lecciones.html', _base_context(request))


def estudiante_leccion_detalle(request, leccion_id: int):
    if not _usuario_actual(request):
        return HttpResponseRedirect('/login?requerido=1')
    with get_db() as conn:
        row = conn.execute("SELECT * FROM lecciones WHERE id = ?", (leccion_id,)).fetchone()
        if not row:
            row = conn.execute("SELECT * FROM lecciones WHERE orden = ?", (leccion_id,)).fetchone()
    if not row:
        return HttpResponseRedirect('/estudiante/lecciones')

    leccion = dict(row)
    ctx = _base_context(request)
    ctx['leccion'] = leccion

    vista = (leccion.get('vista') or '').strip()
    tpl_rel = f'estudiante/{vista}.html' if vista else 'estudiante/leccion-saludos.html'
    if not (Path(__file__).resolve().parent.parent.parent / 'resources' / 'templates' / tpl_rel).exists():
        tpl_rel = 'estudiante/leccion-saludos.html'
    return render_thymeleaf(request, tpl_rel, ctx)


@csrf_exempt
def completar_leccion(request, leccion_id: int):
    if request.method == 'POST':
        user = _usuario_actual(request)
        if not user:
            return JsonResponse({'ok': False, 'error': 'No autenticado'}, status=401)
        estudiante_id = user['id']
        puntaje = int(request.POST.get('puntaje') or 100)
        ahora = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        with get_db() as conn:
            existente = conn.execute(
                "SELECT id FROM progreso_estudiante WHERE estudiante_id = ? AND leccion_id = ?",
                (estudiante_id, leccion_id),
            ).fetchone()
            if existente:
                conn.execute(
                    """
                    UPDATE progreso_estudiante
                    SET completado = 1, puntaje = ?, pregunta_actual = 15,
                        fecha_completado = ?, ultima_actividad = ?
                    WHERE id = ?
                    """,
                    (puntaje, ahora, ahora, existente['id']),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO progreso_estudiante
                        (completado, fecha_completado, puntaje, estudiante_id, leccion_id, pregunta_actual, ultima_actividad)
                    VALUES (1, ?, ?, ?, ?, 15, ?)
                    """,
                    (ahora, puntaje, estudiante_id, leccion_id, ahora),
                )
        return JsonResponse({'ok': True, 'puntaje': puntaje})
    return HttpResponse(status=405)


# ══════════════════════════════════════════════════════════════
# CHATBOT IA GEMINI SOBRE LENGUA DE SEÑAS COLOMBIANA (LSC)
# ══════════════════════════════════════════════════════════════

def _call_gemini_rest(api_key: str, message: str) -> str | None:
    import json
    import urllib.request
    system_prompt = (
        "Eres el Asistente Oficial de Inteligencia Artificial de HandApp, experto en Lengua de Señas Colombiana (LSC), "
        "inclusión social, cultura sorda en Colombia (INSOR, FENASCOL) y guía de la plataforma HandApp junto a las mascotas Mili y Lulú. "
        "Responde siempre en español de forma clara, amable, pedagógica y estructurada, explicando paso a paso cómo colocar las manos, "
        "los dedos, el movimiento y la expresión facial cuando te pregunten por una seña en LSC."
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nPregunta del usuario: {message}"}]}
        ]
    }
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json; charset=UTF-8"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            candidates = data.get("candidates") or []
            if candidates:
                parts = candidates[0].get("content", {}).get("parts") or []
                if parts and parts[0].get("text"):
                    return str(parts[0]["text"]).strip()
    except Exception:
        return None
    return None


def _expert_lsc_reply(message: str) -> tuple[str, str]:
    import re
    import unicodedata
    norm = ''.join(
        c for c in unicodedata.normalize('NFD', message.lower())
        if unicodedata.category(c) != 'Mn'
    )
    spell_word = ""
    if any(k in norm for k in ("deletrea", "deletrear", "como se escribe")):
        tokens = re.findall(r"[a-zA-ZñÑ]+", message)
        word = tokens[-1].upper() if tokens else "HOLA"
        if 2 <= len(word) <= 12:
            spell_word = word
        return (
            f"🤟 **Deletreo Dactilológico en LSC para «{word}»:**\n\n"
            f"En la Lengua de Señas Colombiana usamos el abecedario dactilológico para deletrear nombres propios o palabras específicas. "
            f"Aquí abajo te muestro la secuencia exacta de señas letra por letra para **{word}**. "
            f"Mantén tu mano dominante a la altura del hombro/pecho sin tapar tu rostro.",
            spell_word,
        )

    if any(k in norm for k in ("hola", "saludo", "buenos dias", "buenas tardes", "buenas noches")):
        return (
            "👋 **Saludos en Lengua de Señas Colombiana (LSC):**\n\n"
            "• **Hola:** Coloca tu mano abierta cerca de la sien/frente y muévela hacia afuera con una sonrisa.\n"
            "• **Buenos días:** Toca tu barbilla con la punta de los dedos (*Bueno*) y abre los brazos hacia arriba como el sol que amanece (*Día*).\n"
            "• **Buenas tardes:** Haz la seña de *Bueno* y desliza tu mano abierta en arco desde la frente hacia el pecho.\n"
            "• **Buenas noches:** Haz la seña de *Bueno* y baja tu mano en arco frente al rostro simbolizando que cae la noche.\n"
            "• **¿Cómo estás?:** Señala a la persona y gira tus manos frente al pecho con expresión interrogativa.",
            "",
        )

    if any(k in norm for k in ("gracias", "por favor", "cortesia", "gusto")):
        return (
            "🙏 **Expresiones de Cortesía en LSC:**\n\n"
            "• **Gracias:** Lleva las yemas de los dedos de tu mano dominante a la barbilla y extiende la mano hacia adelante hacia la otra persona.\n"
            "• **Con mucho gusto:** Coloca la palma abierta sobre tu pecho y realiza un movimiento circular suave.\n"
            "• **Por favor:** Junta las palmas frente al pecho o haz un giro suave con la palma en el pecho acompañado de una expresión amable.",
            "",
        )

    if any(k in norm for k in ("numero", "contar", "uno", "dos", "tres", "cuatro", "cinco", "diez")):
        return (
            "🔢 **Los Números en LSC (1 al 10):**\n\n"
            "• **1 al 5:** Se realizan con una sola mano extendiendo los dedos progresivamente: **1** (índice), **2** (índice y medio), **3** (tres dedos), **4** (cuatro dedos sin pulgar) y **5** (mano abierta).\n"
            "• **6 al 9:** En LSC se siguen haciendo con **una sola mano** mediante configuraciones propias.\n"
            "• **10:** Se configura el puño con el pulgar extendido realizando un breve giro de muñeca.",
            "",
        )

    if any(k in norm for k in ("color", "rojo", "azul", "amarillo", "verde", "negro")):
        return (
            "🎨 **Los Colores en LSC:**\n\n"
            "• **Rojo:** El dedo índice toca el centro del labio inferior y desliza suavemente hacia abajo.\n"
            "• **Azul:** Mano configurada con la letra **A** realizando un giro corto al lado del pecho.\n"
            "• **Verde:** Mano configurada con la letra **V** deslizándose ligeramente hacia adelante.\n"
            "• **Negro:** El dedo índice recorre horizontalmente la ceja.\n"
            "• **Gramática LSC:** Primero se hace la seña del objeto (ej. *CAMISA*) y después su color (*AZUL*).",
            "",
        )

    if any(k in norm for k in ("familia", "mama", "papa", "hermano", "hijo")):
        return (
            "👨‍👩‍👧‍👦 **La Familia en LSC:**\n\n"
            "• **Familia:** Ambas manos frente al pecho trazan un círculo hacia afuera hasta unirse al frente.\n"
            "• **Mamá y Papá:** Se realizan con contacto suave cerca del rostro/mentón (Mamá) o parte superior/bigote (Papá).\n"
            "• **Hermano / Hermana:** Ambos dedos índices extendidos se colocan paralelos y se mueven juntos hacia adelante.\n"
            "• **Hijo / Hija:** La seña nace desde el pecho/brazos hacia adelante simbolizando descendencia.",
            "",
        )

    if any(k in norm for k in ("emocion", "feliz", "triste", "amor", "enojado")):
        return (
            "😄 **Emociones y Expresión Facial en LSC:**\n\n"
            "En LSC la expresión facial (*componente no manual*) representa más del 50% del significado emocional:\n"
            "• **Feliz / Alegre:** Las manos suben desde el pecho con energía mientras sonríes.\n"
            "• **Triste:** La mano desciende frente al rostro/pecho acompañada de mirada baja y hombros relajados.\n"
            "• **Amor / Querer:** Cruza ambas manos abrazando tu pecho sobre el corazón.",
            "",
        )

    return (
        "🤖💜 **¡Hola! Soy el Asistente IA de HandApp (Gemini LSC).**\n\n"
        "Puedo ayudarte en tiempo real con cualquier duda sobre **Lengua de Señas Colombiana (LSC)**:\n"
        "• Pregúntame **«¿Cómo se dice Hola, Gracias o Buenos días en LSC?»**\n"
        "• Pídeme **«Deletrea JULIANA»** (o cualquier palabra) y te mostraré las fotos reales de cada seña.\n"
        "• Pregúntame por **Números, Colores, Familia, Emociones** o **Gramática de la LSC**.",
        "",
    )


def chatbot_lsc_status(request):
    import os
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    return JsonResponse({
        "ok": True,
        "engine": "Google Gemini API + LSC Expert" if key else "Gemini Hybrid LSC Expert Ready",
        "hasServerKey": bool(key),
    })


@csrf_exempt
def chatbot_lsc_api(request):
    import json
    import os
    if request.method != "POST":
        return JsonResponse({"ok": False, "error": "Método no permitido"}, status=405)

    try:
        data = json.loads(request.body.decode("utf-8"))
    except Exception:
        data = request.POST

    message = str(data.get("message") or "").strip()
    client_key = str(data.get("apiKey") or "").strip()
    if not message:
        return JsonResponse({"ok": False, "reply": "Escribe una pregunta sobre LSC."}, status=400)

    active_key = client_key or os.environ.get("GEMINI_API_KEY", "").strip()
    reply = None
    source = "gemini-hybrid-lsc"

    if active_key:
        reply = _call_gemini_rest(active_key, message)
        if reply:
            source = "google-gemini-api"

    fallback_reply, spell_word = _expert_lsc_reply(message)
    if not reply:
        reply = fallback_reply

    return JsonResponse({
        "ok": True,
        "source": source,
        "reply": reply,
        "spellWord": spell_word,
    })


# ══════════════════════════════════════════════════════════════
# CARGAS MASIVAS (CSV Y EXCEL .XLSX) DIRECTO A MYSQL
# ══════════════════════════════════════════════════════════════

def _parse_uploaded_rows(uploaded_file) -> list[list[str]]:
    import zipfile
    import xml.etree.ElementTree as ET
    name = (uploaded_file.name or "").lower()
    raw = uploaded_file.read()
    rows = []

    if name.endswith(".xlsx"):
        with zipfile.ZipFile(io.BytesIO(raw)) as zf:
            shared = []
            if "xl/sharedStrings.xml" in zf.namelist():
                root_ss = ET.fromstring(zf.read("xl/sharedStrings.xml"))
                for si in root_ss.findall(".//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si"):
                    texts = [t.text or "" for t in si.findall(".//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")]
                    shared.append("".join(texts))
            sheet_xml = zf.read("xl/worksheets/sheet1.xml")
            root_sh = ET.fromstring(sheet_xml)
            ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
            for row_el in root_sh.findall(f".//{ns}row"):
                vals = []
                for c_el in row_el.findall(f"{ns}c"):
                    c_type = c_el.attrib.get("t", "")
                    v_el = c_el.find(f"{ns}v")
                    is_el = c_el.find(f".//{ns}t")
                    if c_type == "s" and v_el is not None and v_el.text is not None:
                        idx = int(v_el.text)
                        vals.append(shared[idx] if idx < len(shared) else "")
                    elif is_el is not None and is_el.text is not None:
                        vals.append(is_el.text)
                    elif v_el is not None and v_el.text is not None:
                        vals.append(v_el.text)
                    else:
                        vals.append("")
                if any(v.strip() for v in vals):
                    rows.append([v.strip() for v in vals])
    else:
        text = raw.decode("utf-8-sig", errors="replace")
        for line in text.splitlines():
            line = line.strip()
            if not line:
                continue
            sep = ";" if (";" in line and "," not in line) else ","
            rows.append([col.strip().strip('"') for col in line.split(sep)])
    return rows


def admin_plantilla_usuarios_csv(request):
    content = (
        "\uFEFFnombre,correo,contrasena,rol\n"
        "Laura Sofia Gomez,laura.gomez@gmail.com,Laura12345,ESTUDIANTE\n"
        "Andres Felipe Ruiz,andres.ruiz@gmail.com,Andres12345,ESTUDIANTE\n"
        "Camila Editor LSC,camila.editor@editorhand.com,Editor12345,EDITOR\n"
        "Mateo Admin LSC,mateo.admin@handapp.com,Admin12345,ADMINISTRADOR\n"
    )
    resp = HttpResponse(content.encode("utf-8"), content_type="text/csv; charset=utf-8")
    resp["Content-Disposition"] = 'attachment; filename="plantilla_carga_masiva_usuarios.csv"'
    return resp


@csrf_exempt
def admin_carga_masiva_usuarios(request):
    user = _usuario_actual(request)
    if not _es_admin(user):
        return HttpResponseRedirect("/login?requerido=1")

    if request.method == "POST" and request.FILES.get("archivo"):
        try:
            filas = _parse_uploaded_rows(request.FILES["archivo"])
            insertados = 0
            omitidos = 0
            with get_db() as conn:
                for i, cols in enumerate(filas):
                    if len(cols) < 2:
                        continue
                    nombre = cols[0].strip()
                    correo = cols[1].strip()
                    contrasena = cols[2].strip() if len(cols) >= 3 and cols[2].strip() else "HandApp1234"
                    if i == 0 and (correo.lower() in ("correo", "email") or "@" not in correo):
                        continue
                    if not nombre or "@" not in correo:
                        omitidos += 1
                        continue
                    existe = conn.execute("SELECT id FROM usuarios WHERE lower(correo) = lower(?)", (correo,)).fetchone()
                    if existe:
                        omitidos += 1
                        continue
                    rol = determinar_rol_por_correo(correo)
                    hashed = hash_password(contrasena, cost=6)
                    conn.execute(
                        "INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)",
                        (nombre, correo, hashed, rol),
                    )
                    insertados += 1
            request.session["flash_mensaje"] = f"✅ Carga masiva guardada en MySQL: {insertados} usuarios nuevos registrados, {omitidos} omitidos."
        except Exception as exc:
            request.session["flash_error"] = f"⚠️ Error en carga masiva: {exc}"
    return HttpResponseRedirect("/admin/panel")


def editor_plantilla_lecciones_csv(request):
    content = (
        "\uFEFForden,titulo,descripcion,vista,publicada\n"
        "7,Alimentos y Bebidas,Aprende las señas de comidas típicas y bebidas en LSC,leccion-cotidiana,true\n"
        "8,Profesiones y Oficios,Vocabulario en LSC sobre carreras y entorno laboral,leccion-saludos,true\n"
        "9,Lugares de la Ciudad,Señas de hospital universidad parque y transporte en LSC,leccion-cotidiana,true\n"
    )
    resp = HttpResponse(content.encode("utf-8"), content_type="text/csv; charset=utf-8")
    resp["Content-Disposition"] = 'attachment; filename="plantilla_carga_masiva_lecciones.csv"'
    return resp


@csrf_exempt
def editor_carga_masiva_lecciones(request):
    user = _usuario_actual(request)
    if not _es_editor(user):
        return HttpResponseRedirect("/login?requerido=1")

    if request.method == "POST" and request.FILES.get("archivo"):
        try:
            filas = _parse_uploaded_rows(request.FILES["archivo"])
            guardadas = 0
            with get_db() as conn:
                for i, cols in enumerate(filas):
                    if len(cols) < 2:
                        continue
                    orden_str = cols[0].strip()
                    titulo = cols[1].strip()
                    if i == 0 and (orden_str.lower() == "orden" or titulo.lower() == "titulo"):
                        continue
                    if not titulo:
                        continue
                    try:
                        orden = int(orden_str)
                    except ValueError:
                        orden = 7 + guardadas
                    desc = cols[2].strip() if len(cols) >= 3 and cols[2].strip() else f"Lección interactiva LSC: {titulo}"
                    vista = cols[3].strip() if len(cols) >= 4 and cols[3].strip() else "leccion-saludos"
                    pub = 0 if (len(cols) >= 5 and cols[4].strip().lower() in ("false", "0", "no")) else 1
                    conn.execute(
                        "INSERT INTO lecciones (titulo, descripcion, contenido_url, orden, publicada, vista, creado_por_id) VALUES (?, ?, '', ?, ?, ?, ?)",
                        (titulo, desc, orden, pub, vista, user["id"]),
                    )
                    guardadas += 1
            request.session["flash_mensaje"] = f"✅ Carga masiva guardada en MySQL: {guardadas} lecciones registradas correctamente."
        except Exception as exc:
            request.session["flash_error"] = f"⚠️ Error en carga masiva: {exc}"
    return HttpResponseRedirect("/editor/panel")


# ══════════════════════════════════════════════════════════════
# ARCADE DE JUEGOS LSC + API DE VIDEOS DE LA BIBLIOTECA DE SEÑAS
# ══════════════════════════════════════════════════════════════

def juegos_arcade(request):
    return render_thymeleaf(request, 'juegos.html', _base_context(request))


def _normalize_video_slug(raw: str) -> str:
    import re
    import unicodedata
    base = re.sub(r'\.[^.]+$', '', (raw or '').strip().lower())
    nfd = ''.join(c for c in unicodedata.normalize('NFD', base) if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '_', nfd).strip('_')


def api_biblioteca_videos(request):
    videos_dir = Path(__file__).resolve().parent.parent.parent / 'resources' / 'static' / 'VIDEOS'
    videos_dir.mkdir(parents=True, exist_ok=True)
    allowed = {'.mp4', '.webm', '.ogg', '.mov'}
    mapa = {}
    archivos = []
    for p in sorted(videos_dir.iterdir()):
        if p.is_file() and p.suffix.lower() in allowed:
            slug = _normalize_video_slug(p.name)
            url = f'/VIDEOS/{p.name}'
            mapa[slug] = url
            archivos.append({'slug': slug, 'filename': p.name, 'url': url})
    return JsonResponse({
        'ok': True,
        'carpeta': 'src/main/resources/static/VIDEOS/',
        'total': len(mapa),
        'mapa': mapa,
        'archivos': archivos,
    })


@csrf_exempt
def api_biblioteca_subir_video(request):
    if request.method != 'POST':
        return JsonResponse({'ok': False, 'error': 'Método no permitido'}, status=405)
    f = request.FILES.get('video')
    if not f:
        return JsonResponse({'ok': False, 'error': 'Selecciona un archivo de video (.mp4 o .webm).'}, status=400)
    ext = Path(f.name).suffix.lower() or '.mp4'
    if ext not in {'.mp4', '.webm', '.ogg', '.mov'}:
        return JsonResponse({'ok': False, 'error': 'Formato no soportado. Usa .mp4, .webm, .ogg o .mov.'}, status=400)

    slug = _normalize_video_slug(request.POST.get('slug') or f.name) or 'sena_lsc'
    final_name = slug + ext
    videos_dir = Path(__file__).resolve().parent.parent.parent / 'resources' / 'static' / 'VIDEOS'
    videos_dir.mkdir(parents=True, exist_ok=True)
    dest = videos_dir / final_name
    with open(dest, 'wb') as out_f:
        for chunk in f.chunks():
            out_f.write(chunk)
    return JsonResponse({
        'ok': True,
        'slug': slug,
        'filename': final_name,
        'url': f'/VIDEOS/{final_name}',
        'mensaje': 'Video guardado en la Biblioteca de Señas. ¡Disponible en Biblioteca, Lecciones y Juegos!',
    })


def secreto_09(request):
    return render_thymeleaf(request, 'secreto09.html', _base_context(request))


@csrf_exempt
def api_secreto09_foto_final(request):
    folder = Path(__file__).resolve().parent.parent.parent / 'resources' / 'static' / 'IMG' / 'secreto09'
    folder.mkdir(parents=True, exist_ok=True)
    exts = ('.jpg', '.jpeg', '.png', '.webp')
    if request.method == 'POST' and request.FILES.get('foto'):
        f = request.FILES['foto']
        ext = Path(f.name).suffix.lower()
        if ext not in exts:
            ext = '.jpg'
        for old_ext in exts:
            old_p = folder / ('foto_siguiente' + old_ext)
            if old_p.exists():
                old_p.unlink()
        dest = folder / ('foto_siguiente' + ext)
        with open(dest, 'wb') as out_f:
            for chunk in f.chunks():
                out_f.write(chunk)
        return JsonResponse({'ok': True, 'exists': True, 'url': f'/IMG/secreto09/foto_siguiente{ext}'})

    for ext in exts:
        p = folder / ('foto_siguiente' + ext)
        if p.exists():
            return JsonResponse({'ok': True, 'exists': True, 'url': f'/IMG/secreto09/foto_siguiente{ext}'})
    return JsonResponse({'ok': True, 'exists': False})
