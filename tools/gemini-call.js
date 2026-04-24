#!/usr/bin/env node
/**
 * Gemini API wrapper for Synkra Master Workflow.
 *
 * Modes:
 *   text      → text generation / analysis (Gemini 2.5 Pro / Flash)
 *   image     → image generation (Nano Banana = gemini-2.5-flash-image, or Imagen 3 HQ)
 *   video     → video generation (Veo 3 preview)
 *   analyze   → multimodal analysis of images/videos/PDFs/audio
 *   embed     → text embeddings
 *
 * CLI:
 *   node tools/gemini-call.js text    --prompt "..." [--model gemini-2.5-pro] [--system "..."] [--temperature 0.7] [--json]
 *   node tools/gemini-call.js image   --prompt "..." [--model gemini-2.5-flash-image|imagen-3.0-generate-002] [--out path.png] [--n 1] [--aspect 16:9]
 *   node tools/gemini-call.js video   --prompt "..." [--model veo-3.0-generate-preview] [--out path.mp4] [--duration 8] [--aspect 16:9]
 *   node tools/gemini-call.js analyze --files "a.jpg,b.mp4,c.pdf" --prompt "..." [--model gemini-2.5-pro]
 *   node tools/gemini-call.js embed   --text "..." [--model text-embedding-004]
 *
 * STDIN: if --prompt is omitted, reads prompt from stdin.
 * Env: requires GEMINI_API_KEY in .env or environment.
 *
 * Designed to be called by the master-chief agent through Bash.
 */

const fs = require("fs");
const path = require("path");
const https = require("https");

// ----- env loader (no deps) -----
function loadEnv() {
  const envPath = path.resolve(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    if (!process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
}
loadEnv();

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error(JSON.stringify({ ok: false, error: "GEMINI_API_KEY not set in .env" }));
  process.exit(1);
}

// ----- minimal arg parser -----
function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) { args[key] = true; }
      else { args[key] = next; i++; }
    } else args._.push(a);
  }
  return args;
}

// ----- low-level POST -----
function post(host, urlPath, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const data = typeof body === "string" ? body : JSON.stringify(body);
    const req = https.request({
      method: "POST",
      hostname: host,
      path: urlPath,
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
        ...extraHeaders,
      },
    }, (res) => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => {
        const buf = Buffer.concat(chunks);
        const text = buf.toString("utf8");
        try {
          const parsed = JSON.parse(text);
          if (res.statusCode >= 400) reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 500)}`));
          else resolve(parsed);
        } catch (e) {
          if (res.statusCode >= 400) reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 500)}`));
          else resolve({ raw: text });
        }
      });
    });
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

// ----- GET (for video polling) -----
function get(host, urlPath) {
  return new Promise((resolve, reject) => {
    https.get({ hostname: host, path: urlPath }, (res) => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => {
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          if (res.statusCode >= 400) reject(new Error(`HTTP ${res.statusCode}: ${JSON.stringify(parsed)}`));
          else resolve(parsed);
        } catch (e) { reject(e); }
      });
    }).on("error", reject);
  });
}

// ----- read prompt from stdin if needed -----
function readStdin() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) return resolve("");
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", c => data += c);
    process.stdin.on("end", () => resolve(data.trim()));
  });
}

// ===== TEXT =====
async function modeText(args) {
  const model = args.model || process.env.GEMINI_TEXT_MODEL || "gemini-2.5-pro";
  let prompt = args.prompt || await readStdin();
  if (!prompt) throw new Error("text mode requires --prompt or stdin");

  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: args.temperature ? parseFloat(args.temperature) : 0.7,
      topP: args.top_p ? parseFloat(args.top_p) : 0.95,
      maxOutputTokens: args.max_tokens ? parseInt(args.max_tokens) : 8192,
    },
  };
  if (args.system) {
    body.systemInstruction = { parts: [{ text: args.system }] };
  }
  if (args.json) {
    body.generationConfig.responseMimeType = "application/json";
  }

  const res = await post(
    "generativelanguage.googleapis.com",
    `/v1beta/models/${model}:generateContent?key=${API_KEY}`,
    body
  );

  const text = res.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join("") || "";
  return {
    ok: true,
    mode: "text",
    model,
    text,
    usage: res.usageMetadata,
    finishReason: res.candidates?.[0]?.finishReason,
  };
}

