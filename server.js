import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  createInitialRoomState,
  applyGameAction
} from './public/js/shared/gameLogic.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const PRESET_QUERIES = {
  hot_cn: ['周杰伦', '林俊杰', '陈奕迅', '邓紫棋', '薛之谦', '毛不易'],
  jay_chou: ['周杰伦', '七里香 周杰伦', '晴天 周杰伦', '青花瓷 周杰伦'],
  jj_lin: ['林俊杰', '江南 林俊杰', '修炼爱情 林俊杰', '不为谁而作的歌'],
  eason: ['陈奕迅', '十年 陈奕迅', '浮夸 陈奕迅', '孤勇者 陈奕迅'],
  sweet_love: ['甜蜜情歌', '有点甜 汪苏泷', '小酒窝 林俊杰', '告白气球', '爱的魔法'],
  gem_mayday: ['邓紫棋', '五月天', '泡沫 邓紫棋', '突然好想你 五月天'],
  douyin_pop: ['热歌 华语', '告五人', '颜人中', '汪苏泷', '张碧晨'],
  western_pop: ['Taylor Swift', 'Ed Sheeran', 'Justin Bieber', 'Bruno Mars', 'Maroon 5']
};

const rooms = new Map();
const roomClients = new Map(); // code -> Set<{ res, player }>
const musicCache = new Map(); // key -> { ts, tracks }
const MUSIC_CACHE_TTL_MS = 10 * 60 * 1000;

let saveTimer = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadRoomsFromDisk() {
  ensureDataDir();
  if (!fs.existsSync(ROOMS_FILE)) return;
  try {
    const raw = fs.readFileSync(ROOMS_FILE, 'utf8');
    if (!raw.trim()) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [code, state] of Object.entries(parsed)) {
        if (state && typeof state === 'object') {
          rooms.set(code.toUpperCase(), state);
        }
      }
    }
  } catch (err) {
    console.error('[rooms] Failed to load rooms.json:', err.message);
  }
}

