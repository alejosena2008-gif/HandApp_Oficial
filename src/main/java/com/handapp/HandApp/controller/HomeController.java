package com.handapp.HandApp.controller;

import com.handapp.HandApp.model.Leccion;
import com.handapp.HandApp.repository.LeccionRepository;
import com.handapp.HandApp.repository.UsuarioRepository;
import com.handapp.HandApp.service.ProgresoEstudianteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.List;

@Controller
public class HomeController {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private LeccionRepository leccionRepository;

    @Autowired
    private ProgresoEstudianteService progresoEstudianteService;

    @GetMapping("/")
    public String inicio(Model model) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean logueado = auth != null && auth.isAuthenticated()
                && !"anonymousUser".equals(auth.getPrincipal());

        model.addAttribute("logueado", logueado);

        if (logueado) {
            String correo = auth.getName();
            usuarioRepository.findByCorreo(correo).ifPresent(usuario -> {
                model.addAttribute("nombreUsuario", usuario.getNombre());
                model.addAttribute("inicial", usuario.getNombre().substring(0, 1).toUpperCase());
                model.addAttribute("fotoUsuario", usuario.getFotoUrl());
                model.addAttribute("rachaUsuario", progresoEstudianteService.obtenerRachaVigente(usuario));
                model.addAttribute("rachaMaximaUsuario", usuario.getRachaMaxima());
                model.addAttribute("xpUsuario", usuario.getXpTotal());
                model.addAttribute("esAdmin", usuario.getRol() == com.handapp.HandApp.model.Usuario.Rol.ADMINISTRADOR);
                model.addAttribute("esEditor", usuario.getRol() == com.handapp.HandApp.model.Usuario.Rol.EDITOR);
                model.addAttribute("esEstudiante", usuario.getRol() == com.handapp.HandApp.model.Usuario.Rol.ESTUDIANTE);
            });
        }

        List<Leccion> lecciones = leccionRepository.findAllByPublicadaTrueOrderByOrdenAsc();
        model.addAttribute("lecciones", lecciones);

        return "index";
    }

    @GetMapping("/abecedario")
    public String abecedario() {
        return "abecedario";
    }

    @GetMapping("/biblioteca")
    public String biblioteca(Model model) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean logueado = auth != null && auth.isAuthenticated()
                && !"anonymousUser".equals(auth.getPrincipal());
        model.addAttribute("logueado", logueado);
        return "biblioteca_de_señas";
    }

    @GetMapping("/juegos")
    public String juegos(Model model) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean logueado = auth != null && auth.isAuthenticated()
                && !"anonymousUser".equals(auth.getPrincipal());
        model.addAttribute("logueado", logueado);
        if (logueado) {
            usuarioRepository.findByCorreo(auth.getName()).ifPresent(usuario -> {
                model.addAttribute("nombreUsuario", usuario.getNombre());
                model.addAttribute("inicial", usuario.getNombre().substring(0, 1).toUpperCase());
            });
        }
        return "juegos";
    }

    @GetMapping("/video")
    public String video() {
        return "Video_introductorio";
    }

    @GetMapping("/09")
    public String secreto09() {
        return "secreto09";
    }
}