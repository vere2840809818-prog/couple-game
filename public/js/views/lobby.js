import { GAME_LIST } from '../data/gameContent.js';
import { esc } from '../ui/dom.js';
import { sound } from '../ui/sound.js';
import { openRedeemModal } from './wishlist.js';

export function renderLobbyView(container, store, navigate, openRoomModal) {
  const { state, mode, online } = store.getSnapshot();
  const { p1, p2 } = state.players;
  const target = state.targetScore || 10;
  const p1Pct = Math.min(100, Math.round((p1.score / target) * 100));
  const p2Pct = Math.min(100, Math.round((p2.score / target) * 100));
  const pendingWishCount = (state.wishes || []).filter((w) => w.status !== 'done').length;
  const designated = state.designatedGame;
  const designatedGameMeta = designated ? GAME_LIST.find((g) => g.id === designated.gameId) : null;
  const designatedBy = designated ? state.players[designated.byPlayer] : null;

  container.innerHTML = `
    <section class="scoreboard-grid">
      <div class="player-score-card p1 ${p1.score >= target ? 'ready-redeem' : ''}">
        <div class="player-header">
          <div class="player-ident">
            <div class="avatar-circle">${esc(p1.avatar)}</div>
            <div>
              <div class="player-name">${esc(p1.name)}</div>
              <div class="player-role-tag">
                P1 ${mode === 'room' ? (online.p1 ? '· 🟢 在线' : '· ⚪ 未连线') : '· 小蓝玩家'}
              </div>
            </div>
          </div>
          <div class="score-pill">${p1.score} 分</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${p1Pct}%;"></div>
        </div>
        <div class="progress-label">
          <span>兑换目标：${p1.score} / ${target} 分</span>
          ${p1.score >= target
            ? `<button class="btn-jelly btn-amber btn-sm" data-redeem="p1">🎁 兑换特权</button>`
            : `<span>还差 ${target - p1.score} 分</span>`}
        </div>
      </div>

      <div class="vs-center">
        <div class="vs-badge">VS</div>
        <div class="muted" style="font-size:12px;font-weight:700;">满 ${target} 分<br/>兑换许愿</div>
      </div>

      <div class="player-score-card p2 ${p2.score >= target ? 'ready-redeem' : ''}">
        <div class="player-header">
          <div class="player-ident">
            <div class="avatar-circle">${esc(p2.avatar)}</div>
            <div>
              <div class="player-name">${esc(p2.name)}</div>
              <div class="player-role-tag">
                P2 ${mode === 'room' ? (online.p2 ? '· 🟢 在线' : '· ⚪ 未连线') : '· 小粉玩家'}
              </div>
            </div>
          </div>
          <div class="score-pill">${p2.score} 分</div>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${p2Pct}%;"></div>
        </div>
        <div class="progress-label">
          <span>兑换目标：${p2.score} / ${target} 分</span>
          ${p2.score >= target
            ? `<button class="btn-jelly btn-amber btn-sm" data-redeem="p2">🎁 兑换特权</button>`
            : `<span>还差 ${target - p2.score} 分</span>`}
        </div>
      </div>
    </section>

    ${designatedGameMeta ? `
      <section class="designated-banner">
        <div class="flex-row">
          <span style="font-size:28px;">👑</span>
          <div>
            <div style="font-weight:900;font-size:15px;">
              ${esc(designatedBy?.avatar || '')} ${esc(designatedBy?.name || '赢家')} 指定下一局玩：
              <span style="color:#E84A86;">${esc(designatedGameMeta.emoji)} ${esc(designatedGameMeta.title)}</span>
            </div>
            ${designated.message ? `<div class="muted">“${esc(designated.message)}”</div>` : ''}
          </div>
        </div>
        <div class="flex-row">
          <button class="btn-jelly btn-pink btn-sm" id="go-designated-btn">立即开玩 →</button>
          <button class="btn-jelly btn-soft btn-sm" id="clear-designated-btn">已完成/清除</button>
        </div>
      </section>
    ` : ''}

    <section class="directory-grid">
      ${GAME_LIST.map((g) => {
        const isDesignated = designated && designated.gameId === g.id;
        return `
          <article class="game-dir-card ${isDesignated ? 'designated' : ''}" style="background:${g.gradient};" data-game-id="${esc(g.id)}">
            ${isDesignated ? `<div class="designated-ribbon">👑 赢家指定</div>` : ''}
            <div class="game-card-top">
              <div class="game-emoji-box">${esc(g.emoji)}</div>
              <div>
                <h2 class="game-card-title">${esc(g.title)}</h2>
                <p class="game-card-sub">${esc(g.subtitle)}</p>
              </div>
            </div>
            <div class="game-card-footer">
              <span class="reward-chip">🏆 ${esc(g.badge)}</span>
              <span class="btn-jelly btn-pink btn-sm">点击进入 →</span>
            </div>
          </article>
        `;
      }).join('')}
    </section>

    <section class="lobby-footer-bar">
      <div class="quick-action-card" id="open-wishlist-card">
        <div class="flex-row">
          <span style="font-size:30px;">💌</span>
          <div>
            <div style="font-weight:900;font-size:16px;">双人心愿清单</div>
            <div class="muted">还有 <strong>${pendingWishCount}</strong> 个甜蜜心愿等待对方实现</div>
          </div>
        </div>
        <span class="btn-jelly btn-soft btn-sm">查看清单 →</span>
      </div>

      <div class="quick-action-card" id="open-room-settings-card">
        <div class="flex-row">
          <span style="font-size:30px;">${mode === 'room' ? '🌐' : '⚙️'}</span>
          <div>
            <div style="font-weight:900;font-size:16px;">
              ${mode === 'room' ? `异地联机房间：${esc(state.code)}` : '联机房间 & 情侣设置'}
            </div>
            <div class="muted">
              ${mode === 'room' ? '点此复制邀请链接 / 调整昵称或目标积分' : '开启异地双端实时同步，或修改昵称头像'}
            </div>
          </div>
        </div>
        <span class="btn-jelly btn-soft btn-sm">设置 →</span>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-redeem]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      sound.playPop();
      openRedeemModal(store, btn.dataset.redeem);
    };
  });

  const goBtn = container.querySelector('#go-designated-btn');
  if (goBtn && designatedGameMeta) {
    goBtn.onclick = () => {
      sound.playPop();
      navigate(designatedGameMeta.id);
    };
  }

  const clearBtn = container.querySelector('#clear-designated-btn');
  if (clearBtn) {
    clearBtn.onclick = async () => {
      sound.playPop();
      await store.dispatch('designated:clear');
    };
  }

  container.querySelectorAll('[data-game-id]').forEach((card) => {
    card.onclick = () => {
      sound.playPop();
      navigate(card.dataset.gameId);
    };
  });

  container.querySelector('#open-wishlist-card').onclick = () => {
    sound.playPop();
    navigate('wishlist');
  };

  container.querySelector('#open-room-settings-card').onclick = () => {
    sound.playPop();
    openRoomModal();
  };
}
