import { MUSIC_PRESETS } from '../data/gameContent.js';
import { esc, showToast } from '../ui/dom.js';
import { sound, launchConfetti } from '../ui/sound.js';

let audioEl = null;
let lastPlayedKey = '';
let isLoadingTracks = false;
let autoTriedInitial = false;
let localGuessActor = 'p1';
let fullListenActive = false;

export function stopGuessSongAudio() {
  if (audioEl) {
    audioEl.pause();
    audioEl.currentTime = 0;
  }
  lastPlayedKey = '';
  fullListenActive = false;
}

function getAudio() {
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = 'auto';
  }
  return audioEl;
}

async function loadPreset(store, presetKey) {
  if (isLoadingTracks) return;
  isLoadingTracks = true;
  try {
    showToast('🎵 正在从在线曲库加载试听歌单...');
    const resp = await fetch(`/api/music/preset/${encodeURIComponent(presetKey)}`);
    const data = await resp.json();
    if (!resp.ok || !Array.isArray(data.tracks) || data.tracks.length === 0) {
      throw new Error(data.error || '暂时未获取到试听歌曲');
    }
    stopGuessSongAudio();
    await store.dispatch('guessSong:setPlaylist', {
      presetKey,
      playlist: data.tracks
    });
    sound.playSuccess();
    showToast(`✅ 已加载 ${data.tracks.length} 首可试听歌曲！`);
  } catch (err) {
    showToast(`⚠️ ${err.message}`);
  } finally {
    isLoadingTracks = false;
  }
}

async function searchSongs(store, query) {
  if (isLoadingTracks) return;
  const q = String(query || '').trim();
  if (!q) {
    showToast('请输入歌手名或歌曲关键词~');
    return;
  }
  isLoadingTracks = true;
  try {
    showToast(`🔍 正在搜索 "${q}"...`);
    const resp = await fetch(`/api/music/search?q=${encodeURIComponent(q)}&limit=25`);
    const data = await resp.json();
    if (!resp.ok || !Array.isArray(data.tracks) || data.tracks.length === 0) {
      throw new Error(data.error || '没找到可试听的歌曲，换个关键词试试~');
    }
    stopGuessSongAudio();
    await store.dispatch('guessSong:setPlaylist', {
      presetKey: `search:${q}`,
      playlist: data.tracks
    });
    sound.playSuccess();
    showToast(`🎶 找到 ${data.tracks.length} 首可试听歌曲！`);
  } catch (err) {
    showToast(`⚠️ ${err.message}`);
  } finally {
    isLoadingTracks = false;
  }
}