function persistRoomsNow() {
  try {
    ensureDataDir();
    const obj = Object.fromEntries(rooms.entries());
    const tmpFile = `${ROOMS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(obj, null, 2), 'utf8');
    fs.renameSync(tmpFile, ROOMS_FILE);
  } catch (err) {
    console.error('[rooms] Failed to persist rooms.json:', err.message);
  }
}

function schedulePersistRooms() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persistRoomsNow();
  }, 300);
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function getOnlineStatus(code) {
  const clients = roomClients.get(code);
  const online = { p1: false, p2: false };
  if (!clients) return online;
  for (const client of clients) {
    if (client.player === 'p1') online.p1 = true;
    if (client.player === 'p2') online.p2 = true;
  }
  return online;
}

function broadcastRoom(code) {
  const state = rooms.get(code);
  const clients = roomClients.get(code);
  if (!state || !clients || clients.size === 0) return;

  const payload = JSON.stringify({
    state,
    online: getOnlineStatus(code)
  });
  const frame = `event: state\ndata: ${payload}\n\n`;
  for (const client of clients) {
    try {
      client.res.write(frame);
    } catch {
      clients.delete(client);
    }
  }
}

function sendJson(res, statusCode, body) {
  const text = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(text);
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function normalizeTrackKey(title, artist) {
  return `${String(title || '').trim().toLowerCase()}__${String(artist || '').trim().toLowerCase()}`;
}

function mapItunesItem(item) {
  if (!item || !item.previewUrl || !item.trackName) return null;
  const cover = typeof item.artworkUrl100 === 'string'
    ? item.artworkUrl100.replace('100x100bb', '300x300bb')
    : '';
  return {
    id: String(item.trackId || crypto.randomUUID()),
    title: item.trackName,
    artist: item.artistName || '未知歌手',
    album: item.collectionName || '',
    cover,
    previewUrl: item.previewUrl
  };
}

async function fetchItunes(term, country, limit = 25) {
  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.set('term', term);
  url.searchParams.set('country', country);
  url.searchParams.set('media', 'music');
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('lang', 'zh_cn');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'CoupleGameBox/1.0'
      }
    });
    if (!resp.ok) {
      throw new Error(`iTunes API responded ${resp.status}`);
    }
    const data = await resp.json();
    const list = Array.isArray(data.results) ? data.results : [];
    return list.map(mapItunesItem).filter(Boolean);
  } finally {
    clearTimeout(timer);
  }
}

function dedupeTracks(tracks) {
  const seen = new Set();
  const out = [];
  for (const t of tracks) {
    const key = normalizeTrackKey(t.title, t.artist);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function searchMusicTracks(term, limit = 25) {
  const cacheKey = `search:${term.toLowerCase()}:${limit}`;
  const cached = musicCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < MUSIC_CACHE_TTL_MS) {
    return cached.tracks;
  }

  let tracks = [];
  try {
    tracks = await fetchItunes(term, 'CN', limit);
  } catch (err) {
    console.warn('[music] CN search failed:', err.message);
  }

  if (tracks.length < 5) {
    try {
      const twTracks = await fetchItunes(term, 'TW', limit);
      tracks = dedupeTracks([...tracks, ...twTracks]);
    } catch (err) {
      console.warn('[music] TW fallback failed:', err.message);
    }
  } else {
    tracks = dedupeTracks(tracks);
  }

  if (tracks.length > 0) {
    musicCache.set(cacheKey, { ts: Date.now(), tracks });
  }
  return tracks.slice(0, limit);
}

async function fetchPresetTracks(presetKey) {
  const terms = PRESET_QUERIES[presetKey] || PRESET_QUERIES.hot_cn;
  const cacheKey = `preset:${presetKey}`;
  const cached = musicCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < MUSIC_CACHE_TTL_MS) {
    return shuffleArray(cached.tracks).slice(0, 25);
  }

  const results = await Promise.allSettled(
    terms.map((t) => searchMusicTracks(t, 12))
  );
  const merged = [];
  for (const r of results) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      merged.push(...r.value);
    }
  }
  const deduped = dedupeTracks(merged);
  if (deduped.length > 0) {
    musicCache.set(cacheKey, { ts: Date.now(), tracks: deduped });
  }
  return shuffleArray(deduped).slice(0, 25);
}

function serveStatic(req, res, pathname) {
  const cleanPath = pathname === '/' ? '/index.html' : pathname;
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(cleanPath);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const targetPath = path.resolve(PUBLIC_DIR, `.${decodedPath}`);
  if (!targetPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(targetPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(targetPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
    });
    fs.createReadStream(targetPath).pipe(res);
  });
}

async function handleApi(req, res, urlObj) {
  const { pathname, searchParams } = urlObj;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, rooms: rooms.size });
  }

  // Create room
  if (req.method === 'POST' && pathname === '/api/rooms') {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    let code;
    const requested = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (requested) {
      if (!/^[A-Z0-9]{4,10}$/.test(requested)) {
        return sendJson(res, 400, { error: '自定义房间号需为 4~10 位字母或数字哦~' });
      }
      if (rooms.has(requested)) {
        return sendJson(res, 409, { error: `房间号 ${requested} 已被使用，可以直接点击「加入」哦~` });
      }
      code = requested;
    } else {
      code = generateRoomCode();
    }

    const state = createInitialRoomState(code);
    rooms.set(code, state);
    persistRoomsNow();
    return sendJson(res, 201, {
      code,
      state,
      online: getOnlineStatus(code)
    });
  }

  // Get room state
  const roomGetMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{4,10})$/);
  if (req.method === 'GET' && roomGetMatch) {
    const code = roomGetMatch[1].toUpperCase();
    const state = rooms.get(code);
    if (!state) {
      return sendJson(res, 404, { error: '找不到这个房间号，请检查是否输入正确~' });
    }
    return sendJson(res, 200, {
      code,
      state,
      online: getOnlineStatus(code)
    });
  }

  // SSE stream
  const streamMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{4,10})\/stream$/);
  if (req.method === 'GET' && streamMatch) {
    const code = streamMatch[1].toUpperCase();
    const state = rooms.get(code);
    if (!state) {
      return sendJson(res, 404, { error: '房间不存在' });
    }
    const playerParam = searchParams.get('player');
    const player = playerParam === 'p1' || playerParam === 'p2' ? playerParam : 'observer';

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });

    if (!roomClients.has(code)) {
      roomClients.set(code, new Set());
    }
    const client = { res, player };
    roomClients.get(code).add(client);

    // Send initial state and broadcast presence
    broadcastRoom(code);

    const pingTimer = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(pingTimer);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(pingTimer);
      const set = roomClients.get(code);
      if (set) {
        set.delete(client);
        if (set.size === 0) {
          roomClients.delete(code);
        }
      }
      broadcastRoom(code);
    });
    return;
  }

  // Atomic room action
  const actionMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{4,10})\/action$/);
  if (req.method === 'POST' && actionMatch) {
    const code = actionMatch[1].toUpperCase();
    const state = rooms.get(code);
    if (!state) {
      return sendJson(res, 404, { error: '房间不存在或已过期' });
    }
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }

    const { type, payload = {}, actor = null } = body || {};
    if (!type || typeof type !== 'string') {
      return sendJson(res, 400, { error: '缺少 action type' });
    }

    const result = applyGameAction(state, type, payload, actor);
    if (result.error) {
      return sendJson(res, 400, { error: result.error, state });
    }
    rooms.set(code, result.state);
    schedulePersistRooms();
    broadcastRoom(code);

    return sendJson(res, 200, {
      ok: true,
      meta: result.meta || null,
      state: result.state,
      online: getOnlineStatus(code)
    });
  }

  // Music search proxy
  if (req.method === 'GET' && pathname === '/api/music/search') {
    const q = (searchParams.get('q') || '').trim();
    const limit = Math.min(30, Math.max(5, Number(searchParams.get('limit') || 25)));
    if (!q) {
      return sendJson(res, 400, { error: '请输入歌名或歌手关键词' });
    }
    try {
      const tracks = await searchMusicTracks(q, limit);
      return sendJson(res, 200, {
        tracks,
        source: 'itunes-preview'
      });
    } catch (err) {
      return sendJson(res, 502, {
        error: '在线曲库暂时连接失败，请检查网络或稍后再试',
        detail: err.message
      });
    }
  }

  // Music preset proxy
  const presetMatch = pathname.match(/^\/api\/music\/preset\/([A-Za-z0-9_]+)$/);
  if (req.method === 'GET' && presetMatch) {
    const key = presetMatch[1];
    try {
      const tracks = await fetchPresetTracks(key);
      if (tracks.length === 0) {
        return sendJson(res, 502, { error: '暂未拉取到可试听歌曲，请稍后重试或换个歌单' });
      }
      return sendJson(res, 200, {
        preset: key,
        tracks,
        source: 'itunes-preview'
      });
    } catch (err) {
      return sendJson(res, 502, {
        error: '在线曲库暂时连接失败，请检查网络或稍后再试',
        detail: err.message
      });
    }
  }

  return sendJson(res, 404, { error: 'API endpoint not found' });
}

loadRoomsFromDisk();

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
      return;
    }
    serveStatic(req, res, urlObj.pathname);
  } catch (err) {
    console.error('[server] Unhandled error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: '服务器开小差了，请稍后重试' });
    }
  }
});

function shutdown() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  persistRoomsNow();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

const shouldOpenBrowser = process.argv.includes('--open');
let currentPort = PORT;
let portAttempts = 0;

function openBrowser(url) {
  if (!shouldOpenBrowser) return;
  const cmd = process.platform === 'win32'
    ? `cmd /c start "" "${url}"`
    : process.platform === 'darwin'
      ? `open "${url}"`
      : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

async function isGameServerHealthy(port) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const resp = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!resp.ok) return false;
    const data = await resp.json();
    return Boolean(data && data.ok);
  } catch {
    return false;
  }
}

function startListening(port) {
  currentPort = port;
  if (HOST) {
    server.listen(port, HOST);
  } else {
    server.listen(port);
  }
}

server.on('listening', () => {
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : currentPort;
  const url = `http://localhost:${actualPort}`;
  console.log(`🎀 甜甜双人游乐场已启动！`);
  console.log(`👉 本机访问: ${url}`);
  console.log(`⚠️ 玩游戏（联机房间 / 听词猜歌）期间请保持此窗口开启，不要关闭~`);
  openBrowser(url);
});

server.on('error', async (err) => {
  if (err && err.code === 'EADDRINUSE') {
    const alreadyRunning = await isGameServerHealthy(currentPort);
    if (alreadyRunning) {
      const url = `http://localhost:${currentPort}`;
      console.log(`🎀 甜甜双人游乐场已经在运行啦：${url}`);
      openBrowser(url);
      setTimeout(() => process.exit(0), 600);
      return;
    }
    if (portAttempts < 10) {
      portAttempts += 1;
      const nextPort = currentPort + 1;
      console.log(`⚠️ 端口 ${currentPort} 已被其他程序占用，自动尝试端口 ${nextPort}...`);
      startListening(nextPort);
      return;
    }
  }
  console.error('❌ 启动失败:', err.message);
  process.exit(1);
});

startListening(PORT);
