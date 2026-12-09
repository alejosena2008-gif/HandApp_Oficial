package com.handapp.HandApp.service;

import com.handapp.HandApp.dto.LeccionFormDTO;
import com.handapp.HandApp.model.Leccion;
import com.handapp.HandApp.model.Usuario;
import com.handapp.HandApp.repository.LeccionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class LeccionService {

    @Autowired
    private LeccionRepository leccionRepository;

    public void crear(LeccionFormDTO dto, Usuario autor) {
        Leccion leccion = new Leccion();
        leccion.setTitulo(dto.getTitulo());
        leccion.setDescripcion(dto.getDescripcion());
        leccion.setContenidoUrl(dto.getContenidoUrl());
        leccion.setOrden(dto.getOrden());
        leccion.setPublicada(dto.isPublicada());
        String vista = dto.getVista();
        if ((vista == null || vista.isBlank()) && dto.getConfigJson() != null && !dto.getConfigJson().isBlank()) {
            vista = "leccion-dinamica";
        }
        leccion.setVista(vista);
        leccion.setConfigJson(dto.getConfigJson());
        leccion.setCreadoPor(autor);
        leccionRepository.save(leccion);
    }

    public void actualizar(Long id, LeccionFormDTO dto) {
        Leccion leccion = leccionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Lección no encontrada"));

        leccion.setTitulo(dto.getTitulo());
        leccion.setDescripcion(dto.getDescripcion());
        leccion.setContenidoUrl(dto.getContenidoUrl());
        leccion.setOrden(dto.getOrden());
        leccion.setPublicada(dto.isPublicada());
        String vista = dto.getVista();
        if ((vista == null || vista.isBlank()) && dto.getConfigJson() != null && !dto.getConfigJson().isBlank()) {
            vista = "leccion-dinamica";
        }
        leccion.setVista(vista);
        leccion.setConfigJson(dto.getConfigJson());

        leccionRepository.save(leccion);
    }

    public void eliminar(Long id) {
        leccionRepository.deleteById(id);
    }

    public String cargaMasivaLecciones(org.springframework.web.multipart.MultipartFile archivo, Usuario autor) throws Exception {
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
                    String c4 = fmt.formatCellValue(row.getCell(4)).trim();
                    if (!c0.isEmpty() || !c1.isEmpty()) {
                        filas.add(new String[]{c0, c1, c2, c3, c4});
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

        int guardadas = 0;
        for (int i = 0; i < filas.size(); i++) {
            String[] cols = filas.get(i);
            if (cols.length < 2) continue;
            String ordenStr = cols[0].replace("\"", "").trim();
            String titulo = cols[1].replace("\"", "").trim();

            if (i == 0 && (ordenStr.equalsIgnoreCase("orden") || titulo.equalsIgnoreCase("titulo"))) {
                continue;
            }
            int orden;
            try {
                orden = Integer.parseInt(ordenStr);
            } catch (NumberFormatException e) {
                orden = (int) leccionRepository.count() + 1;
            }
            if (titulo.isEmpty()) continue;

            String desc = cols.length >= 3 && !cols[2].replace("\"", "").trim().isEmpty()
                    ? cols[2].replace("\"", "").trim()
                    : "Lección interactiva multi-formato de LSC: " + titulo;
            String vista = cols.length >= 4 && !cols[3].replace("\"", "").trim().isEmpty()
                    ? cols[3].replace("\"", "").trim()
                    : "leccion-saludos";
            boolean publicada = cols.length < 5 || !cols[4].replace("\"", "").trim().equalsIgnoreCase("false");

            Leccion leccion = new Leccion();
            leccion.setOrden(orden);
            leccion.setTitulo(titulo);
            leccion.setDescripcion(desc);
            leccion.setContenidoUrl("");
            leccion.setVista(vista);
            leccion.setPublicada(publicada);
            leccion.setCreadoPor(autor);
            leccionRepository.save(leccion);
            guardadas++;
        }

        return "Carga masiva guardada en MySQL: " + guardadas + " lecciones registradas correctamente.";
    }
}