export function renderGuessSongView(container, store, navigate) {
  const { state, mode, myRole } = store.getSnapshot();
  const gs = state.games.guessSong;
  const { p1, p2 } = state.players;
  const track = gs.playlist[gs.currentIndex] || null;
  const responder = mode === 'room' ? myRole : localGuessActor;

  if (gs.playlist.length === 0 && !autoTriedInitial && !isLoadingTracks) {
    autoTriedInitial = true;
    loadPreset(store, gs.presetKey || 'hot_cn');
  }

  // Sync audio playback with shared state
  const audio = getAudio();
  if (track && gs.phase === 'playing') {
    fullListenActive = false;
    const playKey = `${track.id}_${gs.playNonce}`;
    if (lastPlayedKey !== playKey) {
      lastPlayedKey = playKey;
      audio.src = track.previewUrl;
      audio.currentTime = 0;
      audio.play().catch(() => {
        showToast('💡 请点击“播放前奏”来开启浏览器声音播放');
      });
    }
  } else if (gs.phase === 'idle') {
    if (!audio.paused) audio.pause();
    lastPlayedKey = '';
    fullListenActive = false;
  }

  audio.ontimeupdate = () => {
    const snap = store.getSnapshot().state.games.guessSong;
    const bar = document.getElementById('song-progress-bar');
    const timeLabel = document.getElementById('song-time-label');
    if (bar && timeLabel) {
      const limit = fullListenActive ? (audio.duration || 30) : (snap.clipDuration || 10);
      const cur = Math.min(audio.currentTime, limit);
      const pct = limit > 0 ? Math.min(100, Math.round((cur / limit) * 100)) : 0;
      bar.style.width = `${pct}%`;
      timeLabel.textContent = `${cur.toFixed(1)}s / ${Math.round(limit)}s`;
    }
    if (snap.phase === 'playing' && !fullListenActive && audio.currentTime >= (snap.clipDuration || 10)) {
      audio.pause();
      sound.playReveal();
      store.dispatch('guessSong:reveal', { reason: 'timeout' });
    }
  };

  audio.onended = () => {
    const snap = store.getSnapshot().state.games.guessSong;
    if (snap.phase === 'playing') {
      sound.playReveal();
      store.dispatch('guessSong:reveal', { reason: 'timeout' });
    }
  };

  const isRevealed = gs.phase === 'revealed';
  const isPlaying = gs.phase === 'playing';
  const titleChars = track ? [...track.title.replace(/\s+/g, '')].length : 0;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-wrap">
        <button class="btn-jelly btn-soft btn-sm" id="gs-back-btn">← 返回目录</button>
        <h1 class="page-title">🎵 听词猜歌游戏</h1>
      </div>
      <div class="flex-row">
        <span class="tag-pill">${esc(p1.avatar)} ${esc(p1.name)}: ${p1.score}分</span>
        <span class="tag-pill">${esc(p2.avatar)} ${esc(p2.name)}: ${p2.score}分</span>
      </div>
    </div>

    <div class="cute-card" style="margin-bottom:16px;">
      <div class="flex-between" style="margin-bottom:10px;">
        <strong style="font-size:15px;">🎼 选择在线试听歌单 / 搜歌手</strong>
        <div class="flex-row">
          <span class="muted" style="font-weight:700;">前奏时长：</span>
          ${[5, 10, 15, 30].map((sec) => `
            <button class="chip-btn ${gs.clipDuration === sec ? 'active' : ''}" data-clip="${sec}">${sec}秒</button>
          `).join('')}
        </div>
      </div>

      <div class="pill-tabs" style="margin-bottom:12px;">
        ${MUSIC_PRESETS.map((p) => `
          <button class="chip-btn ${gs.presetKey === p.key ? 'active' : ''}" data-preset="${esc(p.key)}" title="${esc(p.desc)}">
            ${esc(p.emoji)} ${esc(p.label)}
          </button>
        `).join('')}
      </div>

      <div class="flex-row">
        <input id="music-search-input" class="cute-input" style="flex:1;min-width:180px;" placeholder="搜任意华语/欧美歌手或歌名，例如：告五人、林宥嘉、七里香..." />
        <button class="btn-jelly btn-pink" id="music-search-btn">🔍 搜索曲库</button>
      </div>
    </div>

    ${!track ? `
      <div class="cute-card" style="text-align:center;padding:42px 20px;">
        <div style="font-size:46px;margin-bottom:10px;">🎧</div>
        <div style="font-weight:800;font-size:16px;margin-bottom:12px;">点击上方任意歌单或搜索歌手，即可拉取在线 30 秒高清试听前奏！</div>
        <button class="btn-jelly btn-pink btn-lg" id="retry-preset-btn">🔥 加载华语热歌榜</button>
      </div>
    ` : `
      <div class="cute-card">
        <div class="flex-between">
          <span class="tag-pill">第 ${gs.currentIndex + 1} / ${gs.playlist.length} 首</span>
          <div class="flex-row">
            <div class="eq-bars ${isPlaying ? 'active' : ''}">
              <span></span><span></span><span></span><span></span>
            </div>
            <span class="muted" style="font-weight:700;">
              ${isPlaying ? '正在播放前奏，快抢答！' : (isRevealed ? '本曲已揭晓~' : '准备好了就点播放前奏')}
            </span>
          </div>
        </div>

        <div class="vinyl-stage">
          <div class="vinyl-wrap">
            <div class="vinyl-disc ${isPlaying ? 'spinning' : ''}">
              <img class="vinyl-cover ${isRevealed ? '' : 'blurred'}" src="${esc(track.cover || '')}" alt="封面" />
            </div>
            <div style="width:100%;">
              <div class="progress-track">
                <div class="progress-fill" id="song-progress-bar" style="width:0%;"></div>
              </div>
              <div class="flex-between" style="margin-top:4px;font-size:12px;color:#8A6F7D;font-weight:700;">
                <span id="song-time-label">0.0s / ${gs.clipDuration}s</span>
                <span>在线试听片段</span>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;">
            ${isRevealed ? `
              <div style="background:#FFF3F7;border:2px solid #FFB3C8;border-radius:20px;padding:16px;">
                <div class="muted" style="font-weight:800;margin-bottom:4px;">🎉 歌名揭晓</div>
                <div style="font-size:24px;font-weight:900;color:#E84A86;">《${esc(track.title)}》</div>
                <div style="font-size:15px;font-weight:700;margin-top:4px;">🎤 歌手：${esc(track.artist)}</div>
                ${gs.roundWinner ? `
                  <div style="margin-top:8px;font-weight:800;color:#059669;">
                    🏆 ${esc(state.players[gs.roundWinner]?.avatar)} ${esc(state.players[gs.roundWinner]?.name)} 抢答成功 +1 分！
                  </div>
                ` : ''}
              </div>
            ` : `
              <div style="background:#FFF9FB;border:2px dashed #F4C2D2;border-radius:20px;padding:16px;">
                <div style="font-size:18px;font-weight:900;">🤫 正在盲猜中……</div>
                <div class="muted" style="margin-top:4px;">
                  播放完 ${gs.clipDuration} 秒会自动停止并公布歌名，你们也可以提前输入答案或直接跳过~
                </div>
                ${gs.hintLevel >= 1 ? `<div style="margin-top:8px;font-weight:800;color:#E84A86;">💡 提示1（歌手）：${esc(track.artist)}</div>` : ''}
                ${gs.hintLevel >= 2 ? `<div style="margin-top:4px;font-weight:800;color:#4FA3E3;">💡 提示2（字数）：歌名共 ${titleChars} 个字</div>` : ''}
              </div>
            `}

            <div class="flex-row">
              ${!isRevealed ? `
                <button class="btn-jelly btn-pink btn-lg" id="play-clip-btn">
                  ${isPlaying ? '🔁 重播前奏' : '▶️ 播放前奏'}
                </button>
                <button class="btn-jelly btn-soft" id="hint-btn">💡 提示 (${gs.hintLevel}/2)</button>
                <button class="btn-jelly btn-amber" id="reveal-btn">👀 揭晓歌名</button>
              ` : `
                <button class="btn-jelly btn-blue" id="listen-full-btn">🎧 听完整试听</button>
              `}
              <button class="btn-jelly btn-mint btn-lg" id="next-song-btn">⏭️ 下一首</button>
            </div>

            ${!isRevealed ? `
              <div style="background:#FFFFFF;border:2px solid var(--border);border-radius:18px;padding:12px;">
                <div class="flex-between" style="margin-bottom:8px;">
                  <span style="font-size:13px;font-weight:800;">✍️ 输入歌名抢答：</span>
                  ${mode === 'local' ? `
                    <div class="flex-row">
                      <button class="chip-btn ${responder === 'p1' ? 'active' : ''}" data-responder="p1">${esc(p1.avatar)} ${esc(p1.name)}</button>
                      <button class="chip-btn ${responder === 'p2' ? 'active' : ''}" data-responder="p2">${esc(p2.avatar)} ${esc(p2.name)}</button>
                    </div>
                  ` : `<span class="tag-pill">当前身份：${esc(state.players[myRole]?.avatar)} ${esc(state.players[myRole]?.name)}</span>`}
                </div>
                <div class="flex-row">
                  <input id="song-guess-input" class="cute-input" style="flex:1;" placeholder="输入歌名（自动忽略括号和标点）..." />
                  <button class="btn-jelly btn-pink" id="submit-guess-btn">提交答案</button>
                </div>
                ${gs.lastGuess && !gs.lastGuess.matched ? `
                  <div class="muted" style="color:#E11D48;margin-top:6px;font-weight:700;">
                    ❌ ${esc(state.players[gs.lastGuess.player]?.name)} 猜了 “${esc(gs.lastGuess.text)}” — 差一点点，再听听看！
                  </div>
                ` : ''}
              </div>
            ` : ''}

            <div class="flex-between" style="padding-top:4px;">
              <span class="muted">🎙️ 连麦口头抢答可直接手动加分：</span>
              <div class="flex-row">
                <button class="btn-jelly btn-blue btn-sm" id="award-p1-btn" ${gs.roundWinner ? 'disabled' : ''}>+1给 ${esc(p1.name)}</button>
                <button class="btn-jelly btn-pink btn-sm" id="award-p2-btn" ${gs.roundWinner ? 'disabled' : ''}>+1给 ${esc(p2.name)}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `}
  `;

  container.querySelector('#gs-back-btn').onclick = () => {
    stopGuessSongAudio();
    sound.playPop();
    navigate('lobby');
  };

  container.querySelectorAll('[data-clip]').forEach((btn) => {
    btn.onclick = async () => {
      sound.playPop();
      await store.dispatch('guessSong:setClipDuration', { clipDuration: Number(btn.dataset.clip) });
    };
  });

  container.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      loadPreset(store, btn.dataset.preset);
    };
  });

  const searchBtn = container.querySelector('#music-search-btn');
  const searchInput = container.querySelector('#music-search-input');
  searchBtn.onclick = () => {
    sound.playPop();
    searchSongs(store, searchInput.value);
  };
  searchInput.onkeydown = (e) => {
    if (e.key === 'Enter') searchBtn.click();
  };

  const retryBtn = container.querySelector('#retry-preset-btn');
  if (retryBtn) {
    retryBtn.onclick = () => loadPreset(store, 'hot_cn');
  }

  const playBtn = container.querySelector('#play-clip-btn');
  if (playBtn && track) {
    playBtn.onclick = async () => {
      fullListenActive = false;
      const a = getAudio();
      a.src = track.previewUrl;
      a.currentTime = 0;
      a.play().catch(() => {});
      await store.dispatch('guessSong:startPlay');
      lastPlayedKey = `${track.id}_${store.getSnapshot().state.games.guessSong.playNonce}`;
    };
  }

  const hintBtn = container.querySelector('#hint-btn');
  if (hintBtn) {
    hintBtn.onclick = async () => {
      sound.playPop();
      await store.dispatch('guessSong:hint');
    };
  }

  const revealBtn = container.querySelector('#reveal-btn');
  if (revealBtn) {
    revealBtn.onclick = async () => {
      getAudio().pause();
      sound.playReveal();
      await store.dispatch('guessSong:reveal', { reason: 'manual' });
    };
  }

  const listenFullBtn = container.querySelector('#listen-full-btn');
  if (listenFullBtn && track) {
    listenFullBtn.onclick = () => {
      fullListenActive = true;
      const a = getAudio();
      if (!a.src || a.src !== track.previewUrl) a.src = track.previewUrl;
      a.play().catch(() => {});
      showToast('🎶 正在播放完整 30 秒试听片段~');
    };
  }

  const nextBtn = container.querySelector('#next-song-btn');
  if (nextBtn) {
    nextBtn.onclick = async () => {
      stopGuessSongAudio();
      sound.playPop();
      await store.dispatch('guessSong:next');
    };
  }

  container.querySelectorAll('[data-responder]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      localGuessActor = btn.dataset.responder;
      renderGuessSongView(container, store, navigate);
    };
  });

  const guessSubmitBtn = container.querySelector('#submit-guess-btn');
  const guessInput = container.querySelector('#song-guess-input');
  if (guessSubmitBtn && guessInput) {
    guessSubmitBtn.onclick = async () => {
      const res = await store.dispatch('guessSong:guess', {
        player: responder,
        guess: guessInput.value
      });
      if (!res.error && res.meta?.matched) {
        getAudio().pause();
        sound.playSuccess();
        launchConfetti();
        showToast(`🎉 答对啦！${state.players[responder]?.name} +1 分！`);
      } else if (!res.error) {
        sound.playPop();
      }
    };
    guessInput.onkeydown = (e) => {
      if (e.key === 'Enter') guessSubmitBtn.click();
    };
  }

  const p1Award = container.querySelector('#award-p1-btn');
  const p2Award = container.querySelector('#award-p2-btn');
  if (p1Award) {
    p1Award.onclick = async () => {
      getAudio().pause();
      sound.playSuccess();
      launchConfetti();
      await store.dispatch('guessSong:awardPoint', { player: 'p1' });
    };
  }
  if (p2Award) {
    p2Award.onclick = async () => {
      getAudio().pause();
      sound.playSuccess();
      launchConfetti();
      await store.dispatch('guessSong:awardPoint', { player: 'p2' });
    };
  }
}
