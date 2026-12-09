package com.handapp.HandApp.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "actividad_racha",
       uniqueConstraints = @UniqueConstraint(columnNames = {"usuario_id", "fecha"}))
public class ActividadRacha {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "lecciones_dia", nullable = false)
    private Integer leccionesDia = 1;

    @Column(name = "xp_dia", nullable = false)
    private Integer xpDia = 0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public LocalDate getFecha() { return fecha; }
    public void setFecha(LocalDate fecha) { this.fecha = fecha; }

    public Integer getLeccionesDia() { return leccionesDia; }
    public void setLeccionesDia(Integer leccionesDia) { this.leccionesDia = leccionesDia; }

    public Integer getXpDia() { return xpDia; }
    public void setXpDia(Integer xpDia) { this.xpDia = xpDia; }
}
