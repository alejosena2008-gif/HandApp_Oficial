package com.handapp.HandApp.dto;

import com.handapp.HandApp.model.Usuario;
import java.time.LocalDate;
import java.util.List;

public class ReporteUsuarioDTO {
    private Long id;
    private String nombre;
    private String correo;
    private Usuario.Rol rol;
    private String fotoUrl;
    private int rachaActual;
    private int rachaMaxima;
    private int xpTotal;
    private LocalDate ultimaFechaRacha;
    private int leccionesCompletadas;
    private Double promedioPuntaje;
    private List<ProgresoLeccionDTO> progresos;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getCorreo() { return correo; }
    public void setCorreo(String correo) { this.correo = correo; }

    public Usuario.Rol getRol() { return rol; }
    public void setRol(Usuario.Rol rol) { this.rol = rol; }

    public String getFotoUrl() { return fotoUrl; }
    public void setFotoUrl(String fotoUrl) { this.fotoUrl = fotoUrl; }

    public int getRachaActual() { return rachaActual; }
    public void setRachaActual(int rachaActual) { this.rachaActual = rachaActual; }

    public int getRachaMaxima() { return rachaMaxima; }
    public void setRachaMaxima(int rachaMaxima) { this.rachaMaxima = rachaMaxima; }

    public int getXpTotal() { return xpTotal; }
    public void setXpTotal(int xpTotal) { this.xpTotal = xpTotal; }

    public LocalDate getUltimaFechaRacha() { return ultimaFechaRacha; }
    public void setUltimaFechaRacha(LocalDate ultimaFechaRacha) { this.ultimaFechaRacha = ultimaFechaRacha; }

    public int getLeccionesCompletadas() { return leccionesCompletadas; }
    public void setLeccionesCompletadas(int leccionesCompletadas) { this.leccionesCompletadas = leccionesCompletadas; }

    public Double getPromedioPuntaje() { return promedioPuntaje; }
    public void setPromedioPuntaje(Double promedioPuntaje) { this.promedioPuntaje = promedioPuntaje; }

    public List<ProgresoLeccionDTO> getProgresos() { return progresos; }
    public void setProgresos(List<ProgresoLeccionDTO> progresos) { this.progresos = progresos; }
}