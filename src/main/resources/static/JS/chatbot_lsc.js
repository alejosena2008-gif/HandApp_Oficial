/**
 * HandApp — Chatbot de Inteligencia Artificial sobre LSC (Impulsado por Google Gemini API)
 * Se conecta al endpoint /api/chatbot (Spring Boot y Django) + API REST de Gemini,
 * incluye renderizado visual de señas del abecedario LSC dentro del chat y configuración de API Key.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'handapp_gemini_api_key';

  function getLetterImg(ch) {
    const c = (ch || 'a').toLowerCase().trim();
    const ext = ['x', 'y', 'z'].includes(c) ? 'png' : 'jpg';
    return '/IMG/abecedario/' + c + '.' + ext;
  }

  function formatMarkdown(text) {
    let html = (text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  function buildSpellGallery(word) {
    if (!word) return '';
    const letters = word.toUpperCase().replace(/[^A-ZÑ]/g, '').split('');
    if (!letters.length) return '';
    return `
      <div class="ha-chat-spell-strip">
        ${letters.map(l => `
          <div class="ha-chat-spell-card">
            <img src="${getLetterImg(l)}" alt="Seña ${l}">
            <span>${l}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function initChatbot() {
    if (document.getElementById('ha-gemini-chatbot-root')) return;

    const style = document.createElement('style');
    style.textContent = `
      #ha-gemini-chatbot-root {
        position: fixed;
        bottom: 22px;
        left: 22px;
        right: auto;
        z-index: 99995;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .ha-chat-fab {
        display: flex;
        align-items: center;
        gap: 10px;
        background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 55%, #14b8a6 100%);
        color: #ffffff;
        border: 2px solid rgba(255, 255, 255, 0.28);
        padding: 11px 18px;
        border-radius: 999px;
        cursor: pointer;
        box-shadow: 0 14px 34px rgba(99, 102, 241, 0.45);
        font-weight: 800;
        font-size: 0.88rem;
        transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .ha-chat-fab:hover {
        transform: translateY(-3px) scale(1.03);
        box-shadow: 0 18px 40px rgba(99, 102, 241, 0.6);
      }
      .ha-chat-fab-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #34d399;
        box-shadow: 0 0 10px #34d399;
      }
      .ha-chat-window {
        position: fixed;
        bottom: 84px;
        left: 22px;
        right: auto;
        width: min(400px, calc(100vw - 32px));
        height: min(560px, calc(100vh - 120px));
        background: #131624;
        color: #f1f5f9;
        border: 1px solid rgba(139, 92, 246, 0.4);
        border-radius: 24px;
        box-shadow: 0 28px 75px rgba(0, 0, 0, 0.65);
        display: none;
        flex-direction: column;
        overflow: hidden;
        animation: haChatSlideUp 0.25s ease;
      }
      .ha-chat-window.open {
        display: flex;
      }
      @keyframes haChatSlideUp {
        from { opacity: 0; transform: translateY(16px) scale(0.96); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .ha-chat-header {
        background: linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #134e4a 100%);
        padding: 14px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .ha-chat-head-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ha-chat-avatar {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.12);
        display: grid;
        place-items: center;
        overflow: hidden;
      }
      .ha-chat-avatar img {
        width: 34px;
        height: 34px;
        object-fit: contain;
      }
      .ha-chat-title {
        font-size: 0.92rem;
        font-weight: 800;
        color: #fff;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .ha-chat-status {
        font-size: 0.72rem;
        color: #a5f3fc;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .ha-chat-head-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .ha-chat-icon-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.16);
        color: #e2e8f0;
        width: 30px;
        height: 30px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 0.85rem;
        display: grid;
        place-items: center;
        transition: all 0.18s;
      }
      .ha-chat-icon-btn:hover {
        background: rgba(255, 255, 255, 0.22);
      }
      .ha-chat-key-panel {
        display: none;
        background: #1a1e30;
        padding: 10px 14px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        font-size: 0.76rem;
      }
      .ha-chat-key-panel.show {
        display: block;
      }
      .ha-chat-key-row {
        display: flex;
        gap: 6px;
        margin-top: 6px;
      }
      .ha-chat-key-input {
        flex: 1;
        background: #0f121d;
        border: 1px solid #334155;
        color: #f8fafc;
        padding: 6px 10px;
        border-radius: 8px;
        font-size: 0.76rem;
        outline: none;
      }
      .ha-chat-key-save {
        background: #6366f1;
        color: #fff;
        border: none;
        padding: 6px 11px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.75rem;
        cursor: pointer;
      }
      .ha-chat-messages {
        flex: 1;
        padding: 14px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .ha-msg {
        max-width: 87%;
        padding: 10px 13px;
        border-radius: 16px;
        font-size: 0.84rem;
        line-height: 1.48;
        word-wrap: break-word;
      }
      .ha-msg.bot {
        align-self: flex-start;
        background: #1e2336;
        border: 1px solid rgba(139, 92, 246, 0.25);
        color: #e2e8f0;
        border-bottom-left-radius: 4px;
      }
      .ha-msg.user {
        align-self: flex-end;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        color: #ffffff;
        border-bottom-right-radius: 4px;
        font-weight: 500;
      }
      .ha-chat-spell-strip {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 8px;
      }
      .ha-chat-spell-card {
        width: 54px;
        background: #0f121d;
        border: 1px solid #4f46e5;
        border-radius: 10px;
        overflow: hidden;
        text-align: center;
      }
      .ha-chat-spell-card img {
        width: 100%;
        height: 48px;
        object-fit: cover;
        display: block;
      }
      .ha-chat-spell-card span {
        font-size: 0.7rem;
        font-weight: 800;
        color: #a5b4fc;
        display: block;
        padding: 2px 0;
      }
      .ha-chat-chips {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding: 8px 12px;
        background: #171b2b;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .ha-chat-chip {
        flex-shrink: 0;
        background: rgba(99, 102, 241, 0.14);
        border: 1px solid rgba(99, 102, 241, 0.35);
        color: #c7d2fe;
        padding: 5px 10px;
        border-radius: 999px;
        font-size: 0.73rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s;
      }
      .ha-chat-chip:hover {
        background: #6366f1;
        color: #fff;
      }
      .ha-chat-form {
        display: flex;
        gap: 8px;
        padding: 10px 12px;
        background: #0f121d;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .ha-chat-input {
        flex: 1;
        background: #1a1e30;
        border: 1px solid #2e3650;
        color: #f8fafc;
        padding: 10px 13px;
        border-radius: 12px;
        font-size: 0.85rem;
        font-family: inherit;
        outline: none;
      }
      .ha-chat-input:focus {
        border-color: #6366f1;
      }
      .ha-chat-send {
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        color: #fff;
        border: none;
        padding: 0 15px;
        border-radius: 12px;
        font-weight: 800;
        cursor: pointer;
        font-size: 0.9rem;
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'ha-gemini-chatbot-root';
    root.innerHTML = `
      <div class="ha-chat-window" id="ha-chat-window">
        <div class="ha-chat-header">
          <div class="ha-chat-head-left">
            <div class="ha-chat-avatar">
              <img src="/IMG/mascotas3d/mili_front.png" alt="Mili IA">
            </div>
            <div>
              <div class="ha-chat-title">✨ Asistente IA LSC · Gemini</div>
              <div class="ha-chat-status">
                <span class="ha-chat-fab-dot"></span>
                <span id="ha-chat-engine-label">Gemini LSC Activo</span>
              </div>
            </div>
          </div>
          <div class="ha-chat-head-actions">
            <button type="button" class="ha-chat-icon-btn" id="ha-chat-key-toggle" title="Configurar Gemini API Key">🔑</button>
            <button type="button" class="ha-chat-icon-btn" id="ha-chat-close" title="Cerrar">✕</button>
          </div>
        </div>

        <div class="ha-chat-key-panel" id="ha-chat-key-panel">
          <div>🔑 <strong>Google Gemini API Key</strong> (opcional para respuestas en la nube de Gemini 2.0 Flash):</div>
          <div class="ha-chat-key-row">
            <input type="password" id="ha-chat-key-input" class="ha-chat-key-input" placeholder="AIzaSy...">
            <button type="button" id="ha-chat-key-save" class="ha-chat-key-save">Guardar</button>
          </div>
        </div>

        <div class="ha-chat-messages" id="ha-chat-messages">
          <div class="ha-msg bot">
            🤖💜 <strong>¡Hola! Soy la IA de HandApp impulsada por Gemini sobre LSC.</strong><br><br>
            Pregúntame cómo hacer cualquier seña en <strong>Lengua de Señas Colombiana</strong>, pídeme que <strong>deletree tu nombre</strong> con fotos reales o resuelve tus dudas sobre cultura sorda.
          </div>
        </div>

        <div class="ha-chat-chips">
          <button type="button" class="ha-chat-chip" data-q="¿Cómo se dice Hola y Buenos días en LSC?">👋 Saludos LSC</button>
          <button type="button" class="ha-chat-chip" data-q="Deletrea JULIANA">🤟 Deletrea JULIANA</button>
          <button type="button" class="ha-chat-chip" data-q="¿Cómo se hacen los números del 1 al 10 en LSC?">🔢 Números 1-10</button>
          <button type="button" class="ha-chat-chip" data-q="¿Cómo se dicen los colores en LSC?">🎨 Colores</button>
          <button type="button" class="ha-chat-chip" data-q="¿Cómo es la gramática de la LSC en Colombia?">🇨🇴 Gramática LSC</button>
        </div>

        <form class="ha-chat-form" id="ha-chat-form">
          <input type="text" class="ha-chat-input" id="ha-chat-input" placeholder="Pregunta algo sobre LSC a Gemini..." autocomplete="off">
          <button type="submit" class="ha-chat-send">Enviar</button>
        </form>
      </div>

      <button type="button" class="ha-chat-fab" id="ha-chat-fab">
        <span class="ha-chat-fab-dot"></span>
        <span>✨ Chat IA LSC (Gemini)</span>
      </button>
    `;
    document.body.appendChild(root);

    const win = document.getElementById('ha-chat-window');
    const fab = document.getElementById('ha-chat-fab');
    const closeBtn = document.getElementById('ha-chat-close');
    const keyToggle = document.getElementById('ha-chat-key-toggle');
    const keyPanel = document.getElementById('ha-chat-key-panel');
    const keyInput = document.getElementById('ha-chat-key-input');
    const keySave = document.getElementById('ha-chat-key-save');
    const msgList = document.getElementById('ha-chat-messages');
    const form = document.getElementById('ha-chat-form');
    const input = document.getElementById('ha-chat-input');
    const engineLabel = document.getElementById('ha-chat-engine-label');

    try {
      const savedKey = localStorage.getItem(STORAGE_KEY) || '';
      if (savedKey) {
        keyInput.value = savedKey;
        engineLabel.textContent = 'Google Gemini 2.0 Flash Conectado';
      }
    } catch (e) {}

    fetch('/api/chatbot/status')
      .then(r => r.json())
      .then(d => {
        if (d && d.hasServerKey) {
          engineLabel.textContent = 'Google Gemini API Activo';
        }
      })
      .catch(() => {});

    fab.addEventListener('click', () => {
      win.classList.toggle('open');
      if (win.classList.contains('open')) input.focus();
    });

    closeBtn.addEventListener('click', () => win.classList.remove('open'));
    keyToggle.addEventListener('click', () => keyPanel.classList.toggle('show'));

    keySave.addEventListener('click', () => {
      const val = keyInput.value.trim();
      try {
        if (val) {
          localStorage.setItem(STORAGE_KEY, val);
          engineLabel.textContent = 'Google Gemini 2.0 Flash Conectado';
        } else {
          localStorage.removeItem(STORAGE_KEY);
          engineLabel.textContent = 'Gemini LSC Activo';
        }
      } catch (e) {}
      keyPanel.classList.remove('show');
    });

    function appendMessage(role, htmlContent) {
      const div = document.createElement('div');
      div.className = 'ha-msg ' + role;
      div.innerHTML = htmlContent;
      msgList.appendChild(div);
      msgList.scrollTop = msgList.scrollHeight;
      return div;
    }

    async function sendPrompt(text) {
      const clean = (text || '').trim();
      if (!clean) return;
      appendMessage('user', formatMarkdown(clean));
      input.value = '';
      const loadingDiv = appendMessage('bot', '⏳ <em>Consultando a Gemini IA sobre LSC...</em>');

      let apiKey = '';
      try { apiKey = localStorage.getItem(STORAGE_KEY) || ''; } catch (e) {}

      try {
        const resp = await fetch('/api/chatbot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: clean, apiKey: apiKey })
        });
        const data = await resp.json();
        const replyHtml = formatMarkdown(data.reply || 'No pude procesar la respuesta.') + buildSpellGallery(data.spellWord);
        loadingDiv.innerHTML = replyHtml;
        if (data.source === 'google-gemini-api') {
          engineLabel.textContent = 'Google Gemini 2.0 Flash Conectado';
        }
      } catch (err) {
        loadingDiv.innerHTML = '⚠️ Error al conectar con el servidor de IA LSC.';
      }
      msgList.scrollTop = msgList.scrollHeight;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      sendPrompt(input.value);
    });

    root.querySelectorAll('.ha-chat-chip').forEach(chip => {
      chip.addEventListener('click', () => sendPrompt(chip.dataset.q));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatbot);
  } else {
    initChatbot();
  }
})();
