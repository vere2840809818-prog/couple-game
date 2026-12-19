import { store } from '../store.js';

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

const clientCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;
let jsonpSeq = 0;

function normalizeKey(title, artist) {
  return `${String(title || '').trim().toLowerCase()}__${String(artist || '').trim().toLowerCase()}`;
}

function dedupeTracks(tracks) {
  const seen = new Set();
  const out = [];
  for (const t of tracks) {
    const key = normalizeKey(t.title, t.artist);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

function shuffleTracks(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function mapItunesItem(item) {
  if (!item || !item.previewUrl || !item.trackName) return null;
  const cover = typeof item.artworkUrl100 === 'string'
    ? item.artworkUrl100.replace('100x100bb', '300x300bb')
    : '';
  return {
    id: String(item.trackId || `${Date.now()}_${Math.random()}`),
    title: item.trackName,
    artist: item.artistName || '未知歌手',
    album: item.collectionName || '',
    cover,
    previewUrl: item.previewUrl
  };
}

function fetchItunesJsonp(term, country = 'CN', limit = 25) {
  return new Promise((resolve, reject) => {
    const cbName = `__itunes_cb_${Date.now()}_${++jsonpSeq}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
      if (script.parentNode) script.parentNode.removeChild(script);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('在线曲库请求超时'));
    }, 8000);

    window[cbName] = (data) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      const results = Array.isArray(data?.results) ? data.results : [];
      resolve(results.map(mapItunesItem).filter(Boolean));
    };

    const url = new URL('https://itunes.apple.com/search');
    url.searchParams.set('term', term);
    url.searchParams.set('country', country);
    url.searchParams.set('media', 'music');
    url.searchParams.set('entity', 'song');
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('lang', 'zh_cn');
    url.searchParams.set('callback', cbName);

    script.src = url.toString();
    script.async = true;
    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      reject(new Error('无法连接在线试听曲库'));
    };
    document.head.appendChild(script);
  });
}

async function searchJsonpWithFallback(term, limit = 25) {
  const key = `search:${term.toLowerCase()}:${limit}`;
  const cached = clientCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.tracks;
  }

  let tracks = [];
  try {
    tracks = await fetchItunesJsonp(term, 'CN', limit);
  } catch {
    tracks = [];
  }

  if (tracks.length < 5) {
    try {
      const tw = await fetchItunesJsonp(term, 'TW', limit);
      tracks = dedupeTracks([...tracks, ...tw]);
    } catch {
      // ignore fallback error
    }
  } else {
    tracks = dedupeTracks(tracks);
  }

  if (tracks.length > 0) {
    clientCache.set(key, { ts: Date.now(), tracks });
  }
  return tracks.slice(0, limit);
}

async function tryServerJson(url) {
  const resp = await fetch(url);
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    return null;
  }
  if (!resp.ok || !Array.isArray(data?.tracks)) {
    throw new Error(data?.error || '服务端曲库请求失败');
  }
  return data.tracks;
}

export async function searchOnlineSongs(query, limit = 25) {
  const q = String(query || '').trim();
  if (!q) throw new Error('请输入歌手名或歌曲关键词~');

  const transport = await store.detectTransport();
  if (transport === 'server') {
    try {
      const serverTracks = await tryServerJson(
        `/api/music/search?q=${encodeURIComponent(q)}&limit=${encodeURIComponent(String(limit))}`
      );
      if (serverTracks && serverTracks.length > 0) return serverTracks;
    } catch {
      // fall through to browser JSONP
    }
  }

  const tracks = await searchJsonpWithFallback(q, limit);
  if (tracks.length === 0) {
    throw new Error('没找到可试听的歌曲，换个关键词试试~');
  }
  return tracks;
}

export async function fetchPresetSongs(presetKey) {
  const transport = await store.detectTransport();
  if (transport === 'server') {
    try {
      const serverTracks = await tryServerJson(`/api/music/preset/${encodeURIComponent(presetKey)}`);
      if (serverTracks && serverTracks.length > 0) return serverTracks;
    } catch {
      // fall through to browser JSONP
    }
  }

  const key = `preset:${presetKey}`;
  const cached = clientCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return shuffleTracks(cached.tracks).slice(0, 25);
  }

  const terms = PRESET_QUERIES[presetKey] || PRESET_QUERIES.hot_cn;
  const results = await Promise.allSettled(
    terms.map((t) => searchJsonpWithFallback(t, 12))
  );
  const merged = [];
  for (const r of results) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) {
      merged.push(...r.value);
    }
  }
  const deduped = dedupeTracks(merged);
  if (deduped.length === 0) {
    throw new Error('暂未拉取到可试听歌曲，请检查网络或换个歌单');
  }
  clientCache.set(key, { ts: Date.now(), tracks: deduped });
  return shuffleTracks(deduped).slice(0, 25);
}
