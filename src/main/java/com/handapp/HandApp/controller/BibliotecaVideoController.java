package com.handapp.HandApp.controller;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.Normalizer;
import java.util.*;

@RestController
public class BibliotecaVideoController {

    private static final Path SRC_VIDEOS_DIR = Paths.get("src", "main", "resources", "static", "VIDEOS");
    private static final Path TARGET_VIDEOS_DIR = Paths.get("target", "classes", "static", "VIDEOS");
    private static final Set<String> ALLOWED_EXT = Set.of(".mp4", ".webm", ".ogg", ".mov");

    private Path resolveVideosDir() {
        try {
            if (!Files.exists(SRC_VIDEOS_DIR)) {
                Files.createDirectories(SRC_VIDEOS_DIR);
            }
            return SRC_VIDEOS_DIR;
        } catch (IOException e) {
            return TARGET_VIDEOS_DIR;
        }
    }

    private String normalizeSlug(String raw) {
        if (raw == null) return "";
        String noExt = raw.replaceFirst("\\.[^.]+$", "");
        String nfd = Normalizer.normalize(noExt.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return nfd.replaceAll("[^a-z0-9]+", "_").replaceAll("^_+|_+$", "");
    }

    /**
     * Escanea en tiempo real los videos disponibles en la Biblioteca de Señas (src/main/resources/static/VIDEOS)
     * para que Lecciones, Juegos y Biblioteca detecten automáticamente cualquier video nuevo agregado.
     */
    @GetMapping("/api/biblioteca/videos")
    public Map<String, Object> listarVideosDisponibles() {
        Map<String, String> disponibles = new LinkedHashMap<>();
        List<Map<String, String>> archivos = new ArrayList<>();

        List<Path> dirs = List.of(SRC_VIDEOS_DIR, TARGET_VIDEOS_DIR);
        for (Path dir : dirs) {
            if (!Files.isDirectory(dir)) continue;
            try (var stream = Files.list(dir)) {
                stream.filter(Files::isRegularFile).forEach(path -> {
                    String name = path.getFileName().toString();
                    String lower = name.toLowerCase(Locale.ROOT);
                    boolean valid = ALLOWED_EXT.stream().anyMatch(lower::endsWith);
                    if (!valid) return;
                    String slug = normalizeSlug(name);
                    if (!disponibles.containsKey(slug)) {
                        String url = "/VIDEOS/" + name;
                        disponibles.put(slug, url);
                        Map<String, String> info = new LinkedHashMap<>();
                        info.put("slug", slug);
                        info.put("filename", name);
                        info.put("url", url);
                        archivos.add(info);
                    }
                });
            } catch (IOException ignored) {
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        res.put("carpeta", "src/main/resources/static/VIDEOS/");
        res.put("total", disponibles.size());
        res.put("mapa", disponibles);
        res.put("archivos", archivos);
        return res;
    }

    /**
     * Sirve los videos directamente desde el disco (con soporte HTTP Range nativo de Spring Resource)
     * para que funcionen al instante al copiar o subir archivos sin reiniciar Spring Boot.
     */
    @GetMapping({"/VIDEOS/{filename:.+}", "/videos/{filename:.+}"})
    public ResponseEntity<Resource> servirVideo(@PathVariable String filename) {
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return ResponseEntity.badRequest().build();
        }
        Path file = SRC_VIDEOS_DIR.resolve(filename);
        if (!Files.exists(file)) {
            file = TARGET_VIDEOS_DIR.resolve(filename);
        }
        if (!Files.exists(file) || !Files.isRegularFile(file)) {
            return ResponseEntity.notFound().build();
        }

        String lower = filename.toLowerCase(Locale.ROOT);
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (lower.endsWith(".mp4")) mediaType = MediaType.parseMediaType("video/mp4");
        else if (lower.endsWith(".webm")) mediaType = MediaType.parseMediaType("video/webm");
        else if (lower.endsWith(".ogg")) mediaType = MediaType.parseMediaType("video/ogg");
        else if (lower.endsWith(".mov")) mediaType = MediaType.parseMediaType("video/quicktime");

        Resource resource = new FileSystemResource(file);
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CACHE_CONTROL, "no-cache")
                .body(resource);
    }

    /**
     * Permite subir un video de seña (.mp4, .webm, .ogg, .mov) directamente desde la Biblioteca,
     * una Lección o un Juego, guardándolo al instante en la Biblioteca de Señas.
     */
    @PostMapping("/api/biblioteca/videos/subir")
    public ResponseEntity<Map<String, Object>> subirVideo(
            @RequestParam("slug") String rawSlug,
            @RequestParam("video") MultipartFile archivo) {

        Map<String, Object> res = new LinkedHashMap<>();
        if (archivo == null || archivo.isEmpty()) {
            res.put("ok", false);
            res.put("error", "Selecciona un archivo de video (.mp4 o .webm).");
            return ResponseEntity.badRequest().body(res);
        }

        String originalName = archivo.getOriginalFilename() != null ? archivo.getOriginalFilename() : "video.mp4";
        String ext = ".mp4";
        int dot = originalName.lastIndexOf('.');
        if (dot >= 0) {
            ext = originalName.substring(dot).toLowerCase(Locale.ROOT);
        }
        if (!ALLOWED_EXT.contains(ext)) {
            res.put("ok", false);
            res.put("error", "Formato no soportado. Usa .mp4, .webm, .ogg o .mov.");
            return ResponseEntity.badRequest().body(res);
        }

        String slug = normalizeSlug(rawSlug != null && !rawSlug.isBlank() ? rawSlug : originalName);
        if (slug.isBlank()) {
            slug = "sena_" + System.currentTimeMillis();
        }
        String finalName = slug + ext;

        try {
            Path dir = resolveVideosDir();
            // Eliminar versiones anteriores del mismo slug con otra extensión
            for (String oldExt : ALLOWED_EXT) {
                Files.deleteIfExists(dir.resolve(slug + oldExt));
            }
            Path dest = dir.resolve(finalName);
            Files.copy(archivo.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);

            // Sincronizar también en target/classes/static/VIDEOS si existe target/classes
            try {
                if (Files.exists(Paths.get("target", "classes", "static"))) {
                    Files.createDirectories(TARGET_VIDEOS_DIR);
                    for (String oldExt : ALLOWED_EXT) {
                        Files.deleteIfExists(TARGET_VIDEOS_DIR.resolve(slug + oldExt));
                    }
                    Files.copy(dest, TARGET_VIDEOS_DIR.resolve(finalName), StandardCopyOption.REPLACE_EXISTING);
                }
            } catch (IOException ignored) {
            }

            res.put("ok", true);
            res.put("slug", slug);
            res.put("filename", finalName);
            res.put("url", "/VIDEOS/" + finalName);
            res.put("mensaje", "Video guardado en la Biblioteca de Señas. ¡Ya está disponible en Biblioteca, Lecciones y Juegos!");
            return ResponseEntity.ok(res);
        } catch (IOException e) {
            res.put("ok", false);
            res.put("error", "No se pudo guardar el video: " + e.getMessage());
            return ResponseEntity.internalServerError().body(res);
        }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // SECCIÓN SECRETA /09 — ESPACIO PARA LA SIGUIENTE FOTO ESPECIAL
    // ══════════════════════════════════════════════════════════════════════════
    private static final Path SRC_09_DIR = Paths.get("src", "main", "resources", "static", "IMG", "secreto09");
    private static final Path TARGET_09_DIR = Paths.get("target", "classes", "static", "IMG", "secreto09");
    private static final List<String> IMG_EXTS = List.of(".jpg", ".jpeg", ".png", ".webp");

    @GetMapping("/api/09/foto-final")
    public Map<String, Object> obtenerFotoFinal09() {
        Map<String, Object> res = new LinkedHashMap<>();
        for (String ext : IMG_EXTS) {
            String name = "foto_siguiente" + ext;
            if (Files.exists(SRC_09_DIR.resolve(name)) || Files.exists(TARGET_09_DIR.resolve(name))) {
                res.put("ok", true);
                res.put("exists", true);
                res.put("url", "/IMG/secreto09/" + name);
                return res;
            }
        }
        res.put("ok", true);
        res.put("exists", false);
        return res;
    }

    @GetMapping("/IMG/secreto09/{filename:.+}")
    public ResponseEntity<Resource> servirFoto09(@PathVariable String filename) {
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return ResponseEntity.badRequest().build();
        }
        Path file = SRC_09_DIR.resolve(filename);
        if (!Files.exists(file)) {
            file = TARGET_09_DIR.resolve(filename);
        }
        if (!Files.exists(file) || !Files.isRegularFile(file)) {
            return ResponseEntity.notFound().build();
        }
        String lower = filename.toLowerCase(Locale.ROOT);
        MediaType mt = MediaType.IMAGE_JPEG;
        if (lower.endsWith(".png")) mt = MediaType.IMAGE_PNG;
        else if (lower.endsWith(".webp")) mt = MediaType.parseMediaType("image/webp");
        return ResponseEntity.ok()
                .contentType(mt)
                .header(HttpHeaders.CACHE_CONTROL, "no-cache")
                .body(new FileSystemResource(file));
    }

    @PostMapping("/api/09/foto-final")
    public ResponseEntity<Map<String, Object>> subirFotoFinal09(@RequestParam("foto") MultipartFile foto) {
        Map<String, Object> res = new LinkedHashMap<>();
        if (foto == null || foto.isEmpty()) {
            res.put("ok", false);
            res.put("error", "Selecciona una imagen.");
            return ResponseEntity.badRequest().body(res);
        }
        String orig = foto.getOriginalFilename() != null ? foto.getOriginalFilename().toLowerCase(Locale.ROOT) : "foto.jpg";
        String ext = ".jpg";
        if (orig.endsWith(".png")) ext = ".png";
        else if (orig.endsWith(".webp")) ext = ".webp";
        else if (orig.endsWith(".jpeg")) ext = ".jpeg";

        String finalName = "foto_siguiente" + ext;
        try {
            Files.createDirectories(SRC_09_DIR);
            for (String e : IMG_EXTS) Files.deleteIfExists(SRC_09_DIR.resolve("foto_siguiente" + e));
            Path dest = SRC_09_DIR.resolve(finalName);
            Files.copy(foto.getInputStream(), dest, StandardCopyOption.REPLACE_EXISTING);

            try {
                if (Files.exists(Paths.get("target", "classes", "static"))) {
                    Files.createDirectories(TARGET_09_DIR);
                    for (String e : IMG_EXTS) Files.deleteIfExists(TARGET_09_DIR.resolve("foto_siguiente" + e));
                    Files.copy(dest, TARGET_09_DIR.resolve(finalName), StandardCopyOption.REPLACE_EXISTING);
                }
            } catch (IOException ignored) {
            }

            res.put("ok", true);
            res.put("url", "/IMG/secreto09/" + finalName);
            return ResponseEntity.ok(res);
        } catch (IOException e) {
            res.put("ok", false);
            res.put("error", e.getMessage());
            return ResponseEntity.internalServerError().body(res);
        }
    }
}
