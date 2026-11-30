package com.handapp.HandApp.controller;

import com.handapp.HandApp.dto.RegistroDTO;
import com.handapp.HandApp.model.Usuario;
import com.handapp.HandApp.repository.UsuarioRepository;
import com.handapp.HandApp.service.UsuarioService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.Optional;

@Controller
public class AuthController {

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping("/registro")
    public String mostrarRegistro(@ModelAttribute("registroDTO") RegistroDTO registroDTO) {
        return "register";
    }

    @PostMapping("/registro")
    public String registrar(@ModelAttribute("registroDTO") RegistroDTO registroDTO, Model model) {
        if (registroDTO.getContrasena() == null
                || !registroDTO.getContrasena().equals(registroDTO.getConfirmarContrasena())) {
            model.addAttribute("error", "Las contraseñas no coinciden.");
            return "register";
        }

        try {
            usuarioService.registrar(registroDTO);
        } catch (Exception e) {
            model.addAttribute("error", "Ese correo ya está registrado.");
            return "register";
        }

        return "redirect:/login?registrado";
    }

    @GetMapping("/recuperar-cuenta")
    public String mostrarRecuperarCuenta() {
        return "recuperar-cuenta";
    }

    @PostMapping("/recuperar-cuenta")
    public String procesarRecuperarCuenta(@RequestParam("correo") String correo,
                                          @RequestParam("nuevaContrasena") String nuevaContrasena,
                                          @RequestParam("confirmarContrasena") String confirmarContrasena,
                                          Model model) {
        if (nuevaContrasena == null || nuevaContrasena.length() < 8) {
            model.addAttribute("error", "La nueva contraseña debe tener al menos 8 caracteres.");
            return "recuperar-cuenta";
        }
        if (!nuevaContrasena.equals(confirmarContrasena)) {
            model.addAttribute("error", "Las contraseñas no coinciden.");
            return "recuperar-cuenta";
        }

        Optional<Usuario> opt = usuarioRepository.findByCorreo(correo.trim());
        if (opt.isEmpty()) {
            model.addAttribute("error", "No encontramos una cuenta con el correo " + correo);
            return "recuperar-cuenta";
        }

        Usuario u = opt.get();
        u.setContrasena(passwordEncoder.encode(nuevaContrasena));
        usuarioRepository.save(u);
        return "redirect:/login?recuperado";
    }

    @PostMapping({"/auth/google", "/auth/apple", "/auth/social"})
    public String socialAuth(@RequestParam("correo") String correo,
                             @RequestParam(value = "nombre", required = false) String nombre,
                             HttpServletRequest request) {
        String email = correo != null ? correo.trim() : "";
        if (email.isEmpty()) {
            return "redirect:/registro";
        }

        Usuario usuario = usuarioRepository.findByCorreo(email).orElseGet(() -> {
            RegistroDTO dto = new RegistroDTO();
            String finalName = (nombre != null && !nombre.isBlank())
                    ? nombre.trim()
                    : email.split("@")[0].replace(".", " ");
            dto.setNombre(finalName);
            dto.setCorreo(email);
            dto.setContrasena("oauth_" + email);
            dto.setConfirmarContrasena("oauth_" + email);
            usuarioService.registrar(dto);
            return usuarioRepository.findByCorreo(email).orElseThrow();
        });

        UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                usuario.getCorreo(),
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getRol().name()))
        );
        SecurityContext sc = SecurityContextHolder.getContext();
        sc.setAuthentication(authToken);
        HttpSession session = request.getSession(true);
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, sc);

        if (usuario.getRol() == Usuario.Rol.ADMINISTRADOR) {
            return "redirect:/admin/panel";
        } else if (usuario.getRol() == Usuario.Rol.EDITOR) {
            return "redirect:/editor/panel";
        }
        return "redirect:/";
    }
}