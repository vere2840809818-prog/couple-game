import { GAME_LIST } from './data/gameContent.js';
import { store } from './store.js';
import { esc, showToast, openModal, closeModal } from './ui/dom.js';
import { sound } from './ui/sound.js';
import { renderLobbyView } from './views/lobby.js';
import { renderWishlistView } from './views/wishlist.js';
import { renderGuessSongView, stopGuessSongAudio } from './games/guessSong.js';
import { renderSweetTalkView, stopSweetTalkTimer } from './games/sweetTalk.js';
import { renderDressUpView } from './games/dressUp.js';
import { renderDiceTruthView } from './games/diceTruth.js';

const AVATAR_OPTIONS = ['🐻', '🐰', '🐱', '🐶', '🦊', '🐼', '🍓', '🍑', '🐥', '🦁'];

let currentRoute = 'lobby';

function navigate(route) {
  if (currentRoute === 'guessSong' && route !== 'guessSong') {
    stopGuessSongAudio();
  }
  if (currentRoute === 'sweetTalk' && route !== 'sweetTalk') {
    stopSweetTalkTimer();
  }
  currentRoute = route;
  renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openRoomSettingsModal() {
  const snap = store.getSnapshot();
  const { state, mode, roomCode, myRole, online, connected } = snap;
  const { p1, p2 } = state.players;
  const partnerRole = myRole === 'p1' ? 'p2' : 'p1';
  const inviteUrl = roomCode
    ? `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomCode)}&role=${partnerRole}`
    : '';

  const card = openModal(`
    <div class="flex-between" style="margin-bottom:14px;">
      <h2 style="font-size:20px;font-weight:900;">⚙️ 联机房间 & 情侣设置</h2>
      <button class="btn-jelly btn-soft btn-sm" id="modal-close-x">✕</button>
    </div>

    <div style="background:#FFF8FA;border:2px solid var(--border);border-radius:18px;padding:14px;margin-bottom:14px;">
      <div class="flex-between" style="margin-bottom:10px;">
        <strong style="font-size:15px;">🌐 游玩模式</strong>
        <div class="flex-row">
          ${mode === 'local' ? `<span class="tag-pill" id="server-health-pill" style="background:#F4F8FF;color:#3B8ED4;">🔄 检测联机服务...</span>` : ''}
          <span class="tag-pill">${mode === 'room' ? (connected ? '🟢 异地实时同步中' : '🟡 重连中...') : '🏠 同屏共享模式'}</span>
        </div>
      </div>

      <div id="room-modal-alert" style="display:none;background:#FFF1F2;border:1.5px solid #FDA4AF;color:#BE123C;border-radius:12px;padding:8px 12px;font-size:12px;font-weight:700;margin-bottom:10px;"></div>

      ${mode === 'room' ? `
        <div style="font-size:14px;margin-bottom:10px;">
          房间号：<strong style="font-size:18px;color:#E84A86;letter-spacing:2px;">${esc(roomCode)}</strong>
          <span class="muted" style="margin-left:8px;">
            (${esc(p1.name)} ${online.p1 ? '🟢' : '⚪'} / ${esc(p2.name)} ${online.p2 ? '🟢' : '⚪'})
          </span>
        </div>
        <div class="flex-row" style="margin-bottom:10px;">
          <span style="font-size:13px;font-weight:700;">我的身份：</span>
          <button class="chip-btn ${myRole === 'p1' ? 'active' : ''}" data-set-role="p1">${esc(p1.avatar)} ${esc(p1.name)} (P1)</button>
          <button class="chip-btn ${myRole === 'p2' ? 'active' : ''}" data-set-role="p2">${esc(p2.avatar)} ${esc(p2.name)} (P2)</button>
        </div>
        <div class="flex-row" style="margin-bottom:10px;">
          <input class="cute-input" id="invite-link-input" readonly value="${esc(inviteUrl)}" style="flex:1;font-size:12px;" />
          <button class="btn-jelly btn-pink btn-sm" id="copy-invite-btn">📋 复制邀请链接</button>
        </div>
        <button class="btn-jelly btn-soft btn-sm" id="leave-room-btn">退出联机，切回本地同屏</button>
      ` : `
        <div class="flex-row" style="margin-bottom:10px;">
          <button class="btn-jelly btn-pink" id="create-room-btn" style="flex:1;">✨ 创建异地联机房间</button>
        </div>
        <div class="flex-row">
          <input id="join-room-code" class="cute-input" style="flex:1;text-transform:uppercase;" maxlength="10" placeholder="输入房间号（可加入已有房间，或留空自动生成）" />
          <select id="join-room-role" class="cute-select" style="width:auto;">
            <option value="p2">作为 P2 加入</option>
            <option value="p1">作为 P1 加入</option>
          </select>
          <button class="btn-jelly btn-blue btn-sm" id="join-room-btn">加入</button>
        </div>
      `}
    </div>

    <div style="background:#FFFBFD;border:2px solid var(--border);border-radius:18px;padding:14px;margin-bottom:14px;">
      <strong style="font-size:15px;display:block;margin-bottom:10px;">💑 情侣昵称与积分设置</strong>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;">P1 头像 & 昵称</label>
          <div class="flex-row" style="margin-top:4px;">
            <select id="p1-avatar-sel" class="cute-select" style="width:68px;">
              ${AVATAR_OPTIONS.map((a) => `<option value="${a}" ${p1.avatar === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
            <input id="p1-name-inp" class="cute-input" style="flex:1;" maxlength="12" value="${esc(p1.name)}" />
          </div>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;">P2 头像 & 昵称</label>
          <div class="flex-row" style="margin-top:4px;">
            <select id="p2-avatar-sel" class="cute-select" style="width:68px;">
              ${AVATAR_OPTIONS.map((a) => `<option value="${a}" ${p2.avatar === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
            <input id="p2-name-inp" class="cute-input" style="flex:1;" maxlength="12" value="${esc(p2.name)}" />
          </div>
        </div>
      </div>
      <div class="flex-between" style="margin-bottom:10px;">
        <label style="font-size:13px;font-weight:700;">🎁 兑换赢家特权所需积分：</label>
        <select id="target-score-sel" class="cute-select" style="width:120px;">
          ${[5, 10, 15, 20].map((v) => `<option value="${v}" ${state.targetScore === v ? 'selected' : ''}>${v} 分</option>`).join('')}
        </select>
      </div>
      <button class="btn-jelly btn-mint" id="save-profile-btn" style="width:100%;">💾 保存昵称与目标积分</button>
    </div>

    <div class="flex-between">
      <div class="flex-row">
        <span class="muted" style="font-size:12px;">手动微调积分：</span>
        <button class="btn-jelly btn-soft btn-sm" data-adj-p="p1" data-adj-d="1">${esc(p1.name)} +1</button>
        <button class="btn-jelly btn-soft btn-sm" data-adj-p="p1" data-adj-d="-1">-1</button>
        <button class="btn-jelly btn-soft btn-sm" data-adj-p="p2" data-adj-d="1">${esc(p2.name)} +1</button>
        <button class="btn-jelly btn-soft btn-sm" data-adj-p="p2" data-adj-d="-1">-1</button>
      </div>
      ${mode === 'local' ? `<button class="btn-jelly btn-soft btn-sm" id="reset-local-btn">🗑️ 重置本地存档</button>` : ''}
    </div>
  `);

  card.querySelector('#modal-close-x').onclick = () => closeModal();

  const alertEl = card.querySelector('#room-modal-alert');
  const showModalAlert = (msg) => {
    if (!alertEl) return;
    alertEl.textContent = `⚠️ ${msg}`;
    alertEl.style.display = 'block';
  };

  const healthPill = card.querySelector('#server-health-pill');
  if (healthPill && mode === 'local') {
    store.checkServerHealth().then((res) => {
      if (!document.body.contains(healthPill)) return;
      if (res.ok) {
        healthPill.textContent = res.label || '🟢 联机服务已连接';
        healthPill.style.background = '#ECFDF5';
        healthPill.style.color = '#047857';
      } else {
        healthPill.textContent = '🔴 未检测到联机服务';
        healthPill.style.background = '#FFF1F2';
        healthPill.style.color = '#BE123C';
        showModalAlert(res.reason);
      }
    });
  }

  const createBtn = card.querySelector('#create-room-btn');
  if (createBtn) {
    createBtn.onclick = async () => {
      const customCode = card.querySelector('#join-room-code')?.value.trim() || '';
      createBtn.disabled = true;
      createBtn.textContent = '创建中...';
      if (alertEl) alertEl.style.display = 'none';
      try {
        const code = await store.createRoom('p1', customCode);
        sound.playSuccess();
        showToast(`🎉 房间 ${code} 创建成功！快把邀请链接发给 TA 吧~`);
        openRoomSettingsModal();
      } catch (err) {
        createBtn.disabled = false;
        createBtn.textContent = '✨ 创建异地联机房间';
        showModalAlert(err.message);
        showToast(`⚠️ ${err.message}`);
      }
    };
  }

  const joinBtn = card.querySelector('#join-room-btn');
  if (joinBtn) {
    joinBtn.onclick = async () => {
      const code = card.querySelector('#join-room-code').value.trim();
      const role = card.querySelector('#join-room-role').value;
      if (alertEl) alertEl.style.display = 'none';
      try {
        const joined = await store.joinRoom(code, role);
        sound.playSuccess();
        showToast(`💞 成功加入房间 ${joined}！`);
        closeModal();
      } catch (err) {
        showModalAlert(err.message);
        showToast(`⚠️ ${err.message}`);
      }
    };
  }

  card.querySelectorAll('[data-set-role]').forEach((btn) => {
    btn.onclick = async () => {
      sound.playPop();
      await store.setMyRole(btn.dataset.setRole);
      openRoomSettingsModal();
    };
  });

  const copyBtn = card.querySelector('#copy-invite-btn');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(inviteUrl);
        sound.playPop();
        showToast('📋 邀请链接已复制，快发给女朋友吧~');
      } catch {
        card.querySelector('#invite-link-input').select();
        showToast('请手动复制上方框内的链接~');
      }
    };
  }

  const leaveBtn = card.querySelector('#leave-room-btn');
  if (leaveBtn) {
    leaveBtn.onclick = () => {
      sound.playPop();
      store.switchToLocal();
      showToast('已切换回本地同屏模式');
      openRoomSettingsModal();
    };
  }

  card.querySelector('#save-profile-btn').onclick = async () => {
    const res = await store.dispatch('profile:update', {
      p1Avatar: card.querySelector('#p1-avatar-sel').value,
      p1Name: card.querySelector('#p1-name-inp').value,
      p2Avatar: card.querySelector('#p2-avatar-sel').value,
      p2Name: card.querySelector('#p2-name-inp').value,
      targetScore: Number(card.querySelector('#target-score-sel').value)
    });
    if (!res.error) {
      sound.playSuccess();
      showToast('✅ 情侣信息已更新！');
      closeModal();
    }
  };

  card.querySelectorAll('[data-adj-p]').forEach((btn) => {
    btn.onclick = async () => {
      sound.playPop();
      await store.dispatch('score:adjust', {
        player: btn.dataset.adjP,
        delta: Number(btn.dataset.adjD)
      });
    };
  });

  const resetBtn = card.querySelector('#reset-local-btn');
  if (resetBtn) {
    resetBtn.onclick = () => {
      sound.playPop();
      store.resetLocalProgress();
      showToast('🔄 本地游戏存档已重置');
      closeModal();
    };
  }
}

function renderTopNav() {
  const nav = document.getElementById('top-nav');
  if (!nav) return;
  const { state, mode, roomCode, connected } = store.getSnapshot();
  const pendingCount = (state.wishes || []).filter((w) => w.status !== 'done').length;

  nav.innerHTML = `
    <button class="nav-brand" id="nav-home-btn">
      <span>🎀</span>
      <span>甜甜双人游乐场</span>
    </button>

    <div class="nav-pills">
      <button class="nav-pill ${currentRoute === 'lobby' ? 'active' : ''}" data-route="lobby">🏠 目录</button>
      ${GAME_LIST.map((g) => `
        <button class="nav-pill ${currentRoute === g.id ? 'active' : ''}" data-route="${esc(g.id)}">
          ${esc(g.emoji)} ${esc(g.title.replace('游戏', '').replace('小', ''))}
        </button>
      `).join('')}
      <button class="nav-pill ${currentRoute === 'wishlist' ? 'active' : ''}" data-route="wishlist">
        💌 心愿 (${pendingCount})
      </button>
    </div>

    <div class="nav-right">
      <button class="nav-pill" id="nav-sound-btn" title="音效开关">
        ${sound.muted ? '🔇' : '🔊'}
      </button>
      <button class="mode-badge ${mode === 'room' && connected ? 'online' : ''}" id="nav-room-btn">
        ${mode === 'room' ? `<span class="dot-live"></span> 房间 ${esc(roomCode)}` : '🏠 同屏 · 联机'}
      </button>
    </div>
  `;

  nav.querySelector('#nav-home-btn').onclick = () => {
    sound.playPop();
    navigate('lobby');
  };

  nav.querySelectorAll('[data-route]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      navigate(btn.dataset.route);
    };
  });

  nav.querySelector('#nav-sound-btn').onclick = () => {
    const muted = sound.toggleMute();
    if (!muted) sound.playPop();
    renderTopNav();
  };

  nav.querySelector('#nav-room-btn').onclick = () => {
    sound.playPop();
    openRoomSettingsModal();
  };
}

function renderApp() {
  renderTopNav();
  const main = document.getElementById('main-view');
  if (!main) return;

  switch (currentRoute) {
    case 'guessSong':
      renderGuessSongView(main, store, navigate);
      break;
    case 'sweetTalk':
      renderSweetTalkView(main, store, navigate);
      break;
    case 'dressUp':
      renderDressUpView(main, store, navigate);
      break;
    case 'diceTruth':
      renderDiceTruthView(main, store, navigate);
      break;
    case 'wishlist':
      renderWishlistView(main, store, navigate);
      break;
    case 'lobby':
    default:
      renderLobbyView(main, store, navigate, openRoomSettingsModal);
      break;
  }
}

async function bootstrap() {
  store.onError = (msg) => showToast(`⚠️ ${msg}`);
  store.subscribe(() => renderApp());
  renderApp();

  const restored = await store.restoreSessionFromUrlOrStorage();
  if (restored.joined) {
    showToast(`💞 已连接联机房间 ${restored.roomCode}（${restored.role.toUpperCase()}）`);
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }
}

bootstrap();
