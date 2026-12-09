package com.handapp.HandApp.controller;

import com.handapp.HandApp.model.Leccion;
import com.handapp.HandApp.model.ProgresoEstudiante;
import com.handapp.HandApp.model.Usuario;
import com.handapp.HandApp.repository.LeccionRepository;
import com.handapp.HandApp.repository.UsuarioRepository;
import com.handapp.HandApp.service.ProgresoEstudianteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;

@Controller
public class EstudianteController {

    private static final Path SRC_AVATARES = Paths.get("src", "main", "resources", "static", "IMG", "avatares");
    private static final Path TARGET_AVATARES = Paths.get("target", "classes", "static", "IMG", "avatares");
    private static final Set<String> EXT_IMG = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");

    @Autowired
    private LeccionRepository leccionRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private ProgresoEstudianteService progresoService;

    // ══════════════════════════════════════════════════════════════
    // PANEL DEL ESTUDIANTE (Perfil, Foto y Racha de Estudio)
    // ══════════════════════════════════════════════════════════════
    @GetMapping("/estudiante/panel")
    public String panelEstudiante(Model model) {
        Usuario estudiante = usuarioLogueado();
        cargarContextoEstudiante(model, estudiante);
        return "estudiante/panel";
    }

    // ══════════════════════════════════════════════════════════════
    // APARTADO DE PROGRESO EN FORMA DE RACHAS
    // ══════════════════════════════════════════════════════════════
    @GetMapping("/estudiante/progreso")
    public String progresoRachas(Model model) {
        Usuario estudiante = usuarioLogueado();
        cargarContextoEstudiante(model, estudiante);
        return "estudiante/progreso";
    }

    // ══════════════════════════════════════════════════════════════
    // CAMBIAR FOTO DE PERFIL (Guarda archivo + foto_url en MySQL)
    // ══════════════════════════════════════════════════════════════
    @PostMapping("/estudiante/perfil/foto")
    public String cambiarFoto(@RequestParam("foto") MultipartFile archivo,
                              RedirectAttributes redirectAttributes) {
        Usuario estudiante = usuarioLogueado();
        if (archivo == null || archivo.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "Selecciona una imagen válida (.jpg, .png o .webp).");
            return "redirect:/estudiante/panel";
        }
        String orig = archivo.getOriginalFilename() != null ? archivo.getOriginalFilename().toLowerCase(Locale.ROOT) : "avatar.jpg";
        String ext = ".jpg";
        int dot = orig.lastIndexOf('.');
        if (dot >= 0) {
            String candidate = orig.substring(dot);
            if (EXT_IMG.contains(candidate)) ext = candidate;
        }

