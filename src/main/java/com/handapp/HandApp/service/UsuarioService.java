package com.handapp.HandApp.service;

import com.handapp.HandApp.dto.RegistroDTO;
import com.handapp.HandApp.dto.UsuarioFormDTO;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.handapp.HandApp.model.Usuario;
import com.handapp.HandApp.repository.ProgresoEstudianteRepository;
import com.handapp.HandApp.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService implements UserDetailsService {

    private static final String DOMINIO_ADMIN  = "@handapp.com";
    private static final String DOMINIO_EDITOR = "@editorhand.com";

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private ProgresoEstudianteRepository progresoEstudianteRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public UserDetails loadUserByUsername(String correo) throws UsernameNotFoundException {
        Usuario usuario = usuarioRepository.findByCorreo(correo)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado: " + correo));

        return User.builder()
                .username(usuario.getCorreo())
                .password(usuario.getContrasena())
                .authorities(new SimpleGrantedAuthority("ROLE_" + usuario.getRol().name()))
                .build();
    }

    public void registrar(RegistroDTO dto) {
        Usuario usuario = new Usuario();
        usuario.setNombre(dto.getNombre());
        usuario.setCorreo(dto.getCorreo());
        usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));

        String correoLower = dto.getCorreo() != null ? dto.getCorreo().trim().toLowerCase() : "";
        if (correoLower.endsWith(DOMINIO_ADMIN)) {
            usuario.setRol(Usuario.Rol.ADMINISTRADOR);
        } else if (correoLower.endsWith(DOMINIO_EDITOR)) {
            usuario.setRol(Usuario.Rol.EDITOR);
        } else {
            usuario.setRol(Usuario.Rol.ESTUDIANTE);
        }
        usuarioRepository.save(usuario);
    }

    // ── Gestión desde el panel de administrador ──

    private static final java.nio.file.Path SRC_AVATARES = java.nio.file.Paths.get("src", "main", "resources", "static", "IMG", "avatares");
    private static final java.nio.file.Path TARGET_AVATARES = java.nio.file.Paths.get("target", "classes", "static", "IMG", "avatares");
    private static final java.util.Set<String> EXT_IMG = java.util.Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");

    public String guardarFotoAvatar(Long usuarioId, org.springframework.web.multipart.MultipartFile archivo) throws java.io.IOException {
        if (archivo == null || archivo.isEmpty()) return null;
        String orig = archivo.getOriginalFilename() != null ? archivo.getOriginalFilename().toLowerCase(java.util.Locale.ROOT) : "avatar.jpg";
        String ext = ".jpg";
        int dot = orig.lastIndexOf('.');
        if (dot >= 0) {
            String candidate = orig.substring(dot);
            if (EXT_IMG.contains(candidate)) ext = candidate;
        }
        String fileName = "user_" + usuarioId + "_" + System.currentTimeMillis() + ext;
        java.nio.file.Files.createDirectories(SRC_AVATARES);
        java.nio.file.Path dest = SRC_AVATARES.resolve(fileName);
        java.nio.file.Files.copy(archivo.getInputStream(), dest, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        try {
            if (java.nio.file.Files.exists(java.nio.file.Paths.get("target", "classes", "static"))) {
                java.nio.file.Files.createDirectories(TARGET_AVATARES);
                java.nio.file.Files.copy(dest, TARGET_AVATARES.resolve(fileName), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (java.io.IOException ignored) {}
        return "/IMG/avatares/" + fileName;
    }

    public void crearDesdeAdmin(UsuarioFormDTO dto) {
        crearDesdeAdmin(dto, null);
    }

    public void crearDesdeAdmin(UsuarioFormDTO dto, org.springframework.web.multipart.MultipartFile foto) {
        if (usuarioRepository.findByCorreo(dto.getCorreo()).isPresent()) {
            throw new IllegalStateException("Ese correo ya está registrado.");
        }
        validarDominioPorRol(dto.getCorreo(), dto.getRol());

        Usuario usuario = new Usuario();
        usuario.setNombre(dto.getNombre());
        usuario.setCorreo(dto.getCorreo());
        usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        usuario.setRol(dto.getRol());
        Usuario guardado = usuarioRepository.save(usuario);
        if (foto != null && !foto.isEmpty()) {
            try {
                String url = guardarFotoAvatar(guardado.getId(), foto);
                if (url != null) {
                    guardado.setFotoUrl(url);
                    usuarioRepository.save(guardado);
                }
            } catch (java.io.IOException ignored) {}
        }
    }

    public void actualizarRolYFoto(Long id, Usuario.Rol nuevoRol, org.springframework.web.multipart.MultipartFile foto) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

        if (nuevoRol != null) {
            usuario.setRol(nuevoRol);
        }
        if (foto != null && !foto.isEmpty()) {
            try {
                String url = guardarFotoAvatar(usuario.getId(), foto);
                if (url != null) {
                    usuario.setFotoUrl(url);
                }
            } catch (java.io.IOException e) {
                throw new IllegalStateException("No se pudo guardar la foto de perfil: " + e.getMessage());
            }
        }
        usuarioRepository.save(usuario);
    }

    public void actualizarFotoPropia(Usuario usuario, org.springframework.web.multipart.MultipartFile foto) throws java.io.IOException {
        if (usuario == null || foto == null || foto.isEmpty()) {
            throw new IllegalArgumentException("Selecciona una imagen válida (.jpg, .png o .webp).");
        }
        String url = guardarFotoAvatar(usuario.getId(), foto);
        usuario.setFotoUrl(url);
        usuarioRepository.save(usuario);
    }

    public void actualizar(Long id, UsuarioFormDTO dto) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

        if (usuarioRepository.existsByCorreoAndIdNot(dto.getCorreo(), id)) {
            throw new IllegalStateException("Ese correo ya está en uso por otro usuario.");
        }
        validarDominioPorRol(dto.getCorreo(), dto.getRol());

        usuario.setNombre(dto.getNombre());
        usuario.setCorreo(dto.getCorreo());
        usuario.setRol(dto.getRol());

        if (dto.getContrasena() != null && !dto.getContrasena().isBlank()) {
            usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        }

        usuarioRepository.save(usuario);
    }

    @Transactional
    public void eliminar(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));

        // Si el usuario es estudiante, primero borramos su progreso relacionado
        // (evita el error de foreign key al eliminar el usuario)
        if (usuario.getRol() == Usuario.Rol.ESTUDIANTE) {
            progresoEstudianteRepository.deleteAll(
                    progresoEstudianteRepository.findByEstudianteOrderByFechaCompletadoDesc(usuario)
            );
        }

        usuarioRepository.deleteById(id);
    }

    // ── Carga Masiva de Usuarios (CSV y Excel .xlsx) directo a MySQL ──

    @Transactional
    public String cargaMasivaUsuarios(org.springframework.web.multipart.MultipartFile archivo) throws Exception {
        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException("Debes seleccionar un archivo CSV o Excel (.xlsx).");
        }
        String nombreArchivo = archivo.getOriginalFilename() != null ? archivo.getOriginalFilename().toLowerCase() : "";
        java.util.List<String[]> filas = new java.util.ArrayList<>();

        if (nombreArchivo.endsWith(".xlsx")) {
            try (org.apache.poi.ss.usermodel.Workbook wb = new org.apache.poi.xssf.usermodel.XSSFWorkbook(archivo.getInputStream())) {
                org.apache.poi.ss.usermodel.Sheet sheet = wb.getSheetAt(0);
                org.apache.poi.ss.usermodel.DataFormatter fmt = new org.apache.poi.ss.usermodel.DataFormatter();
                for (org.apache.poi.ss.usermodel.Row row : sheet) {
                    if (row == null) continue;
                    String c0 = fmt.formatCellValue(row.getCell(0)).trim();
                    String c1 = fmt.formatCellValue(row.getCell(1)).trim();
                    String c2 = fmt.formatCellValue(row.getCell(2)).trim();
                    String c3 = fmt.formatCellValue(row.getCell(3)).trim();
                    if (!c0.isEmpty() || !c1.isEmpty()) {
                        filas.add(new String[]{c0, c1, c2, c3});
                    }
                }
            }
        } else {
            try (java.io.BufferedReader br = new java.io.BufferedReader(
                    new java.io.InputStreamReader(archivo.getInputStream(), java.nio.charset.StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    line = line.replace("\uFEFF", "").trim();
                    if (line.isEmpty()) continue;
                    String sep = line.contains(";") && !line.contains(",") ? ";" : ",";
                    String[] parts = line.split(sep);
                    filas.add(parts);
                }
            }
        }

        int insertados = 0;
        int omitidos = 0;

        for (int i = 0; i < filas.size(); i++) {
            String[] cols = filas.get(i);
            if (cols.length < 2) continue;
            String nombre = cols[0].replace("\"", "").trim();
            String correo = cols[1].replace("\"", "").trim();
            String pass = cols.length >= 3 && !cols[2].replace("\"", "").trim().isEmpty()
                    ? cols[2].replace("\"", "").trim()
                    : "HandApp1234";

            // Omitir fila de encabezado si contiene la palabra "correo" o "email"
            if (i == 0 && (correo.equalsIgnoreCase("correo") || correo.equalsIgnoreCase("email") || !correo.contains("@"))) {
                continue;
            }
            if (nombre.isEmpty() || !correo.contains("@")) {
                omitidos++;
                continue;
            }
            if (usuarioRepository.findByCorreo(correo).isPresent()) {
                omitidos++;
                continue;
            }

            Usuario nuevo = new Usuario();
            nuevo.setNombre(nombre);
            nuevo.setCorreo(correo);
            nuevo.setContrasena(passwordEncoder.encode(pass));

            String correoLower = correo.toLowerCase();
            if (correoLower.endsWith(DOMINIO_ADMIN)) {
                nuevo.setRol(Usuario.Rol.ADMINISTRADOR);
            } else if (correoLower.endsWith(DOMINIO_EDITOR)) {
                nuevo.setRol(Usuario.Rol.EDITOR);
            } else {
                nuevo.setRol(Usuario.Rol.ESTUDIANTE);
            }

            usuarioRepository.save(nuevo);
            insertados++;
        }

        return "Carga masiva guardada en MySQL: " + insertados + " usuarios nuevos registrados, " + omitidos + " omitidos (duplicados o inválidos).";
    }

    // ── Validación de dominio según rol ──

    private void validarDominioPorRol(String correo, Usuario.Rol rol) {
        if (correo == null || rol == null) return;
        String correoLower = correo.toLowerCase();

        if (rol == Usuario.Rol.ADMINISTRADOR && !correoLower.endsWith(DOMINIO_ADMIN)) {
            throw new IllegalStateException(
                    "Un administrador debe tener un correo terminado en " + DOMINIO_ADMIN);
        }

        if (rol == Usuario.Rol.EDITOR && !correoLower.endsWith(DOMINIO_EDITOR)) {
            throw new IllegalStateException(
                    "Un editor debe tener un correo terminado en " + DOMINIO_EDITOR);
        }

        if (rol == Usuario.Rol.ESTUDIANTE && (correoLower.endsWith(DOMINIO_ADMIN) || correoLower.endsWith(DOMINIO_EDITOR))) {
            throw new IllegalStateException(
                    "Los correos " + DOMINIO_ADMIN + " y " + DOMINIO_EDITOR + " son exclusivos para Administradores y Editores.");
        }
    }
}