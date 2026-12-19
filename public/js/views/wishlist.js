import { GAME_LIST, WISH_TAGS } from '../data/gameContent.js';
import { esc, showToast, openModal, closeModal, formatTime } from '../ui/dom.js';
import { sound, launchConfetti } from '../ui/sound.js';

let activeTab = 'pending';

export function openRedeemModal(store, playerId, onDone) {
  const { state } = store.getSnapshot();
  const player = state.players[playerId];
  const partner = state.players[playerId === 'p1' ? 'p2' : 'p1'];
  const cost = state.targetScore || 10;

  if (!player || player.score < cost) {
    showToast(`${player?.name || '玩家'} 需要攒满 ${cost} 分才能兑换赢家特权哦~`);
    return;
  }

  const card = openModal(`
    <div class="flex-between" style="margin-bottom:14px;">
      <h2 style="font-size:20px;font-weight:900;">🎁 兑换赢家特权</h2>
      <button class="btn-jelly btn-soft btn-sm" id="redeem-close-btn">✕</button>
    </div>
    <p class="muted" style="margin-bottom:14px;">
      太棒啦！<strong>${esc(player.avatar)} ${esc(player.name)}</strong> 将消耗 <strong>${cost} 分</strong>（当前 ${player.score} 分），同时获得以下两项特权：
    </p>
    <div style="display:flex;flex-direction:column;gap:12px;">
      <div>
        <label style="font-size:13px;font-weight:800;display:block;margin-bottom:6px;">1️⃣ 指定下一局玩什么游戏</label>
        <select id="redeem-game" class="cute-select">
          ${GAME_LIST.map((g) => `<option value="${esc(g.id)}">${esc(g.emoji)} ${esc(g.title)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:13px;font-weight:800;display:block;margin-bottom:6px;">给对方留一句话（可选）</label>
        <input id="redeem-msg" class="cute-input" maxlength="60" placeholder="比如：这局必须听我指挥，不许耍赖~" />
      </div>
      <div>
        <label style="font-size:13px;font-weight:800;display:block;margin-bottom:6px;">2️⃣ 向 ${esc(partner.avatar)} ${esc(partner.name)} 许下一个心愿</label>
        <input id="redeem-wish-title" class="cute-input" maxlength="60" placeholder="例如：下次见面亲亲十秒 / 今晚连麦哄睡" />
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">心愿标签</label>
          <select id="redeem-wish-tag" class="cute-select">
            ${WISH_TAGS.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">心愿备注（可选）</label>
          <input id="redeem-wish-note" class="cute-input" maxlength="100" placeholder="补充细节..." />
        </div>
      </div>
      <button class="btn-jelly btn-amber btn-lg" id="redeem-submit-btn" style="margin-top:6px;">
        ✨ 确认花费 ${cost} 分兑换！
      </button>
    </div>
  `);

  card.querySelector('#redeem-close-btn').onclick = () => closeModal();
  card.querySelector('#redeem-submit-btn').onclick = async () => {
    const gameId = card.querySelector('#redeem-game').value;
    const message = card.querySelector('#redeem-msg').value.trim();
    const wishTitle = card.querySelector('#redeem-wish-title').value.trim();
    const wishTag = card.querySelector('#redeem-wish-tag').value;
    const wishNote = card.querySelector('#redeem-wish-note').value.trim();

    if (!wishTitle) {
      showToast('写一个心愿再兑换吧，千万别客气~');
      return;
    }

    const res = await store.dispatch('reward:redeem', {
      player: playerId,
      gameId,
      message,
      wishTitle,
      wishTag,
      wishNote
    });
    if (!res.error) {
      sound.playSuccess();
      launchConfetti();
      closeModal();
      showToast(`🎉 兑换成功！已指定下一局游戏并写入心愿清单~`);
      if (onDone) onDone();
    }
  };
}

export function renderWishlistView(container, store, navigate) {
  const { state, mode, myRole } = store.getSnapshot();
  const wishes = state.wishes || [];
  const pendingWishes = wishes.filter((w) => w.status !== 'done');
  const doneWishes = wishes.filter((w) => w.status === 'done');
  const shown = activeTab === 'pending' ? pendingWishes : doneWishes;
  const defaultFrom = mode === 'room' ? myRole : 'p1';

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-wrap">
        <button class="btn-jelly btn-soft btn-sm" id="wish-back-btn">← 返回目录</button>
        <h1 class="page-title">💌 双人心愿清单</h1>
      </div>
      <div class="pill-tabs">
        <button class="chip-btn ${activeTab === 'pending' ? 'active' : ''}" data-tab="pending">
          待实现 (${pendingWishes.length})
        </button>
        <button class="chip-btn ${activeTab === 'done' ? 'active' : ''}" data-tab="done">
          已实现 ✨ (${doneWishes.length})
        </button>
      </div>
    </div>

    <div class="cute-card" style="margin-bottom:18px;">
      <div class="flex-between" style="margin-bottom:10px;">
        <h3 style="font-size:16px;font-weight:900;">🌟 手动添加一个小愿望</h3>
        <span class="muted">也可以赢够积分后在首页免费兑换特权~</span>
      </div>
      <div style="display:grid;grid-template-columns:1.6fr 1fr 0.9fr auto;gap:10px;align-items:center;" class="wish-form-row">
        <input id="new-wish-title" class="cute-input" maxlength="60" placeholder="写下想让 TA 实现的心愿..." />
        <select id="new-wish-from" class="cute-select">
          <option value="p1" ${defaultFrom === 'p1' ? 'selected' : ''}>${esc(state.players.p1.avatar)} ${esc(state.players.p1.name)} 许愿</option>
          <option value="p2" ${defaultFrom === 'p2' ? 'selected' : ''}>${esc(state.players.p2.avatar)} ${esc(state.players.p2.name)} 许愿</option>
        </select>
        <select id="new-wish-tag" class="cute-select">
          ${WISH_TAGS.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
        </select>
        <button class="btn-jelly btn-pink" id="add-wish-btn">放入清单</button>
      </div>
      <input id="new-wish-note" class="cute-input" maxlength="120" style="margin-top:8px;" placeholder="备注（可选）：地点、约定时间或小要求..." />
    </div>

    ${shown.length === 0 ? `
      <div class="cute-card" style="text-align:center;padding:42px 20px;">
        <div style="font-size:44px;margin-bottom:8px;">${activeTab === 'pending' ? '🫧' : '🏆'}</div>
        <div style="font-weight:800;font-size:16px;">
          ${activeTab === 'pending' ? '还没有待实现的心愿，快去玩游戏攒积分许愿吧~' : '还没有已实现的心愿，完成第一个后记得点亮它！'}
        </div>
      </div>
    ` : `
      <div class="wish-grid">
        ${shown.map((w) => {
          const from = state.players[w.fromPlayer] || state.players.p1;
          const to = state.players[w.toPlayer] || state.players.p2;
          const isDone = w.status === 'done';
          return `
            <div class="wish-card ${isDone ? 'done' : ''}">
              <div>
                <div class="flex-between" style="margin-bottom:8px;">
                  <span class="tag-pill">${esc(w.tag || '甜蜜心愿')}</span>
                  <span class="muted" style="font-size:11px;">${formatTime(w.createdAt)}</span>
                </div>
                <div style="font-size:16px;font-weight:900;margin-bottom:6px;">
                  ${isDone ? '✅ ' : '🎀 '}${esc(w.title)}
                </div>
                ${w.note ? `<p class="muted" style="margin-bottom:8px;">${esc(w.note)}</p>` : ''}
                <div style="font-size:12px;font-weight:700;color:#6E5563;">
                  许愿：${esc(from.avatar)} ${esc(from.name)} → 实现：${esc(to.avatar)} ${esc(to.name)}
                </div>
                ${isDone && w.doneAt ? `<div style="font-size:11px;color:#059669;font-weight:700;margin-top:4px;">实现于 ${formatTime(w.doneAt)}</div>` : ''}
              </div>
              <div class="flex-between" style="margin-top:10px;padding-top:10px;border-top:1.5px dashed #F4DAE4;">
                <button class="btn-jelly btn-sm ${isDone ? 'btn-soft' : 'btn-mint'}" data-toggle-wish="${esc(w.id)}">
                  ${isDone ? '↩️ 放回待实现' : '✨ 标记已实现'}
                </button>
                <button class="btn-jelly btn-soft btn-sm" data-del-wish="${esc(w.id)}">🗑️</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;

  container.querySelector('#wish-back-btn').onclick = () => {
    sound.playPop();
    navigate('lobby');
  };

  container.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      activeTab = btn.dataset.tab;
      renderWishlistView(container, store, navigate);
    };
  });

  container.querySelector('#add-wish-btn').onclick = async () => {
    const title = container.querySelector('#new-wish-title').value.trim();
    const fromPlayer = container.querySelector('#new-wish-from').value;
    const tag = container.querySelector('#new-wish-tag').value;
    const note = container.querySelector('#new-wish-note').value.trim();
    if (!title) {
      showToast('先写下心愿内容哦~');
      return;
    }
    const res = await store.dispatch('wish:add', { title, fromPlayer, tag, note });
    if (!res.error) {
      sound.playSuccess();
      activeTab = 'pending';
      showToast('💌 已放进心愿清单！');
    }
  };

  container.querySelectorAll('[data-toggle-wish]').forEach((btn) => {
    btn.onclick = async () => {
      const res = await store.dispatch('wish:toggleDone', { wishId: btn.dataset.toggleWish });
      if (!res.error && res.meta?.wishCompleted) {
        sound.playWishDone();
        launchConfetti();
        showToast('🥳 恭喜实现一个甜蜜心愿！');
      } else {
        sound.playPop();
      }
    };
  });

  container.querySelectorAll('[data-del-wish]').forEach((btn) => {
    btn.onclick = async () => {
      sound.playPop();
      await store.dispatch('wish:delete', { wishId: btn.dataset.delWish });
    };
  });
}
