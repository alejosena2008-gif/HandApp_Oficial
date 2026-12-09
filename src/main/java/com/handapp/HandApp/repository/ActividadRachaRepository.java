package com.handapp.HandApp.repository;

import com.handapp.HandApp.model.ActividadRacha;
import com.handapp.HandApp.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ActividadRachaRepository extends JpaRepository<ActividadRacha, Long> {
    Optional<ActividadRacha> findByUsuarioAndFecha(Usuario usuario, LocalDate fecha);
    List<ActividadRacha> findByUsuarioAndFechaBetweenOrderByFechaAsc(Usuario usuario, LocalDate inicio, LocalDate fin);
    List<ActividadRacha> findByUsuarioOrderByFechaDesc(Usuario usuario);
}
