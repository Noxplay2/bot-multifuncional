// Luna - servidor para hosting (sin dependencias, Node 18+)
// 1) Sirve la interfaz (luna.html) en una dirección HTTPS.
// 2) Imita la API de Ollama (/api/tags y /api/chat) pero reenvía a una API de IA
//    compatible con OpenAI (Groq, OpenRouter, Gemini, etc.). La clave NO va en el HTML.

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.SERVER_PORT || process.env.PORT || 3000;
const API_BASE = (process.env.API_BASE || "https://api.groq.com/openai/v1").replace(/\/+$/, "");
const API_KEY = process.env.API_KEY || "";
const MODELS = (process.env.MODELS || "llama-3.3-70b-versatile,llama-3.1-8b-instant")
  .split(",").map(s => s.trim()).filter(Boolean);
const ACCESS_CODE = (process.env.ACCESS_CODE || "").trim().replace(/^["']|["']$/g, "");
const RATE_PER_MIN = parseInt(process.env.RATE_PER_MIN || "20", 10);

if (!API_KEY) console.warn("[Luna] Falta la variable API_KEY. El chat no va a funcionar.");
if (!ACCESS_CODE) console.warn("[Luna] Sin ACCESS_CODE: cualquiera con el link podría gastar tu cuota.");
else console.log("[Luna] ACCESS_CODE cargado (" + ACCESS_CODE.length + " caracteres).");

// Límite simple de mensajes por minuto y por IP
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE_PER_MIN;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, list] of hits) if (!list.some(t => now - t < 60000)) hits.delete(ip);
}, 60000).unref();

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Luna-Key");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
}
function json(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}
function readBody(req, max = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", c => { size += c.length; if (size > max) { reject(new Error("Mensaje demasiado grande")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

// Convierte los mensajes de Luna (formato Ollama) al formato OpenAI.
// Solo la última imagen se envía, para no gastar cuota repitiéndolas.
function toOpenAI(messages) {
  let lastImg = -1;
  messages.forEach((m, i) => { if (m.images && m.images.length) lastImg = i; });
  return messages.map((m, i) => {
    if (i === lastImg) {
      return {
        role: m.role,
        content: [
          { type: "text", text: m.content || "Describe la imagen." },
          ...m.images.map(b => ({ type: "image_url", image_url: { url: "data:image/jpeg;base64," + b } }))
        ]
      };
    }
    return { role: m.role, content: m.content || "" };
  });
}

async function chat(req, res) {
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (limited(ip)) return json(res, 429, { error: "Demasiados mensajes seguidos. Esperá un minuto." });
  if (!API_KEY) console.warn("[Luna] Llegó un mensaje pero falta API_KEY.");
  if (!API_KEY) return json(res, 500, { error: "El servidor no tiene API_KEY configurada." });

  let body;
  try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, 400, { error: "Solicitud inválida." }); }
  const model = MODELS.includes(body.model) ? body.model : MODELS[0];

  const ctrl = new AbortController();
  res.on("close", () => ctrl.abort());

  let up;
  try {
    up = await fetch(API_BASE + "/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + API_KEY },
      body: JSON.stringify({ model, messages: toOpenAI(body.messages || []), stream: true })
    });
  } catch (e) {
    return json(res, 502, { error: "No pude conectar con el proveedor de IA." });
  }
  if (!up.ok) {
    const t = (await up.text()).slice(0, 400);
    console.warn("[Luna] El proveedor respondió " + up.status + " (modelo " + model + "): " + t);
    return json(res, up.status === 429 ? 429 : 502, { error: "El proveedor respondió " + up.status + ": " + t });
  }

  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache" });
  const dec = new TextDecoder();
  let buf = "";
  try {
    for await (const chunk of up.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop();
      for (let line of lines) {
        line = line.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") continue;
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content;
          if (delta) res.write(JSON.stringify({ message: { role: "assistant", content: delta }, done: false }) + "\n");
        } catch (e) { /* línea incompleta, se ignora */ }
      }
    }
  } catch (e) { /* el cliente cortó */ }
  res.write(JSON.stringify({ done: true }) + "\n");
  res.end();
}

const server = http.createServer(async (req, res) => {
  cors(res);
  const url = (req.url || "/").split("?")[0];
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  const STATIC = {
    "/manifest.webmanifest": "application/manifest+json",
    "/sw.js": "application/javascript",
    "/icon-192.png": "image/png",
    "/icon-512.png": "image/png"
  };
  if (req.method === "GET" && STATIC[url]) {
    try {
      const f = fs.readFileSync(path.join(__dirname, url.slice(1)));
      res.writeHead(200, { "Content-Type": STATIC[url] });
      return res.end(f);
    } catch (e) { return json(res, 404, { error: "No encontrado" }); }
  }

  if (req.method === "GET" && (url === "/" || url === "/luna.html")) {
    try {
      const html = fs.readFileSync(path.join(__dirname, "luna.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    } catch (e) { return json(res, 500, { error: "Falta luna.html junto a server.js" }); }
  }

  if (url.startsWith("/api/")) {
    const sent = String(req.headers["x-luna-key"] || "").trim();
    if (ACCESS_CODE && sent !== ACCESS_CODE) {
      console.warn("[Luna] Código rechazado: llegaron " + sent.length + " caracteres y el servidor espera " + ACCESS_CODE.length + ".");
      return json(res, 401, { error: "Código de acceso incorrecto" });
    }
    if (req.method === "GET" && url === "/api/tags") {
      return json(res, 200, { models: MODELS.map(name => ({ name })) });
    }
    if (req.method === "POST" && url === "/api/chat") return chat(req, res);
  }
  json(res, 404, { error: "No encontrado" });
});

server.listen(PORT, "0.0.0.0", () => console.log("[Luna] Servidor listo en el puerto " + PORT));