// ===== IMAGE =====
async function modeImage(args) {
  const requested = args.model || process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
  let prompt = args.prompt || await readStdin();
  if (!prompt) throw new Error("image mode requires --prompt or stdin");
  const n = parseInt(args.n || "1", 10);
  const out = args.out || `tools/gemini-output/img-${Date.now()}.png`;

  fs.mkdirSync(path.dirname(out), { recursive: true });

  // Try Imagen-style API first if model contains "imagen", else use Gemini multimodal
  let images = [];
  if (/imagen/i.test(requested)) {
    const body = {
      instances: [{ prompt }],
      parameters: {
        sampleCount: n,
        aspectRatio: args.aspect || "1:1",
      },
    };
    const res = await post(
      "generativelanguage.googleapis.com",
      `/v1beta/models/${requested}:predict?key=${API_KEY}`,
      body
    );
    images = (res.predictions || []).map(p => p.bytesBase64Encoded || p.image?.bytesBase64Encoded).filter(Boolean);
  } else {
    // Gemini 2.5 Flash Image (Nano Banana) — multimodal generation
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["IMAGE"],
        candidateCount: n,
      },
    };
    const res = await post(
      "generativelanguage.googleapis.com",
      `/v1beta/models/${requested}:generateContent?key=${API_KEY}`,
      body
    );
    const cands = res.candidates || [];
    for (const c of cands) {
      for (const part of c.content?.parts || []) {
        if (part.inlineData?.data) images.push(part.inlineData.data);
      }
    }
  }

  if (!images.length) throw new Error("No images returned");

  const paths = [];
  for (let i = 0; i < images.length; i++) {
    const p = n === 1 ? out : out.replace(/(\.\w+)?$/, `-${i + 1}$1`);
    fs.writeFileSync(p, Buffer.from(images[i], "base64"));
    paths.push(path.resolve(p));
  }
  return { ok: true, mode: "image", model: requested, files: paths, count: paths.length };
}

// ===== VIDEO =====
async function modeVideo(args) {
  const model = args.model || process.env.GEMINI_VIDEO_MODEL || "veo-3.0-generate-preview";
  let prompt = args.prompt || await readStdin();
  if (!prompt) throw new Error("video mode requires --prompt or stdin");
  const out = args.out || `tools/gemini-output/vid-${Date.now()}.mp4`;
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const body = {
    instances: [{ prompt }],
    parameters: {
      aspectRatio: args.aspect || "16:9",
      durationSeconds: parseInt(args.duration || "8", 10),
      sampleCount: 1,
    },
  };
  // Only include personGeneration if explicitly provided (enum values vary by model version).
  if (args.person) body.parameters.personGeneration = args.person;

  const start = await post(
    "generativelanguage.googleapis.com",
    `/v1beta/models/${model}:predictLongRunning?key=${API_KEY}`,
    body
  );
  const opName = start.name;
  if (!opName) throw new Error(`No operation name from video start: ${JSON.stringify(start)}`);

  // Poll
  const maxWaitMs = parseInt(args.timeout || "600000", 10);
  const intervalMs = 5000;
  const t0 = Date.now();
  let op = start;
  while (!op.done) {
    if (Date.now() - t0 > maxWaitMs) throw new Error(`Video generation timeout after ${maxWaitMs}ms`);
    await new Promise(r => setTimeout(r, intervalMs));
    op = await get("generativelanguage.googleapis.com", `/v1beta/${opName}?key=${API_KEY}`);
  }
  if (op.error) throw new Error(`Video generation error: ${JSON.stringify(op.error)}`);

  const videos =
    op.response?.generatedVideos ||
    op.response?.predictions ||
    op.response?.generateVideoResponse?.generatedSamples ||
    op.response?.generateVideoResponse?.generatedVideos ||
    [];
  if (!videos.length) throw new Error(`No videos in op response: ${JSON.stringify(op).slice(0, 500)}`);
  const first = videos[0];
  const videoUri = first.video?.uri || first.uri;
  const b64 = first.video?.bytesBase64Encoded || first.bytesBase64Encoded;

  if (b64) {
    fs.writeFileSync(out, Buffer.from(b64, "base64"));
  } else if (videoUri) {
    // Download with redirect support. Append API key as query param too (some endpoints need it).
    const maxRedirects = 5;
    const download = (rawUrl, redirectCount) => new Promise((resolve, reject) => {
      const u = new URL(rawUrl);
      // Ensure key is present in query as safety net
      if (!u.searchParams.has("key") && /generativelanguage\.googleapis\.com/.test(u.hostname)) {
        u.searchParams.set("key", API_KEY);
      }
      const headers = { "x-goog-api-key": API_KEY };
      https.get({ hostname: u.hostname, path: u.pathname + u.search, headers }, (res) => {
        // Follow redirects
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          if (redirectCount >= maxRedirects) return reject(new Error("Too many redirects"));
          res.resume();
          const nextUrl = new URL(res.headers.location, rawUrl).toString();
          return download(nextUrl, redirectCount + 1).then(resolve, reject);
        }
        if (res.statusCode >= 400) {
          const chunks = [];
          res.on("data", c => chunks.push(c));
          res.on("end", () => reject(new Error(`Download HTTP ${res.statusCode}: ${Buffer.concat(chunks).toString("utf8").slice(0, 500)}`)));
          return;
        }
        const file = fs.createWriteStream(out);
        res.pipe(file);
        file.on("finish", () => file.close(resolve));
        file.on("error", reject);
      }).on("error", reject);
    });
    const startUrl = videoUri.startsWith("http")
      ? videoUri
      : `https://generativelanguage.googleapis.com/${videoUri.replace(/^\/+/, "")}`;
    await download(startUrl, 0);
  } else {
    throw new Error("Video result has neither bytes nor URI");
  }
  return { ok: true, mode: "video", model, file: path.resolve(out) };
}

