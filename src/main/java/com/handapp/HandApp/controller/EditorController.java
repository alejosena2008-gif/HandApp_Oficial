package com.handapp.HandApp.controller;

import com.handapp.HandApp.dto.LeccionFormDTO;
import com.handapp.HandApp.dto.ResumenLeccionDTO;
import com.handapp.HandApp.model.Leccion;
import com.handapp.HandApp.model.Usuario;
import com.handapp.HandApp.repository.LeccionRepository;
import com.handapp.HandApp.repository.UsuarioRepository;
import com.handapp.HandApp.service.LeccionService;
import com.handapp.HandApp.service.ProgresoEstudianteService;
import com.handapp.HandApp.service.UsuarioService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@Controller
@RequestMapping("/editor")
public class EditorController {

    private static final Path SRC_VIDEOS = Paths.get("src", "main", "resources", "static", "VIDEOS");
    private static final Path TARGET_VIDEOS = Paths.get("target", "classes", "static", "VIDEOS");
    private static final Set<String> EXT_VIDEO = Set.of(".mp4", ".webm", ".mov", ".m4v");

    @Autowired
    private LeccionRepository leccionRepository;

    @Autowired
    private LeccionService leccionService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private ProgresoEstudianteService progresoEstudianteService;

    @GetMapping("/panel")
    public String panel(Model model) {
        List<Leccion> lecciones = leccionRepository.findAllByOrderByOrdenAsc();
        long publicadas = lecciones.stream().filter(Leccion::isPublicada).count();

        model.addAttribute("lecciones", lecciones);
        model.addAttribute("totalLecciones", lecciones.size());
        model.addAttribute("totalPublicadas", publicadas);
        model.addAttribute("totalBorrador", lecciones.size() - publicadas);

        agregarDatosEditorLogueado(model);
        return "editor/panel";
    }

    // ── Crear lección (Estudio Completo LSC) ──

    @GetMapping("/lecciones/nueva")
    public String mostrarFormularioNueva(Model model) {
        int siguienteOrden = (int) leccionRepository.count() + 1;
        LeccionFormDTO form = new LeccionFormDTO();
        form.setOrden(siguienteOrden);
        form.setPublicada(true);
        form.setVista("leccion-dinamica");
        model.addAttribute("leccionForm", form);
        model.addAttribute("esNueva", true);
        agregarDatosEditorLogueado(model);
        return "editor/leccion-form";
    }

    @PostMapping("/lecciones/nueva")
    public String crearLeccion(@ModelAttribute("leccionForm") LeccionFormDTO form,
                                RedirectAttributes redirectAttributes) {
        leccionService.crear(form, usuarioLogueado());
        redirectAttributes.addFlashAttribute("mensaje", "✅ Lección interactiva creada y lista en el Caminito LSC.");
        return "redirect:/editor/panel";
    }

    // ── Editar lección (Estudio Completo LSC) ──

    @GetMapping("/lecciones/{id}/editar")
    public String mostrarFormularioEditar(@PathVariable Long id, Model model) {
        Leccion leccion = leccionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Lección no encontrada"));

        LeccionFormDTO form = new LeccionFormDTO();
        form.setId(leccion.getId());
        form.setTitulo(leccion.getTitulo());
        form.setDescripcion(leccion.getDescripcion());
        form.setContenidoUrl(leccion.getContenidoUrl());
        form.setOrden(leccion.getOrden());
        form.setPublicada(leccion.isPublicada());
        form.setVista(leccion.getVista());
        form.setConfigJson(leccion.getConfigJson());

        model.addAttribute("leccionForm", form);
        model.addAttribute("esNueva", false);
        agregarDatosEditorLogueado(model);
        return "editor/leccion-form";
    }

    @PostMapping("/lecciones/{id}/editar")
    public String actualizarLeccion(@PathVariable Long id,
                                     @ModelAttribute("leccionForm") LeccionFormDTO form,
                                     RedirectAttributes redirectAttributes) {
        leccionService.actualizar(id, form);
        redirectAttributes.addFlashAttribute("mensaje", "✅ Lección actualizada correctamente con sus videos y actividades.");
        return "redirect:/editor/panel";
    }

