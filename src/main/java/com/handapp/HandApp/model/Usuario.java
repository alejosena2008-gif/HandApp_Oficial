package com.handapp.HandApp.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String correo;

    @Column(nullable = false)
    private String contrasena;

    @Column(nullable = false)
    private String nombre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Rol rol;

    @Column(name = "foto_url")
    private String fotoUrl;

    @Column(name = "racha_actual", nullable = false)
    private Integer rachaActual = 0;

    @Column(name = "racha_maxima", nullable = false)
    private Integer rachaMaxima = 0;

    @Column(name = "ultima_fecha_racha")
    private LocalDate ultimaFechaRacha;

    @Column(name = "xp_total", nullable = false)
    private Integer xpTotal = 0;

    public enum Rol {
        ESTUDIANTE, EDITOR, ADMINISTRADOR
    }

    // Getters y setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }

    public String getContrasena() { return contrasena; }
    public void setContrasena(String contrasena) { this.contrasena = contrasena; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public Rol getRol() { return rol; }
    public void setRol(Rol rol) { this.rol = rol; }

    public String getFotoUrl() { return fotoUrl; }
    public void setFotoUrl(String fotoUrl) { this.fotoUrl = fotoUrl; }

    public Integer getRachaActual() { return rachaActual != null ? rachaActual : 0; }
    public void setRachaActual(Integer rachaActual) { this.rachaActual = rachaActual != null ? rachaActual : 0; }

    public Integer getRachaMaxima() { return rachaMaxima != null ? rachaMaxima : 0; }
    public void setRachaMaxima(Integer rachaMaxima) { this.rachaMaxima = rachaMaxima != null ? rachaMaxima : 0; }

    public LocalDate getUltimaFechaRacha() { return ultimaFechaRacha; }
    public void setUltimaFechaRacha(LocalDate ultimaFechaRacha) { this.ultimaFechaRacha = ultimaFechaRacha; }

    public Integer getXpTotal() { return xpTotal != null ? xpTotal : 0; }
    public void setXpTotal(Integer xpTotal) { this.xpTotal = xpTotal != null ? xpTotal : 0; }
}