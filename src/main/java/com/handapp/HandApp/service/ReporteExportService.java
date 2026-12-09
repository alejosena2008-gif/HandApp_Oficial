package com.handapp.HandApp.service;

import com.handapp.HandApp.dto.ProgresoLeccionDTO;
import com.handapp.HandApp.dto.ReporteUsuarioDTO;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.ClientAnchor;
import org.apache.poi.ss.usermodel.CreationHelper;
import org.apache.poi.ss.usermodel.Drawing;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.util.Units;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.ParagraphAlignment;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTShd;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTTblWidth;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTTcPr;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.STShd;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.STTblWidth;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigInteger;
import java.nio.file.Files;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class ReporteExportService {

    // Paleta oficial de HandApp: Morado (#6366F1 / #4F46E5) y Aguamarina (#2EDDCF / #14B8A6)
    private static final Color COLOR_MORADO_OSCURO = new Color(79, 70, 229);     // #4F46E5
    private static final Color COLOR_MORADO        = new Color(99, 102, 241);    // #6366F1
    private static final Color COLOR_AGUAMARINA    = new Color(46, 221, 207);    // #2EDDCF
    private static final Color COLOR_TEAL_OSCURO   = new Color(13, 148, 136);    // #0D9488
    private static final Color COLOR_FILA_PAR      = new Color(245, 243, 255);   // #F5F3FF (Morado suave)
    private static final Color COLOR_FILA_IMPAR    = new Color(240, 253, 250);   // #F0FDFA (Aguamarina suave)
    private static final Color COLOR_BORDE         = new Color(199, 210, 254);   // #C7D2FE
    private static final Color COLOR_TEXTO         = new Color(15, 23, 42);      // #0F172A

    private byte[] cargarLogoBytes() {
        String[] rutas = {
            "src/main/resources/static/IMG/logo_handapp.png",
            "src/main/resources/static/IMG/manos.png"
        };
        for (String ruta : rutas) {
            try {
                File localFile = new File(ruta);
                if (localFile.exists()) {
                    return Files.readAllBytes(localFile.toPath());
                }
            } catch (Exception ignored) {
            }
        }
        String[] cpRutas = { "static/IMG/logo_handapp.png", "static/IMG/manos.png" };
        for (String cp : cpRutas) {
            try {
                ClassPathResource resource = new ClassPathResource(cp);
                if (resource.exists()) {
                    try (InputStream is = resource.getInputStream()) {
                        return is.readAllBytes();
                    }
                }
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    private String fechaActualFormateada() {
        return LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 1. EXPORTACIÓN A EXCEL (.XLSX) CON LOGO, MORADO Y AGUAMARINA
    // ══════════════════════════════════════════════════════════════════════════
    public byte[] generarExcel(List<ReporteUsuarioDTO> filas) throws IOException {
        XSSFWorkbook workbook = new XSSFWorkbook();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            Sheet sheet = workbook.createSheet("Reporte HandApp LSC");
            sheet.setDisplayGridlines(true);

            XSSFColor xMoradoOscuro = new XSSFColor(new byte[]{(byte) 79, (byte) 70, (byte) 229}, null);
            XSSFColor xMorado       = new XSSFColor(new byte[]{(byte) 99, (byte) 102, (byte) 241}, null);
            XSSFColor xAguamarina   = new XSSFColor(new byte[]{(byte) 46, (byte) 221, (byte) 207}, null);
            XSSFColor xFilaPar      = new XSSFColor(new byte[]{(byte) 245, (byte) 243, (byte) 255}, null);
            XSSFColor xFilaImpar    = new XSSFColor(new byte[]{(byte) 240, (byte) 253, (byte) 250}, null);
            XSSFColor xBorde        = new XSSFColor(new byte[]{(byte) 199, (byte) 210, (byte) 254}, null);
            XSSFColor xTextoOscuro  = new XSSFColor(new byte[]{(byte) 15, (byte) 23, (byte) 42}, null);

            // Estilo Banner Título Morado
            XSSFFont titleFont = workbook.createFont();
            titleFont.setBold(true);
            titleFont.setFontHeightInPoints((short) 16);
            titleFont.setColor(IndexedColors.WHITE.getIndex());
            titleFont.setFontName("Calibri");

            XSSFCellStyle titleStyle = workbook.createCellStyle();
            titleStyle.setFont(titleFont);
            titleStyle.setFillForegroundColor(xMoradoOscuro);
            titleStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            titleStyle.setAlignment(HorizontalAlignment.CENTER);
            titleStyle.setVerticalAlignment(VerticalAlignment.CENTER);

            // Estilo Subtítulo Aguamarina
            XSSFFont subFont = workbook.createFont();
            subFont.setBold(true);
            subFont.setFontHeightInPoints((short) 11);
            subFont.setColor(xTextoOscuro);
            subFont.setFontName("Calibri");

            XSSFCellStyle subStyle = workbook.createCellStyle();
            subStyle.setFont(subFont);
            subStyle.setFillForegroundColor(xAguamarina);
            subStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            subStyle.setAlignment(HorizontalAlignment.CENTER);
            subStyle.setVerticalAlignment(VerticalAlignment.CENTER);

            // Estilo Encabezado de Tabla Morado
            XSSFFont headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setFontHeightInPoints((short) 11);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerFont.setFontName("Calibri");

            XSSFCellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(xMorado);
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(HorizontalAlignment.CENTER);
            headerStyle.setVerticalAlignment(VerticalAlignment.CENTER);
            headerStyle.setBorderBottom(BorderStyle.MEDIUM);
            headerStyle.setBottomBorderColor(xAguamarina);
            headerStyle.setBorderTop(BorderStyle.THIN);
            headerStyle.setBorderLeft(BorderStyle.THIN);
            headerStyle.setBorderRight(BorderStyle.THIN);

            // Estilos Filas de Datos (Cebreado Morado Suave / Aguamarina Suave)
            XSSFFont dataFont = workbook.createFont();
            dataFont.setFontHeightInPoints((short) 10);
            dataFont.setColor(xTextoOscuro);
            dataFont.setFontName("Calibri");

            XSSFCellStyle rowEvenStyle = workbook.createCellStyle();
            rowEvenStyle.setFont(dataFont);
            rowEvenStyle.setFillForegroundColor(xFilaPar);
            rowEvenStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            rowEvenStyle.setVerticalAlignment(VerticalAlignment.CENTER);
            rowEvenStyle.setBorderBottom(BorderStyle.THIN);
            rowEvenStyle.setBorderTop(BorderStyle.THIN);
            rowEvenStyle.setBorderLeft(BorderStyle.THIN);
            rowEvenStyle.setBorderRight(BorderStyle.THIN);
            rowEvenStyle.setBottomBorderColor(xBorde);
            rowEvenStyle.setTopBorderColor(xBorde);
            rowEvenStyle.setLeftBorderColor(xBorde);
            rowEvenStyle.setRightBorderColor(xBorde);

            XSSFCellStyle rowOddStyle = workbook.createCellStyle();
            rowOddStyle.setFont(dataFont);
            rowOddStyle.setFillForegroundColor(xFilaImpar);
            rowOddStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            rowOddStyle.setVerticalAlignment(VerticalAlignment.CENTER);
            rowOddStyle.setBorderBottom(BorderStyle.THIN);
            rowOddStyle.setBorderTop(BorderStyle.THIN);
            rowOddStyle.setBorderLeft(BorderStyle.THIN);
            rowOddStyle.setBorderRight(BorderStyle.THIN);
            rowOddStyle.setBottomBorderColor(xBorde);
            rowOddStyle.setTopBorderColor(xBorde);
            rowOddStyle.setLeftBorderColor(xBorde);
            rowOddStyle.setRightBorderColor(xBorde);

            // Fila 0: Banner Principal Morado (A1:A2 reservado para el Logo oficial HandApp)
            Row row0 = sheet.createRow(0);
            row0.setHeightInPoints(36);
            for (int i = 0; i < 8; i++) {
                Cell c = row0.createCell(i);
                c.setCellStyle(titleStyle);
                if (i == 1) {
                    c.setCellValue("HANDAPP — REPORTE OFICIAL DE USUARIOS, RACHAS Y PROGRESO LSC");
                }
            }
            sheet.addMergedRegion(new CellRangeAddress(0, 0, 1, 7));

            // Fila 1: Cinta Aguamarina con Fecha y Total
            Row row1 = sheet.createRow(1);
            row1.setHeightInPoints(22);
            for (int i = 0; i < 8; i++) {
                Cell c = row1.createCell(i);
                c.setCellStyle(i == 0 ? titleStyle : subStyle);
                if (i == 1) {
                    c.setCellValue("Lengua de Señas Colombiana (LSC) · Generado: " + fechaActualFormateada() + " · Total registros: " + filas.size());
                }
            }
            sheet.addMergedRegion(new CellRangeAddress(0, 1, 0, 0));
            sheet.addMergedRegion(new CellRangeAddress(1, 1, 1, 7));

            // Incrustar Logo oficial horizontal HandApp (manos + HandApp) en la celda A1:A2 sin superposición
            byte[] logoBytes = cargarLogoBytes();
            if (logoBytes != null) {
                int pictureIdx = workbook.addPicture(logoBytes, Workbook.PICTURE_TYPE_PNG);
                CreationHelper helper = workbook.getCreationHelper();
                Drawing<?> drawing = sheet.createDrawingPatriarch();
                ClientAnchor anchor = helper.createClientAnchor();
                anchor.setAnchorType(ClientAnchor.AnchorType.MOVE_AND_RESIZE);
                anchor.setCol1(0);
                anchor.setRow1(0);
                anchor.setCol2(1);
                anchor.setRow2(2);
                anchor.setDx1(Units.toEMU(6));
                anchor.setDy1(Units.toEMU(6));
                drawing.createPicture(anchor, pictureIdx);
            }

            // Fila 3: Encabezados de Tabla
            String[] columnas = {"Nombre Completo", "Correo Electrónico", "Rol en HandApp", "Racha Actual (Máx)", "XP Total", "Lecciones Completadas", "Promedio (pts)", "Detalle de Progreso LSC"};
            Row filaEncabezado = sheet.createRow(3);
            filaEncabezado.setHeightInPoints(26);
            for (int i = 0; i < columnas.length; i++) {
                Cell celda = filaEncabezado.createCell(i);
                celda.setCellValue(columnas[i]);
                celda.setCellStyle(headerStyle);
            }

            // Filas de Datos
            int numeroFila = 4;
            int idx = 0;
            for (ReporteUsuarioDTO fila : filas) {
                Row filaExcel = sheet.createRow(numeroFila++);
                filaExcel.setHeightInPoints(21);
                XSSFCellStyle st = (idx++ % 2 == 0) ? rowEvenStyle : rowOddStyle;

                Cell c0 = filaExcel.createCell(0); c0.setCellValue(fila.getNombre()); c0.setCellStyle(st);
                Cell c1 = filaExcel.createCell(1); c1.setCellValue(fila.getCorreo()); c1.setCellStyle(st);
                Cell c2 = filaExcel.createCell(2); c2.setCellValue(fila.getRol() != null ? fila.getRol().name() : ""); c2.setCellStyle(st);
                Cell c3 = filaExcel.createCell(3); c3.setCellValue(fila.getRachaActual() + " días (Máx: " + fila.getRachaMaxima() + ")"); c3.setCellStyle(st);
                Cell c4 = filaExcel.createCell(4); c4.setCellValue(fila.getXpTotal() + " XP"); c4.setCellStyle(st);
                Cell c5 = filaExcel.createCell(5); c5.setCellValue(fila.getLeccionesCompletadas()); c5.setCellStyle(st);
                Cell c6 = filaExcel.createCell(6); c6.setCellValue(fila.getPromedioPuntaje() != null ? Math.round(fila.getPromedioPuntaje() * 10.0) / 10.0 : 0); c6.setCellStyle(st);

                StringBuilder detalle = new StringBuilder();
                if (fila.getProgresos() != null && !fila.getProgresos().isEmpty()) {
                    for (ProgresoLeccionDTO p : fila.getProgresos()) {
                        detalle.append(p.getTituloLeccion())
                               .append(": ")
                               .append(p.isCompletado() ? (p.getPuntaje() + " pts") : "En curso")
                               .append(" | ");
                    }
                } else {
                    detalle.append("Sin actividad registrada");
                }
                Cell c7 = filaExcel.createCell(7); c7.setCellValue(detalle.toString()); c7.setCellStyle(st);
            }

            int[] widths = {26, 32, 16, 20, 14, 20, 16, 48};
            for (int i = 0; i < widths.length; i++) {
                sheet.setColumnWidth(i, widths[i] * 256);
            }

            workbook.write(out);
            return out.toByteArray();
        } finally {
            workbook.close();
            out.close();
        }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 2. EXPORTACIÓN A WORD (.DOCX) CON LOGO, MORADO Y AGUAMARINA
    // ══════════════════════════════════════════════════════════════════════════
    private void aplicarColorCeldaWord(XWPFTableCell cell, String hexColor) {
        CTTcPr tcPr = cell.getCTTc().isSetTcPr() ? cell.getCTTc().getTcPr() : cell.getCTTc().addNewTcPr();
        CTShd shd = tcPr.isSetShd() ? tcPr.getShd() : tcPr.addNewShd();
        shd.setVal(STShd.CLEAR);
        shd.setColor("auto");
        shd.setFill(hexColor);
    }

    public byte[] generarWord(List<ReporteUsuarioDTO> filas) throws IOException {
        XWPFDocument documento = new XWPFDocument();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            // Logo oficial HandApp (manos + HandApp) centrado arriba
            byte[] logoBytes = cargarLogoBytes();
            if (logoBytes != null) {
                try {
                    XWPFParagraph pLogo = documento.createParagraph();
                    pLogo.setAlignment(ParagraphAlignment.CENTER);
                    XWPFRun rLogo = pLogo.createRun();
                    rLogo.addPicture(new ByteArrayInputStream(logoBytes), XWPFDocument.PICTURE_TYPE_PNG, "logo_handapp.png", Units.toEMU(165), Units.toEMU(46));
                } catch (Exception ignored) {
                }
            }

            // Título Morado HandApp
            XWPFParagraph titulo = documento.createParagraph();
            titulo.setAlignment(ParagraphAlignment.CENTER);
            XWPFRun runTitulo = titulo.createRun();
            runTitulo.setText("HANDAPP — REPORTE DE USUARIOS Y PROGRESO LSC");
            runTitulo.setBold(true);
            runTitulo.setFontSize(16);
            runTitulo.setColor("4F46E5");
            runTitulo.setFontFamily("Calibri");

            // Subtítulo Aguamarina/Teal
            XWPFParagraph sub = documento.createParagraph();
            sub.setAlignment(ParagraphAlignment.CENTER);
            XWPFRun runSub = sub.createRun();
            runSub.setText("Plataforma de Aprendizaje de Lengua de Señas Colombiana · Fecha: " + fechaActualFormateada() + " · Registros: " + filas.size());
            runSub.setBold(true);
            runSub.setFontSize(10);
            runSub.setColor("0D9488");
            runSub.setFontFamily("Calibri");

            documento.createParagraph();

            int columnas = 7;
            XWPFTable tabla = documento.createTable(1, columnas);
            CTTblWidth tblWidth = tabla.getCTTbl().getTblPr().addNewTblW();
            tblWidth.setType(STTblWidth.DXA);
            tblWidth.setW(BigInteger.valueOf(9600));

            XWPFTableRow filaEncabezado = tabla.getRow(0);
            String[] encabezados = {"Nombre Completo", "Correo Electrónico", "Rol", "Racha (Máx)", "XP", "Completadas", "Promedio"};
            for (int i = 0; i < columnas; i++) {
                XWPFTableCell celda = filaEncabezado.getCell(i);
                aplicarColorCeldaWord(celda, "6366F1"); // Morado HandApp
                XWPFParagraph p = celda.getParagraphs().get(0);
                p.setAlignment(ParagraphAlignment.CENTER);
                XWPFRun r = p.createRun();
                r.setText(encabezados[i]);
                r.setBold(true);
                r.setColor("FFFFFF");
                r.setFontSize(9);
                r.setFontFamily("Calibri");
            }

            int idx = 0;
            for (ReporteUsuarioDTO fila : filas) {
                XWPFTableRow filaTabla = tabla.createRow();
                String bgHex = (idx++ % 2 == 0) ? "F5F3FF" : "F0FDFA"; // Morado claro / Aguamarina claro
                String[] valores = {
                        fila.getNombre(),
                        fila.getCorreo(),
                        fila.getRol() != null ? fila.getRol().name() : "",
                        fila.getRachaActual() + "d (Máx " + fila.getRachaMaxima() + ")",
                        fila.getXpTotal() + " XP",
                        String.valueOf(fila.getLeccionesCompletadas()),
                        fila.getPromedioPuntaje() != null ? String.format("%.1f pts", fila.getPromedioPuntaje()) : "—"
                };
                for (int c = 0; c < columnas; c++) {
                    XWPFTableCell celda = filaTabla.getCell(c);
                    aplicarColorCeldaWord(celda, bgHex);
                    XWPFParagraph p = celda.getParagraphs().get(0);
                    p.setAlignment(c >= 2 ? ParagraphAlignment.CENTER : ParagraphAlignment.LEFT);
                    XWPFRun r = p.createRun();
                    r.setText(valores[c]);
                    r.setFontSize(9);
                    r.setColor((c == 3 || c == 6) ? "0D9488" : "1E293B");
                    if (c == 0 || c == 3 || c == 6) r.setBold(true);
                    r.setFontFamily("Calibri");
                }
            }

            documento.write(out);
            return out.toByteArray();
        } finally {
            documento.close();
            out.close();
        }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 3. EXPORTACIÓN A PDF CON LOGO, MORADO (#6366F1) Y AGUAMARINA (#2EDDCF)
    // ══════════════════════════════════════════════════════════════════════════
    public byte[] generarPdf(List<ReporteUsuarioDTO> filas) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            Document documento = new Document(PageSize.A4.rotate(), 32, 32, 32, 32);
            PdfWriter.getInstance(documento, out);
            documento.open();

            // Cabecera Institucional con Logo Oficial HandApp + Banner Morado y Borde Aguamarina
            PdfPTable banner = new PdfPTable(new float[]{2.7f, 7.3f});
            banner.setWidthPercentage(100);

            PdfPCell logoCell = new PdfPCell();
            logoCell.setBackgroundColor(COLOR_MORADO_OSCURO);
            logoCell.setBorderColor(COLOR_AGUAMARINA);
            logoCell.setBorderWidthBottom(3f);
            logoCell.setPadding(10f);
            logoCell.setHorizontalAlignment(Element.ALIGN_CENTER);
            logoCell.setVerticalAlignment(Element.ALIGN_MIDDLE);

            byte[] logoBytes = cargarLogoBytes();
            if (logoBytes != null) {
                try {
                    Image img = Image.getInstance(logoBytes);
                    img.scaleToFit(148, 42);
                    img.setAlignment(Element.ALIGN_CENTER);
                    logoCell.addElement(img);
                } catch (Exception ignored) {
                }
            }
            banner.addCell(logoCell);

            Font fBrand = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17, Color.WHITE);
            Font fAqua  = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, COLOR_AGUAMARINA);
            Font fMeta  = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(224, 231, 255));

            PdfPCell titleCell = new PdfPCell();
            titleCell.setBackgroundColor(COLOR_MORADO_OSCURO);
            titleCell.setBorderColor(COLOR_AGUAMARINA);
            titleCell.setBorderWidthBottom(3f);
            titleCell.setPadding(12f);
            titleCell.setVerticalAlignment(Element.ALIGN_MIDDLE);

            Paragraph p1 = new Paragraph("HANDAPP — REPORTE ESTADÍSTICO DE USUARIOS Y PROGRESO LSC", fBrand);
            Paragraph p2 = new Paragraph("Lengua de Señas Colombiana · Rompiendo barreras de comunicación", fAqua);
            Paragraph p3 = new Paragraph("Fecha de generación: " + fechaActualFormateada() + "   |   Total de usuarios en el reporte: " + filas.size(), fMeta);
            p2.setSpacingBefore(3f);
            p3.setSpacingBefore(4f);

            titleCell.addElement(p1);
            titleCell.addElement(p2);
            titleCell.addElement(p3);
            banner.addCell(titleCell);

            documento.add(banner);
            documento.add(new Paragraph(" "));

            // Tabla Principal de Datos
            PdfPTable tabla = new PdfPTable(new float[]{2.1f, 2.5f, 1.25f, 1.4f, 0.95f, 1.0f, 1.05f, 3.0f});
            tabla.setWidthPercentage(100);
            tabla.setHeaderRows(1);

            Font fuenteEncabezado = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            String[] encabezados = {"Nombre Completo", "Correo Electrónico", "Rol", "Racha (Máx)", "XP", "Comp.", "Promedio", "Detalle de Progreso LSC"};
            for (String encabezado : encabezados) {
                PdfPCell hc = new PdfPCell(new Phrase(encabezado, fuenteEncabezado));
                hc.setBackgroundColor(COLOR_MORADO);
                hc.setBorderColor(COLOR_AGUAMARINA);
                hc.setBorderWidthBottom(2f);
                hc.setPadding(8f);
                hc.setHorizontalAlignment(Element.ALIGN_CENTER);
                hc.setVerticalAlignment(Element.ALIGN_MIDDLE);
                tabla.addCell(hc);
            }

            Font fuenteNombre = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, COLOR_TEXTO);
            Font fuenteCelda  = FontFactory.getFont(FontFactory.HELVETICA, 8.5f, COLOR_TEXTO);
            Font fuenteRol    = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 7.8f, COLOR_MORADO_OSCURO);
            Font fuenteNota   = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, COLOR_TEAL_OSCURO);

            int idx = 0;
            for (ReporteUsuarioDTO fila : filas) {
                Color rowBg = (idx++ % 2 == 0) ? COLOR_FILA_PAR : COLOR_FILA_IMPAR;

                PdfPCell cNombre = new PdfPCell(new Phrase(fila.getNombre(), fuenteNombre));
                PdfPCell cCorreo = new PdfPCell(new Phrase(fila.getCorreo(), fuenteCelda));
                PdfPCell cRol    = new PdfPCell(new Phrase(fila.getRol() != null ? fila.getRol().name() : "", fuenteRol));
                PdfPCell cRacha  = new PdfPCell(new Phrase(fila.getRachaActual() + "d (Máx " + fila.getRachaMaxima() + ")", fuenteNota));
                PdfPCell cXp     = new PdfPCell(new Phrase(fila.getXpTotal() + " XP", fuenteRol));
                PdfPCell cComp   = new PdfPCell(new Phrase(String.valueOf(fila.getLeccionesCompletadas()), fuenteCelda));
                PdfPCell cProm   = new PdfPCell(new Phrase(fila.getPromedioPuntaje() != null
                        ? String.format("%.1f pts", fila.getPromedioPuntaje()) : "—", fuenteNota));

                StringBuilder det = new StringBuilder();
                if (fila.getProgresos() != null && !fila.getProgresos().isEmpty()) {
                    for (ProgresoLeccionDTO p : fila.getProgresos()) {
                        det.append("• ").append(p.getTituloLeccion()).append(": ")
                           .append(p.isCompletado() ? (p.getPuntaje() + " pts") : "En curso").append("  ");
                    }
                } else {
                    det.append("Sin lecciones registradas");
                }
                PdfPCell cDet = new PdfPCell(new Phrase(det.toString(), fuenteCelda));

                cRol.setHorizontalAlignment(Element.ALIGN_CENTER);
                cRacha.setHorizontalAlignment(Element.ALIGN_CENTER);
                cXp.setHorizontalAlignment(Element.ALIGN_CENTER);
                cComp.setHorizontalAlignment(Element.ALIGN_CENTER);
                cProm.setHorizontalAlignment(Element.ALIGN_CENTER);

                for (PdfPCell c : new PdfPCell[]{cNombre, cCorreo, cRol, cRacha, cXp, cComp, cProm, cDet}) {
                    c.setBackgroundColor(rowBg);
                    c.setBorderColor(COLOR_BORDE);
                    c.setPadding(7f);
                    c.setVerticalAlignment(Element.ALIGN_MIDDLE);
                    tabla.addCell(c);
                }
            }

            documento.add(tabla);
            documento.close();

            return out.toByteArray();
        } finally {
            out.close();
        }
    }
}