        String fileName = "user_" + estudiante.getId() + "_" + System.currentTimeMillis() + ext;
        try {
            Files.createDirectories(SRC_AVATARES);
            Path dest = SRC_AVATARES.resolve(fileName);
            Files.copy(archivo.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);

            try {
                if (Files.exists(Paths.get("target", "classes", "static"))) {
                    Files.createDirectories(TARGET_AVATARES);
                    Files.copy(dest, TARGET_AVATARES.resolve(fileName), StandardCopyOption.REPLACE_EXISTING);
                }
            } catch (IOException ignored) {}

            String fotoUrl = "/IMG/avatares/" + fileName;
            estudiante.setFotoUrl(fotoUrl);
            usuarioRepository.save(estudiante);
            redirectAttributes.addFlashAttribute("mensaje", "✅ Foto de perfil actualizada y guardada en tu cuenta.");
        } catch (IOException e) {
            redirectAttributes.addFlashAttribute("error", "⚠️ No se pudo guardar la foto: " + e.getMessage());
        }
        return "redirect:/estudiante/panel";
    }

    @PostMapping("/estudiante/perfil/nombre")
    public String cambiarNombre(@RequestParam("nombre") String nombre,
                                RedirectAttributes redirectAttributes) {
        Usuario estudiante = usuarioLogueado();
        String limpio = nombre != null ? nombre.trim() : "";
        if (limpio.length() < 2) {
            redirectAttributes.addFlashAttribute("error", "Ingresa un nombre válido (mínimo 2 caracteres).");
            return "redirect:/estudiante/panel";
        }
        estudiante.setNombre(limpio);
        usuarioRepository.save(estudiante);
        redirectAttributes.addFlashAttribute("mensaje", "✅ Nombre actualizado correctamente.");
        return "redirect:/estudiante/panel";
    }

    // Servir avatares directo desde disco sin reiniciar Spring Boot
    @GetMapping("/IMG/avatares/{filename:.+}")
    @ResponseBody
    public ResponseEntity<Resource> servirAvatar(@PathVariable String filename) {
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return ResponseEntity.badRequest().build();
        }
        Path file = SRC_AVATARES.resolve(filename);
        if (!Files.exists(file)) file = TARGET_AVATARES.resolve(filename);
        if (!Files.exists(file) || !Files.isRegularFile(file)) return ResponseEntity.notFound().build();

        String lower = filename.toLowerCase(Locale.ROOT);
        MediaType mt = MediaType.IMAGE_JPEG;
        if (lower.endsWith(".png")) mt = MediaType.IMAGE_PNG;
        else if (lower.endsWith(".webp")) mt = MediaType.parseMediaType("image/webp");
        else if (lower.endsWith(".gif")) mt = MediaType.IMAGE_GIF;

        return ResponseEntity.ok()
                .contentType(mt)
                .header(HttpHeaders.CACHE_CONTROL, "no-cache")
                .body(new FileSystemResource(file));
    }

    // ══════════════════════════════════════════════════════════════
    // CAMINITO PROGRESIVO DE LECCIONES (Se desbloquean paso a paso)
    // ══════════════════════════════════════════════════════════════
    @GetMapping("/estudiante/lecciones")
    public String listar(Model model) {
        Usuario estudiante = usuarioLogueado();
        cargarContextoEstudiante(model, estudiante);
        return "estudiante/lecciones";
    }

    @GetMapping("/estudiante/lecciones/{id}")
    public String detalle(@PathVariable Long id, Model model, RedirectAttributes redirectAttributes) {
        Leccion leccion = leccionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Lección no encontrada"));
        Usuario estudiante = usuarioLogueado();

        List<Leccion> todas = leccionRepository.findAllByPublicadaTrueOrderByOrdenAsc();
        Map<Long, ProgresoEstudiante> progresoMap =
                progresoService.obtenerProgresoDeEstudianteComoMapa(estudiante.getId());

        if (!progresoService.estaLeccionDesbloqueada(estudiante, leccion, todas, progresoMap)) {
            redirectAttributes.addFlashAttribute("error",
                    "🔒 Completa la lección anterior en el caminito para desbloquear «" + leccion.getTitulo() + "».");
            return "redirect:/estudiante/lecciones";
        }

        ProgresoEstudiante progreso = progresoMap.get(id);
        model.addAttribute("leccion", leccion);
        model.addAttribute("progreso", progreso);
        model.addAttribute("configJson", leccion.getConfigJson());

        if (leccion.getConfigJson() != null && !leccion.getConfigJson().isBlank()) {
            return "estudiante/leccion-dinamica";
        }
        if (leccion.getVista() == null || leccion.getVista().isBlank()) {
            return "estudiante/leccion-pendiente";
        }
        return "estudiante/" + leccion.getVista();
    }

    @PostMapping("/estudiante/lecciones/{id}/progreso-parcial")
    public String guardarParcial(@PathVariable Long id,
                                 @RequestParam Integer preguntaActual,
                                 RedirectAttributes redirectAttributes) {
        Usuario estudiante = usuarioLogueado();
        progresoService.guardarProgresoParcial(estudiante.getId(), id, preguntaActual);
        redirectAttributes.addFlashAttribute("mensaje", "Progreso guardado (pregunta " + preguntaActual + ").");
        return "redirect:/estudiante/lecciones/" + id;
    }

    @PostMapping("/estudiante/lecciones/{id}/completar")
    public String completar(@PathVariable Long id,
                            @RequestParam Integer puntaje,
                            RedirectAttributes redirectAttributes) {
        Usuario estudiante = usuarioLogueado();
        progresoService.registrarProgreso(estudiante.getId(), id, puntaje);
        redirectAttributes.addFlashAttribute("mensaje", "🎉 ¡Lección completada! Puntaje: " + puntaje + " · ¡Siguiente nivel desbloqueado y racha actualizada!");
        return "redirect:/estudiante/lecciones";
    }

    private void cargarContextoEstudiante(Model model, Usuario estudiante) {
        List<Leccion> lecciones = leccionRepository.findAllByPublicadaTrueOrderByOrdenAsc();
        Map<Long, ProgresoEstudiante> progresoPorLeccion =
                progresoService.obtenerProgresoDeEstudianteComoMapa(estudiante.getId());

        List<Map<String, Object>> nodosCamino = new ArrayList<>();
        int completadas = 0;
        int sumaPuntajes = 0;
        int conPuntaje = 0;
        boolean siguienteEncontrado = false;

        for (int i = 0; i < lecciones.size(); i++) {
            Leccion l = lecciones.get(i);
            ProgresoEstudiante p = progresoPorLeccion.get(l.getId());
            boolean done = p != null && p.isCompletado();
            boolean unlocked = progresoService.estaLeccionDesbloqueada(estudiante, l, lecciones, progresoPorLeccion);

            if (done) {
                completadas++;
                if (p.getPuntaje() != null) {
                    sumaPuntajes += p.getPuntaje();
                    conPuntaje++;
                }
            }

            String estado;
            if (done) {
                estado = "completada";
            } else if (unlocked && !siguienteEncontrado) {
                estado = "actual";
                siguienteEncontrado = true;
            } else if (unlocked) {
                estado = "desbloqueada";
            } else {
                estado = "bloqueada";
            }

            Map<String, Object> nodo = new LinkedHashMap<>();
            nodo.put("id", l.getId());
            nodo.put("orden", l.getOrden());
            nodo.put("titulo", l.getTitulo());
            nodo.put("descripcion", l.getDescripcion());
            nodo.put("estado", estado);
            nodo.put("desbloqueada", unlocked);
            nodo.put("completada", done);
            nodo.put("puntaje", p != null ? p.getPuntaje() : null);
            nodo.put("fecha", p != null ? p.getFechaCompletado() : null);
            nodo.put("posicion", i % 4); // zigzag orgánico en el caminito
            nodosCamino.add(nodo);
        }

        int totalLecciones = lecciones.size();
        int porcentajeGlobal = totalLecciones > 0 ? Math.round((completadas * 100f) / totalLecciones) : 0;
        double promedio = conPuntaje > 0 ? Math.round((sumaPuntajes * 10.0) / conPuntaje) / 10.0 : 0.0;
        int rachaVigente = progresoService.obtenerRachaVigente(estudiante);

        model.addAttribute("estudiante", estudiante);
        model.addAttribute("lecciones", lecciones);
        model.addAttribute("nodosCamino", nodosCamino);
        model.addAttribute("progresoPorLeccion", progresoPorLeccion);
        model.addAttribute("nombreEstudiante", estudiante.getNombre());
        model.addAttribute("inicialEstudiante", estudiante.getNombre().substring(0, 1).toUpperCase());
        model.addAttribute("fotoEstudiante", estudiante.getFotoUrl());
        model.addAttribute("correoEstudiante", estudiante.getCorreo());
        model.addAttribute("rachaActual", rachaVigente);
        model.addAttribute("rachaMaxima", estudiante.getRachaMaxima());
        model.addAttribute("xpTotal", estudiante.getXpTotal());
        model.addAttribute("completadas", completadas);
        model.addAttribute("totalLecciones", totalLecciones);
        model.addAttribute("porcentajeGlobal", porcentajeGlobal);
        model.addAttribute("promedioPuntaje", promedio);
        model.addAttribute("semanaRacha", progresoService.obtenerCalendarioSemanal(estudiante));
        model.addAttribute("historialRachas", progresoService.obtenerHistorialRachas(estudiante));
        model.addAttribute("logueado", true);
    }

    private Usuario usuarioLogueado() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return usuarioRepository.findByCorreo(auth.getName())
                .orElseThrow(() -> new IllegalStateException("Usuario no encontrado"));
    }
}