// ===== ANALYZE (multimodal) =====
async function modeAnalyze(args) {
  const model = args.model || process.env.GEMINI_TEXT_MODEL || "gemini-2.5-pro";
  let prompt = args.prompt || await readStdin();
  if (!prompt) throw new Error("analyze mode requires --prompt");
  const filesArg = args.files;
  if (!filesArg) throw new Error("analyze mode requires --files (comma-separated)");
  const files = filesArg.split(",").map(s => s.trim()).filter(Boolean);

  const parts = [{ text: prompt }];
  for (const f of files) {
    const ext = path.extname(f).toLowerCase().slice(1);
    const mime = mimeFor(ext);
    const stat = fs.statSync(f);
    if (stat.size > 18 * 1024 * 1024) {
      // Use File API for large
      const uploaded = await uploadFile(f, mime);
      parts.push({ fileData: { mimeType: mime, fileUri: uploaded.uri } });
    } else {
      const data = fs.readFileSync(f).toString("base64");
      parts.push({ inlineData: { mimeType: mime, data } });
    }
  }

  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: args.temperature ? parseFloat(args.temperature) : 0.4,
      maxOutputTokens: args.max_tokens ? parseInt(args.max_tokens) : 8192,
    },
  };
  if (args.system) body.systemInstruction = { parts: [{ text: args.system }] };
  if (args.json) body.generationConfig.responseMimeType = "application/json";

  const res = await post(
    "generativelanguage.googleapis.com",
    `/v1beta/models/${model}:generateContent?key=${API_KEY}`,
    body
  );
  const text = res.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join("") || "";
  return { ok: true, mode: "analyze", model, files, text, usage: res.usageMetadata };
}

function mimeFor(ext) {
  const map = {
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
    mp4: "video/mp4", mov: "video/quicktime", mkv: "video/x-matroska", webm: "video/webm",
    pdf: "application/pdf",
    mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", flac: "audio/flac",
    txt: "text/plain", md: "text/markdown", csv: "text/csv", json: "application/json",
  };
  return map[ext] || "application/octet-stream";
}

async function uploadFile(filePath, mimeType) {
  // Resumable upload protocol for File API
  const stat = fs.statSync(filePath);
  const initBody = JSON.stringify({ file: { display_name: path.basename(filePath) } });
  const initRes = await new Promise((resolve, reject) => {
    const req = https.request({
      method: "POST",
      hostname: "generativelanguage.googleapis.com",
      path: `/upload/v1beta/files?key=${API_KEY}`,
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": stat.size,
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(initBody),
      },
    }, (res) => {
      const uploadUrl = res.headers["x-goog-upload-url"];
      res.on("data", () => {});
      res.on("end", () => resolve({ uploadUrl }));
    });
    req.on("error", reject);
    req.write(initBody);
    req.end();
  });

  if (!initRes.uploadUrl) throw new Error("Upload init failed");
  const url = new URL(initRes.uploadUrl);

  const fileBuf = fs.readFileSync(filePath);
  const finRes = await new Promise((resolve, reject) => {
    const req = https.request({
      method: "POST",
      hostname: url.hostname,
      path: url.pathname + url.search,
      headers: {
        "X-Goog-Upload-Command": "upload, finalize",
        "X-Goog-Upload-Offset": "0",
        "Content-Length": fileBuf.length,
      },
    }, (res) => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
        catch (e) { reject(e); }
      });
    });
    req.on("error", reject);
    req.write(fileBuf);
    req.end();
  });
  return finRes.file;
}

// ===== EMBED =====
async function modeEmbed(args) {
  const model = args.model || "text-embedding-004";
  const text = args.text || await readStdin();
  if (!text) throw new Error("embed requires --text or stdin");
  const body = { content: { parts: [{ text }] } };
  const res = await post(
    "generativelanguage.googleapis.com",
    `/v1beta/models/${model}:embedContent?key=${API_KEY}`,
    body
  );
  return { ok: true, mode: "embed", model, dim: res.embedding?.values?.length, embedding: res.embedding?.values };
}

// ===== main =====
(async () => {
  const args = parseArgs(process.argv.slice(2));
  const mode = args._[0];
  try {
    let result;
    switch (mode) {
      case "text": result = await modeText(args); break;
      case "image": result = await modeImage(args); break;
      case "video": result = await modeVideo(args); break;
      case "analyze": result = await modeAnalyze(args); break;
      case "embed": result = await modeEmbed(args); break;
      default:
        console.error(JSON.stringify({
          ok: false,
          error: `Unknown mode: ${mode}`,
          usage: "node tools/gemini-call.js <text|image|video|analyze|embed> --prompt '...' [options]"
        }));
        process.exit(1);
    }
    console.log(JSON.stringify(result, null, 2));
  } catch (e) {
    console.error(JSON.stringify({ ok: false, error: e.message, stack: e.stack }));
    process.exit(2);
  }
})();
