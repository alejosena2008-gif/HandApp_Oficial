package com.handapp.HandApp.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/chatbot")
public class ChatbotController {

    @Value("${gemini.api.key:}")
    private String configuredApiKey;

    private static final String SYSTEM_INSTRUCTION =
            "Eres el Asistente Oficial de Inteligencia Artificial de HandApp, experto en Lengua de Señas Colombiana (LSC), " +
            "inclusión social, cultura sorda en Colombia (INSOR, FENASCOL) y guía de la plataforma HandApp junto a las mascotas Mili y Lulú. " +
            "Responde siempre en español de forma clara, amable, pedagógica y estructurada, explicando paso a paso cómo colocar las manos, " +
            "los dedos, el movimiento y la expresión facial cuando te pregunten por una seña en LSC.";

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        String envKey = System.getenv("GEMINI_API_KEY");
        boolean hasServerKey = (configuredApiKey != null && !configuredApiKey.isBlank())
                || (envKey != null && !envKey.isBlank());
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        res.put("engine", hasServerKey ? "Google Gemini API + LSC Expert" : "Gemini Hybrid LSC Expert Ready");
        res.put("hasServerKey", hasServerKey);
        return ResponseEntity.ok(res);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> payload) {
        String message = String.valueOf(payload.getOrDefault("message", "")).trim();
        String clientKey = String.valueOf(payload.getOrDefault("apiKey", "")).trim();

        if (message.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "reply", "Por favor escribe una pregunta sobre LSC."));
        }

        String activeKey = !clientKey.isEmpty() ? clientKey
                : (configuredApiKey != null && !configuredApiKey.isBlank() ? configuredApiKey
                : Optional.ofNullable(System.getenv("GEMINI_API_KEY")).orElse(""));

        String reply = null;
        String source = "gemini-hybrid-lsc";

        if (!activeKey.isBlank()) {
            reply = callGeminiApi(activeKey, message);
            if (reply != null && !reply.isBlank()) {
                source = "google-gemini-api";
            }
        }

        if (reply == null || reply.isBlank()) {
            reply = buildExpertLscResponse(message);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("ok", true);
        response.put("source", source);
        response.put("reply", reply);
        response.put("spellWord", extractSpellWord(message));
        return ResponseEntity.ok(response);
    }

    private String callGeminiApi(String apiKey, String userMessage) {
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + apiKey;
            String escapedPrompt = escapeJson(SYSTEM_INSTRUCTION + "\n\nPregunta del usuario: " + userMessage);
            String jsonBody = "{\"contents\":[{\"parts\":[{\"text\":\"" + escapedPrompt + "\"}]}]}";

            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(8))
                    .build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(12))
                    .header("Content-Type", "application/json; charset=UTF-8")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() == 200 && response.body() != null) {
                String body = response.body();
                int idx = body.indexOf("\"text\":");
                if (idx != -1) {
                    int startQuote = body.indexOf('"', idx + 7);
                    if (startQuote != -1) {
                        StringBuilder sb = new StringBuilder();
                        boolean escaped = false;
                        for (int i = startQuote + 1; i < body.length(); i++) {
                            char c = body.charAt(i);
                            if (escaped) {
                                if (c == 'n') sb.append('\n');
                                else if (c == 'r') continue;
                                else if (c == 't') sb.append('\t');
                                else sb.append(c);
                                escaped = false;
                            } else if (c == '\\') {
                                escaped = true;
                            } else if (c == '"') {
                                break;
                            } else {
                                sb.append(c);
                            }
                        }
                        return sb.toString().trim();
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String escapeJson(String s) {
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "");
    }

    private String normalize(String text) {
        String n = Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
        return n.replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
    }

    private String extractSpellWord(String message) {
        String norm = normalize(message);
        if (norm.contains("deletrea") || norm.contains("deletrear") || norm.contains("como se escribe")) {
            String[] tokens = message.replaceAll("[^a-zA-ZñÑáéíóúÁÉÍÓÚ ]", " ").trim().split("\\s+");
            if (tokens.length > 0) {
                String candidate = tokens[tokens.length - 1].toUpperCase(Locale.ROOT);
                candidate = Normalizer.normalize(candidate, Normalizer.Form.NFD)
                        .replaceAll("[\\p{InCombiningDiacriticalMarks}&&[^\\u0303]]", "");
                if (candidate.length() >= 2 && candidate.length() <= 12) {
                    return candidate;
                }
            }
        }
        return "";
    }

    public static String buildExpertLscResponse(String rawMessage) {
        String norm = Normalizer.normalize(rawMessage.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");

        if (norm.contains("deletrea") || norm.contains("deletrear") || norm.contains("como se escribe")) {
            String[] parts = rawMessage.replaceAll("[^a-zA-ZñÑ ]", " ").trim().split("\\s+");
            String word = parts.length > 0 ? parts[parts.length - 1].toUpperCase(Locale.ROOT) : "HOLA";
            return "🤟 **Deletreo Dactilológico en LSC para «" + word + "»:**\n\n" +
                   "En la Lengua de Señas Colombiana usamos el abecedario dactilológico para deletrear nombres propios o palabras específicas. " +
                   "Aquí abajo te muestro la secuencia exacta de señas letra por letra para **" + word + "**. " +
                   "Mantén tu mano dominante a la altura del hombro/pecho sin tapar tu rostro.";
        }

        if (norm.contains("hola") || norm.contains("saludo") || norm.contains("buenos dias") || norm.contains("buenas tardes") || norm.contains("buenas noches")) {
            return "👋 **Saludos en Lengua de Señas Colombiana (LSC):**\n\n" +
                   "• **Hola:** Coloca tu mano abierta cerca de la sien/frente y muévela hacia afuera con una sonrisa.\n" +
                   "• **Buenos días:** Toca tu barbilla con la punta de los dedos (*Bueno*) y luego abre los brazos hacia arriba como el sol que amanece (*Día*).\n" +
                   "• **Buenas tardes:** Haz la seña de *Bueno* y desliza tu mano abierta en arco desde la frente hacia el pecho.\n" +
                   "• **Buenas noches:** Haz la seña de *Bueno* y baja tu mano en arco frente al rostro simbolizando que cae la noche.\n" +
                   "• **¿Cómo estás?:** Señala a la persona y gira tus manos frente al pecho con expresión interrogativa.";
        }

        if (norm.contains("gracias") || norm.contains("por favor") || norm.contains("permiso") || norm.contains("cortesia")) {
            return "🙏 **Expresiones de Cortesía en LSC:**\n\n" +
                   "• **Gracias:** Lleva las yemas de los dedos de tu mano dominante a la barbilla y extiende la mano hacia adelante en dirección a la otra persona.\n" +
                   "• **Con mucho gusto:** Coloca la palma abierta sobre tu pecho y realiza un movimiento circular suave.\n" +
                   "• **Por favor:** Junta las palmas frente al pecho o haz un giro suave con la palma en el pecho acompañado de una expresión amable.";
        }

        if (norm.contains("numero") || norm.contains("contar") || norm.matches(".*\\b(uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\\b.*")) {
            return "🔢 **Los Números en LSC (1 al 10):**\n\n" +
                   "• **1 al 5:** Se realizan con una sola mano extendiendo los dedos progresivamente: **1** (índice), **2** (índice y medio), **3** (tres dedos), **4** (cuatro dedos sin pulgar) y **5** (mano abierta).\n" +
                   "• **6 al 9:** En LSC se siguen haciendo con **una sola mano** mediante configuraciones propias (por ejemplo, combinando pulgar y meñique).\n" +
                   "• **10:** Se configura el puño con el pulgar hacia arriba (o configuración de 10) realizando un breve giro de muñeca.\n\n" +
                   "💡 *Puedes practicarlos de forma interactiva en la **Lección 2: Números del 1 al 10**.*";
        }

        if (norm.contains("color") || norm.contains("rojo") || norm.contains("azul") || norm.contains("amarillo") || norm.contains("verde") || norm.contains("negro")) {
            return "🎨 **Los Colores en LSC:**\n\n" +
                   "• **Rojo:** El dedo índice toca el centro del labio inferior y desliza suavemente hacia abajo.\n" +
                   "• **Azul:** Mano configurada con la letra **A** realizando un giro corto al lado del pecho.\n" +
                   "• **Verde:** Mano configurada con la letra **V** deslizándose ligeramente hacia adelante.\n" +
                   "• **Negro:** El dedo índice recorre horizontalmente la ceja.\n" +
                   "• **Gramática LSC:** Recuerda que primero se hace la seña del objeto (ej. *CAMISA*) y después su color (*AZUL*).";
        }

        if (norm.contains("familia") || norm.contains("mama") || norm.contains("papa") || norm.contains("hermano") || norm.contains("hijo")) {
            return "👨‍👩‍👧‍👦 **La Familia en LSC:**\n\n" +
                   "• **Familia:** Ambas manos frente al pecho trazan un círculo hacia afuera hasta unirse al frente, simbolizando el núcleo familiar.\n" +
                   "• **Mamá y Papá:** Se realizan con contacto suave cerca del rostro/mentón (Mamá) o parte superior/bigote (Papá).\n" +
                   "• **Hermano / Hermana:** Ambos dedos índices extendidos se colocan paralelos y se mueven juntos hacia adelante.\n" +
                   "• **Hijo / Hija:** La seña nace desde el pecho/brazos hacia adelante simbolizando descendencia.";
        }

        if (norm.contains("emocion") || norm.contains("feliz") || norm.contains("triste") || norm.contains("amor") || norm.contains("enojado")) {
            return "😄 **Emociones y Expresión Facial en LSC:**\n\n" +
                   "En LSC la expresión facial (*componente no manual*) representa más del 50% del significado emocional:\n" +
                   "• **Feliz / Alegre:** Las manos suben desde el pecho con energía mientras sonríes.\n" +
                   "• **Triste:** La mano desciende frente al rostro/pecho acompañada de mirada baja y hombros relajados.\n" +
                   "• **Amor / Querer:** Cruza ambas manos abrazando tu pecho sobre el corazón.\n" +
                   "• **Te amo (ILY):** Extiende simultáneamente el pulgar, el índice y el meñique.";
        }

        if (norm.contains("gramatica") || norm.contains("estructura") || norm.contains("cultura") || norm.contains("sordo") || norm.contains("insor") || norm.contains("lsc")) {
            return "🇨🇴 **Sobre la Lengua de Señas Colombiana (LSC):**\n\n" +
                   "1. **Reconocimiento legal:** La LSC es la lengua natural de la comunidad sorda de Colombia, reconocida oficialmente por la **Ley 324 de 1996** y la **Ley 982 de 2005**.\n" +
                   "2. **Estructura visual-espacial:** En LSC suele ubicarse primero el **Tiempo**, luego el **Lugar**, el **Objeto/Sujeto** y finalmente la **Acción o Pregunta**.\n" +
                   "3. **Expresión facial:** Las cejas, la mirada y la postura indican si una oración es una pregunta, una afirmación o una emoción.";
        }

        return "🤖💜 **¡Hola! Soy el Asistente IA de HandApp (Gemini LSC).**\n\n" +
               "Puedo ayudarte en tiempo real con cualquier duda sobre **Lengua de Señas Colombiana (LSC)**:\n" +
               "• Pregúntame **«¿Cómo se dice Hola, Gracias o Buenos días en LSC?»**\n" +
               "• Pídeme **«Deletrea CAROLINA»** (o cualquier palabra) y te mostraré las fotos reales de cada seña.\n" +
               "• Pregúntame por **Números, Colores, Familia, Emociones** o **Gramática de la LSC**.";
    }
}
