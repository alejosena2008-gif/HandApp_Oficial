package com.handapp.HandApp.service;

import com.handapp.HandApp.model.ActividadRacha;
import com.handapp.HandApp.model.Leccion;
import com.handapp.HandApp.model.ProgresoEstudiante;
import com.handapp.HandApp.model.Usuario;
import com.handapp.HandApp.repository.ActividadRachaRepository;
import com.handapp.HandApp.repository.LeccionRepository;
import com.handapp.HandApp.repository.ProgresoEstudianteRepository;
import com.handapp.HandApp.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
public class ProgresoEstudianteService {

    @Autowired
    private ProgresoEstudianteRepository progresoRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private LeccionRepository leccionRepository;

    @Autowired
    private ActividadRachaRepository actividadRachaRepository;

    /**
     * Registra la actividad diaria de estudio del estudiante en MySQL:
     * actualiza racha_actual, racha_maxima, ultima_fecha_racha, xp_total y la tabla actividad_racha.
     */
    public Usuario registrarActividadRacha(Usuario estudiante, int xpGanado, boolean sumoLeccion) {
        LocalDate hoy = LocalDate.now();
        LocalDate ultima = estudiante.getUltimaFechaRacha();
        int actual = estudiante.getRachaActual();
        int maxima = estudiante.getRachaMaxima();

        if (ultima == null) {
            actual = 1;
        } else if (ultima.equals(hoy)) {
            if (actual <= 0) actual = 1;
        } else if (ultima.equals(hoy.minusDays(1))) {
            actual = actual + 1;
        } else {
            actual = 1;
        }

        if (actual > maxima) {
            maxima = actual;
        }

        estudiante.setRachaActual(actual);
        estudiante.setRachaMaxima(maxima);
        estudiante.setUltimaFechaRacha(hoy);
        estudiante.setXpTotal(estudiante.getXpTotal() + Math.max(0, xpGanado));
        usuarioRepository.save(estudiante);

        ActividadRacha dia = actividadRachaRepository.findByUsuarioAndFecha(estudiante, hoy)
                .orElseGet(() -> {
                    ActividadRacha nueva = new ActividadRacha();
                    nueva.setUsuario(estudiante);
                    nueva.setFecha(hoy);
                    nueva.setLeccionesDia(0);
                    nueva.setXpDia(0);
                    return nueva;
                });
        if (sumoLeccion) {
            dia.setLeccionesDia(dia.getLeccionesDia() + 1);
        }
        dia.setXpDia(dia.getXpDia() + Math.max(0, xpGanado));
        actividadRachaRepository.save(dia);

        return estudiante;
    }

    /**
     * Devuelve la racha vigente (0 si pasaron más de 1 día sin estudiar desde la última fecha).
     */
    public int obtenerRachaVigente(Usuario usuario) {
        if (usuario == null || usuario.getUltimaFechaRacha() == null) {
            return usuario != null ? usuario.getRachaActual() : 0;
        }
        LocalDate hoy = LocalDate.now();
        LocalDate ultima = usuario.getUltimaFechaRacha();
        if (ultima.equals(hoy) || ultima.equals(hoy.minusDays(1))) {
            return usuario.getRachaActual();
        }
        return 0;
    }

