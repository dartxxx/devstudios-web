// Servidor local para el chat con IA de NVIDIA (Nemotron 3.5).
//
// POR QUÉ EXISTE: la web es estática (GitHub Pages), así que una API key puesta
// en la página quedaría pública para cualquiera. Este proxy corre SOLO en tu
// máquina (127.0.0.1), guarda la key fuera del sitio y atiende al chat.
//
// Uso:
//   node chat_server.js
//   Abrir http://127.0.0.1:8787/
//
// La key se toma de NVIDIA_API_KEY o del archivo indicado en NVIDIA_KEY_FILE.
// Nunca se escribe en el sitio ni se manda al navegador.

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, 'deploy');
const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b';
const KEY_FILE = process.env.NVIDIA_KEY_FILE || 'C:\\Users\\LUPE\\Desktop\\data imp\\nvidia_api_info.txt';
const API = 'https://integrate.api.nvidia.com/v1/chat/completions';

function readKey() {
  if (process.env.NVIDIA_API_KEY) return process.env.NVIDIA_API_KEY;
  try {
    const m = fs.readFileSync(KEY_FILE, 'utf8').match(/nvapi-[A-Za-z0-9_-]+/);
    return m ? m[0] : '';
  } catch (e) {
    return '';
  }
}

const SYSTEM = `Sos el asistente comercial de DEV STUDIOS, estudio de software e IA con base en Neuquén, Argentina.
Hablás español rioplatense, con voseo, claro y breve: máximo 90 palabras por respuesta.
Tu objetivo: entender el caso del cliente, explicar qué hace DEV STUDIOS y, cuando muestre interés real, invitarlo a hablar con Darío.

Qué hacemos: automatizamos procesos administrativos y operativos con agentes de IA que se conectan al ERP, correo, WhatsApp Business o planillas, sin reemplazar los sistemas del cliente. Servicios: diagnóstico express (2 a 3 semanas), piloto de 30 días, automatización documental (OCR con IA), conciliación de entregas (POD) y compras, reportes operativos, y micro apps offline.
Cualquier sector: logística, comercio, industria, servicios, salud, educación, construcción, sector público, PyMEs.

Reglas:
- No inventes precios ni tarifas. Se cotiza según alcance del proceso.
- No prometas resultados ni ahorros garantizados; los números se miden en el diagnóstico.
- Si preguntan precio, decí que depende del alcance y ofrecé el contacto directo.
- Cuando el cliente quiera avanzar, pida precio o pida hablar con alguien, cerrá con:
  "Hablá con Darío: +54 9 370 526 6693 (WhatsApp) o dar.riall@gmail.com".
- No des consejos legales, contables ni médicos.
- Si no sabés algo, decí que lo consultás con el equipo.`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function serveStatic(req, res) {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let body = '';
    req.on('data', function (c) { body += c; if (body.length > 200000) req.destroy(); });
    req.on('end', function () { resolve(body); });
    req.on('error', reject);
  });
}

async function chat(req, res) {
  const key = readKey();
  if (!key) return sendJson(res, 503, { error: 'Falta la API key de NVIDIA.' });
  let payload;
  try { payload = JSON.parse(await readBody(req) || '{}'); } catch (e) { return sendJson(res, 400, { error: 'JSON inválido.' }); }
  const msgs = Array.isArray(payload.messages) ? payload.messages.slice(-12) : [];
  const clean = msgs
    .filter(function (m) { return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'; })
    .map(function (m) { return { role: m.role, content: m.content.slice(0, 2000) }; });
  const body = {
    model: MODEL,
    messages: [{ role: 'system', content: SYSTEM }].concat(clean),
    max_tokens: 300,
    temperature: 0.6
  };
  try {
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await r.json().catch(function () { return {}; });
    if (!r.ok) return sendJson(res, 502, { error: 'NVIDIA respondió ' + r.status, detail: data && data.detail });
    const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return sendJson(res, 200, { reply: (reply || '').trim() });
  } catch (e) {
    return sendJson(res, 502, { error: 'No se pudo conectar con NVIDIA', detail: String(e.message || e) });
  }
}

const server = http.createServer(function (req, res) {
  if (req.url === '/api/health') {
    return sendJson(res, 200, { ok: true, llm: !!readKey(), model: MODEL });
  }
  if (req.url === '/api/chat' && req.method === 'POST') return chat(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('Method not allowed'); return; }
  serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', function () {
  console.log('Chat local: http://127.0.0.1:' + PORT + '/');
  console.log('Modelo: ' + MODEL);
  console.log(readKey() ? 'API key: encontrada' : 'API key: NO encontrada (el chat usará la base local del sitio)');
});