    // ── Biblioteca de Videos desde el Estudio del Editor ──

    @GetMapping("/videos/lista")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> listarVideosEditor() {
        List<Map<String, String>> videos = new ArrayList<>();
        try {
            Files.createDirectories(SRC_VIDEOS);
            try (DirectoryStream<Path> stream = Files.newDirectoryStream(SRC_VIDEOS)) {
                for (Path p : stream) {
                    if (!Files.isRegularFile(p)) continue;
                    String fn = p.getFileName().toString();
                    String lower = fn.toLowerCase(Locale.ROOT);
                    int dot = lower.lastIndexOf('.');
                    if (dot < 0 || !EXT_VIDEO.contains(lower.substring(dot))) continue;
                    Map<String, String> item = new LinkedHashMap<>();
                    item.put("nombre", fn);
                    item.put("slug", fn.substring(0, dot));
                    item.put("url", "/VIDEOS/" + fn);
                    videos.add(item);
                }
            }
            videos.sort(Comparator.comparing(v -> v.get("nombre")));
        } catch (IOException ignored) {}
        return ResponseEntity.ok(Map.of("ok", true, "videos", videos));
    }

    @PostMapping("/videos/subir")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> subirVideoEditor(
            @RequestParam("video") MultipartFile archivo,
            @RequestParam(value = "slug", required = false) String slug) {
        if (archivo == null || archivo.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "error", "Selecciona un archivo de video (.mp4, .webm o .mov)."));
        }
        String orig = archivo.getOriginalFilename() != null ? archivo.getOriginalFilename().toLowerCase(Locale.ROOT) : "sena.mp4";
        String ext = ".mp4";
        int dot = orig.lastIndexOf('.');
        if (dot >= 0 && EXT_VIDEO.contains(orig.substring(dot))) {
            ext = orig.substring(dot);
        }
        String base = (slug != null && !slug.isBlank()) ? slug : (dot > 0 ? orig.substring(0, dot) : "sena");
        base = base.toLowerCase(Locale.ROOT)
                .replaceAll("[áàä]", "a").replaceAll("[éèë]", "e")
                .replaceAll("[íìï]", "i").replaceAll("[óòö]", "o")
                .replaceAll("[úùü]", "u").replace("ñ", "n")
                .replaceAll("[^a-z0-9_-]+", "_").replaceAll("^_+|_+$", "");
        if (base.isEmpty()) base = "sena_" + System.currentTimeMillis();
        String fileName = base + ext;

        try {
            Files.createDirectories(SRC_VIDEOS);
            Path dest = SRC_VIDEOS.resolve(fileName);
            Files.copy(archivo.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);
            try {
                if (Files.exists(Paths.get("target", "classes", "static"))) {
                    Files.createDirectories(TARGET_VIDEOS);
                    Files.copy(dest, TARGET_VIDEOS.resolve(fileName), StandardCopyOption.REPLACE_EXISTING);
                }
            } catch (IOException ignored) {}

            return ResponseEntity.ok(Map.of(
                    "ok", true,
                    "url", "/VIDEOS/" + fileName,
                    "slug", base,
                    "nombre", fileName
            ));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("ok", false, "error", "Error guardando video: " + e.getMessage()));
        }
    }

    @PostMapping("/perfil/foto")
    public String actualizarFotoEditor(@RequestParam("foto") MultipartFile foto,
                                       RedirectAttributes redirectAttributes) {
        try {
            usuarioService.actualizarFotoPropia(usuarioLogueado(), foto);
            redirectAttributes.addFlashAttribute("mensaje", "✅ Tu foto de perfil de Editor fue actualizada.");
        } catch (Exception e) {
            redirectAttributes.addFlashAttribute("error", "⚠️ " + e.getMessage());
        }
        return "redirect:/editor/panel";
    }

    // ── Eliminar lección ──

    @PostMapping("/lecciones/{id}/eliminar")
    public String eliminarLeccion(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        leccionService.eliminar(id);
        redirectAttributes.addFlashAttribute("mensaje", "Lección eliminada correctamente.");
        return "redirect:/editor/panel";
    }

    // ── Carga Masiva de Lecciones (CSV / Excel .xlsx) ──

    @PostMapping("/lecciones/carga-masiva")
    public String cargaMasivaLecciones(@RequestParam("archivo") org.springframework.web.multipart.MultipartFile archivo,
                                       RedirectAttributes redirectAttributes) {
        try {
            String resultado = leccionService.cargaMasivaLecciones(archivo, usuarioLogueado());
            redirectAttributes.addFlashAttribute("mensaje", "✅ " + resultado);
        } catch (Exception e) {
            redirectAttributes.addFlashAttribute("error", "⚠️ Error en carga masiva: " + e.getMessage());
        }
        return "redirect:/editor/panel";
    }

    @GetMapping("/lecciones/plantilla-csv")
    public org.springframework.http.ResponseEntity<byte[]> descargarPlantillaLeccionesCsv() {
        String csv = "\uFEFForden,titulo,descripcion,vista,publicada\n" +
                     "7,Alimentos y Bebidas,Aprende las señas de comidas típicas y bebidas en LSC,leccion-cotidiana,true\n" +
                     "8,Profesiones y Oficios,Vocabulario en LSC sobre carreras y entorno laboral,leccion-saludos,true\n" +
                     "9,Lugares de la Ciudad,Señas de hospital, universidad, parque y transporte en LSC,leccion-cotidiana,true\n";
        byte[] bytes = csv.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return org.springframework.http.ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=plantilla_carga_masiva_lecciones.csv")
                .contentType(org.springframework.http.MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }

    // ── Reportes (agregado, sin datos personales) ──

    @GetMapping("/reportes")
    public String reportes(Model model) {
        List<Leccion> lecciones = leccionRepository.findAllByOrderByOrdenAsc();
        Map<Long, Object[]> resumen = progresoEstudianteService.obtenerResumenPorLeccionComoMapa();

        List<ResumenLeccionDTO> datos = new ArrayList<>();
        for (Leccion leccion : lecciones) {
            Object[] fila = resumen.get(leccion.getId());
            ResumenLeccionDTO dto = new ResumenLeccionDTO();
            dto.setLeccionId(leccion.getId());
            dto.setTitulo(leccion.getTitulo());

            if (fila != null) {
                long totalIntentos = (long) fila[1];
                long totalCompletados = fila[2] != null ? (long) fila[2] : 0;
                Double promedio = (Double) fila[3];

                dto.setTotalIntentos(totalIntentos);
                dto.setTotalCompletados(totalCompletados);
                dto.setPctCompletado(totalIntentos == 0 ? 0 : (int) Math.round((totalCompletados * 100.0) / totalIntentos));
                dto.setPromedioPuntaje(promedio != null ? (int) Math.round(promedio) : null);
            } else {
                dto.setTotalIntentos(0);
                dto.setTotalCompletados(0);
                dto.setPctCompletado(0);
                dto.setPromedioPuntaje(null);
            }
            datos.add(dto);
        }

        model.addAttribute("datos", datos);
        agregarDatosEditorLogueado(model);
        return "editor/reportes";
    }

    // ── Utilidad ──

    private Usuario usuarioLogueado() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return usuarioRepository.findByCorreo(auth.getName()).orElse(null);
    }

    private void agregarDatosEditorLogueado(Model model) {
        Usuario editor = usuarioLogueado();
        if (editor != null) {
            model.addAttribute("nombreEditor", editor.getNombre());
            model.addAttribute("inicialEditor", editor.getNombre().substring(0, 1).toUpperCase());
            model.addAttribute("correoEditor", editor.getCorreo());
            model.addAttribute("fotoEditor", editor.getFotoUrl());
        }
    }
}