    /**
     * Construye el calendario semanal (Lunes a Domingo) para el apartado de Progreso por Rachas.
     */
    public List<Map<String, Object>> obtenerCalendarioSemanal(Usuario estudiante) {
        LocalDate hoy = LocalDate.now();
        LocalDate lunes = hoy.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate domingo = lunes.plusDays(6);

        List<ActividadRacha> registros = actividadRachaRepository
                .findByUsuarioAndFechaBetweenOrderByFechaAsc(estudiante, lunes, domingo);
        Map<LocalDate, ActividadRacha> porFecha = new HashMap<>();
        for (ActividadRacha ar : registros) {
            porFecha.put(ar.getFecha(), ar);
        }

        String[] etiquetas = {"Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"};
        List<Map<String, Object>> semana = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate f = lunes.plusDays(i);
            ActividadRacha ar = porFecha.get(f);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("dia", etiquetas[i]);
            item.put("numero", f.getDayOfMonth());
            item.put("hoy", f.equals(hoy));
            item.put("futuro", f.isAfter(hoy));
            item.put("activo", ar != null);
            item.put("lecciones", ar != null ? ar.getLeccionesDia() : 0);
            item.put("xp", ar != null ? ar.getXpDia() : 0);
            semana.add(item);
        }
        return semana;
    }

    /**
     * Verifica si una lección está desbloqueada en el caminito progresivo.
     * - La 1ª lección siempre está desbloqueada.
     * - La lección N se desbloquea cuando la lección N-1 está completada en MySQL.
     * - Editores y Administradores tienen acceso libre para revisión.
     */
    public boolean estaLeccionDesbloqueada(Usuario usuario, Leccion objetivo, List<Leccion> leccionesOrdenadas,
                                           Map<Long, ProgresoEstudiante> progresoMap) {
        if (usuario != null && usuario.getRol() != Usuario.Rol.ESTUDIANTE) {
            return true;
        }
        for (int i = 0; i < leccionesOrdenadas.size(); i++) {
            Leccion l = leccionesOrdenadas.get(i);
            if (l.getId().equals(objetivo.getId())) {
                if (i == 0) return true;
                Leccion anterior = leccionesOrdenadas.get(i - 1);
                ProgresoEstudiante progAnt = progresoMap.get(anterior.getId());
                return progAnt != null && progAnt.isCompletado();
            }
        }
        return false;
    }

    public ProgresoEstudiante registrarProgreso(Long estudianteId, Long leccionId, Integer puntaje) {
        Usuario estudiante = usuarioRepository.findById(estudianteId)
                .orElseThrow(() -> new IllegalArgumentException("Estudiante no encontrado"));

        Leccion leccion = leccionRepository.findById(leccionId)
                .orElseThrow(() -> new IllegalArgumentException("Lección no encontrada"));

        ProgresoEstudiante progreso = progresoRepository
                .findByEstudianteAndLeccion(estudiante, leccion)
                .orElseGet(ProgresoEstudiante::new);

        progreso.setEstudiante(estudiante);
        progreso.setLeccion(leccion);
        progreso.setCompletado(true);
        progreso.setPuntaje(puntaje);
        progreso.setFechaCompletado(LocalDateTime.now());
        progreso.setUltimaActividad(LocalDateTime.now());
        ProgresoEstudiante guardado = progresoRepository.save(progreso);

        // Sumar XP y actualizar racha de estudio en MySQL
        int xpGanado = Math.max(50, puntaje != null ? puntaje : 100);
        registrarActividadRacha(estudiante, xpGanado, true);

        return guardado;
    }

    public ProgresoEstudiante guardarProgresoParcial(Long estudianteId, Long leccionId, Integer preguntaActual) {
        Usuario estudiante = usuarioRepository.findById(estudianteId)
                .orElseThrow(() -> new IllegalArgumentException("Estudiante no encontrado"));

        Leccion leccion = leccionRepository.findById(leccionId)
                .orElseThrow(() -> new IllegalArgumentException("Lección no encontrada"));

        ProgresoEstudiante progreso = progresoRepository
                .findByEstudianteAndLeccion(estudiante, leccion)
                .orElseGet(ProgresoEstudiante::new);

        progreso.setEstudiante(estudiante);
        progreso.setLeccion(leccion);
        progreso.setPreguntaActual(preguntaActual);
        progreso.setUltimaActividad(LocalDateTime.now());
        ProgresoEstudiante guardado = progresoRepository.save(progreso);

        registrarActividadRacha(estudiante, 10, false);

        return guardado;
    }

    public List<ProgresoEstudiante> obtenerProgresoDeEstudiante(Long estudianteId) {
        Usuario estudiante = usuarioRepository.findById(estudianteId)
                .orElseThrow(() -> new IllegalArgumentException("Estudiante no encontrado"));
        return progresoRepository.findByEstudianteOrderByFechaCompletadoDesc(estudiante);
    }

    public List<ProgresoEstudiante> obtenerProgresoDetalladoDeEstudiante(Usuario estudiante) {
        return progresoRepository.findByEstudianteConLeccion(estudiante);
    }

    public List<Object[]> obtenerResumenAgregadoPorLeccion() {
        return progresoRepository.resumenAgregadoPorLeccion();
    }

    public List<Object[]> obtenerConteoCompletadasPorEstudiante() {
        return progresoRepository.conteoCompletadasPorEstudiante();
    }

    public Map<Long, Object[]> obtenerResumenPorLeccionComoMapa() {
        Map<Long, Object[]> mapa = new HashMap<>();
        for (Object[] fila : progresoRepository.resumenAgregadoPorLeccion()) {
            mapa.put((Long) fila[0], fila);
        }
        return mapa;
    }

    public Map<Long, ProgresoEstudiante> obtenerProgresoDeEstudianteComoMapa(Long estudianteId) {
        Map<Long, ProgresoEstudiante> mapa = new HashMap<>();
        for (ProgresoEstudiante p : obtenerProgresoDeEstudiante(estudianteId)) {
            mapa.put(p.getLeccion().getId(), p);
        }
        return mapa;
    }

    public List<ActividadRacha> obtenerHistorialRachas(Usuario estudiante) {
        return actividadRachaRepository.findByUsuarioOrderByFechaDesc(estudiante);
    }
}
