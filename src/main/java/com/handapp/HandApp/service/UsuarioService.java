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

    public void crearDesdeAdmin(UsuarioFormDTO dto) {
        if (usuarioRepository.findByCorreo(dto.getCorreo()).isPresent()) {
            throw new IllegalStateException("Ese correo ya está registrado.");
        }
        validarDominioPorRol(dto.getCorreo(), dto.getRol());

        Usuario usuario = new Usuario();
        usuario.setNombre(dto.getNombre());
        usuario.setCorreo(dto.getCorreo());
        usuario.setContrasena(passwordEncoder.encode(dto.getContrasena()));
        usuario.setRol(dto.getRol());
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