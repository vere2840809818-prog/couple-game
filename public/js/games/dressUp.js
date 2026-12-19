import { DRESSUP_CATALOG, RATING_TAGS } from '../data/gameContent.js';
import { createDefaultOutfit } from '../shared/gameLogic.js';
import { esc, showToast, openModal, closeModal, formatTime } from '../ui/dom.js';
import { renderChibiSvg } from '../ui/avatarSvg.js';
import { sound, launchConfetti } from '../ui/sound.js';

const WARDROBE_TABS = [
  { key: 'look', label: '肤色/发型', emoji: '💇' },
  { key: 'expression', label: '表情', emoji: '😊' },
  { key: 'top', label: '上衣/裙', emoji: '👕' },
  { key: 'bottom', label: '下装', emoji: '👖' },
  { key: 'shoes', label: '鞋子', emoji: '👟' },
  { key: 'accessory', label: '配饰', emoji: '🎀' },
  { key: 'scene', label: '道具/背景', emoji: '🧋' }
];

let activeTab = 'top';
let localStylist = 'p1';
let draftOutfits = {
  p1: null,
  p2: null
};
let selectedTagDraft = {
  p1: RATING_TAGS[0],
  p2: RATING_TAGS[0]
};

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)].id;
}

function makeRandomOutfit() {
  return {
    skin: randomPick(DRESSUP_CATALOG.skin),
    hairColor: randomPick(DRESSUP_CATALOG.hairColor),
    hair: randomPick(DRESSUP_CATALOG.hair),
    expression: randomPick(DRESSUP_CATALOG.expression),
    top: randomPick(DRESSUP_CATALOG.top),
    bottom: randomPick(DRESSUP_CATALOG.bottom),
    shoes: randomPick(DRESSUP_CATALOG.shoes),
    accessory: randomPick(DRESSUP_CATALOG.accessory),
    prop: randomPick(DRESSUP_CATALOG.prop),
    background: randomPick(DRESSUP_CATALOG.background)
  };
}

function openAlbumModal(state) {
  const album = state.games.dressUp.album || [];
  const { p1, p2 } = state.players;
  const card = openModal(`
    <div class="flex-between" style="margin-bottom:14px;">
      <h2 style="font-size:20px;font-weight:900;">📸 情侣穿搭回忆相册</h2>
      <button class="btn-jelly btn-soft btn-sm" id="album-close-btn">✕</button>
    </div>
    ${album.length === 0 ? `
      <div style="text-align:center;padding:30px 10px;" class="muted">
        还没有收藏的穿搭，完成一轮走秀评分后会自动收录到这里哦~
      </div>
    ` : `
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${album.map((entry) => `
          <div style="background:#FFF8FA;border:2px solid var(--border);border-radius:18px;padding:12px;">
            <div class="flex-between" style="margin-bottom:8px;">
              <span class="tag-pill">🎨 ${esc(entry.themeTitle)}</span>
              <span class="muted" style="font-size:11px;">${formatTime(entry.at)}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div style="text-align:center;">
                ${renderChibiSvg(entry.outfits.p1, 130)}
                <div style="font-size:12px;font-weight:800;margin-top:4px;">${esc(p1.name)} 搭配 · ⭐${entry.ratings?.p1?.stars || '-'}</div>
              </div>
              <div style="text-align:center;">
                ${renderChibiSvg(entry.outfits.p2, 130)}
                <div style="font-size:12px;font-weight:800;margin-top:4px;">${esc(p2.name)} 搭配 · ⭐${entry.ratings?.p2?.stars || '-'}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `}
  `);
  card.querySelector('#album-close-btn').onclick = () => closeModal();
}

function renderWardrobePanel(outfit) {
  if (activeTab === 'look') {
    return `
      <div style="margin-bottom:12px;">
        <div style="font-size:13px;font-weight:800;margin-bottom:6px;">肤色</div>
        <div class="flex-row">
          ${DRESSUP_CATALOG.skin.map((s) => `
            <button class="wardrobe-item ${outfit.skin === s.id ? 'active' : ''}" style="min-width:74px;" data-pick-cat="skin" data-pick-id="${esc(s.id)}">
              <span class="color-swatch" style="background:${s.color};"></span>
              <span>${esc(s.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <div style="font-size:13px;font-weight:800;margin-bottom:6px;">发色</div>
        <div class="flex-row">
          ${DRESSUP_CATALOG.hairColor.map((hc) => `
            <button class="wardrobe-item ${outfit.hairColor === hc.id ? 'active' : ''}" style="min-width:74px;" data-pick-cat="hairColor" data-pick-id="${esc(hc.id)}">
              <span class="color-swatch" style="background:${hc.color};"></span>
              <span>${esc(hc.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div>
        <div style="font-size:13px;font-weight:800;margin-bottom:6px;">发型</div>
        <div class="wardrobe-grid">
          ${DRESSUP_CATALOG.hair.map((item) => `
            <button class="wardrobe-item ${outfit.hair === item.id ? 'active' : ''}" data-pick-cat="hair" data-pick-id="${esc(item.id)}">
              <span style="font-size:22px;">${esc(item.emoji)}</span>
              <span>${esc(item.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (activeTab === 'scene') {
    return `
      <div style="margin-bottom:14px;">
        <div style="font-size:13px;font-weight:800;margin-bottom:6px;">手持道具</div>
        <div class="wardrobe-grid">
          ${DRESSUP_CATALOG.prop.map((item) => `
            <button class="wardrobe-item ${outfit.prop === item.id ? 'active' : ''}" data-pick-cat="prop" data-pick-id="${esc(item.id)}">
              <span style="font-size:22px;">${esc(item.emoji)}</span>
              <span>${esc(item.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div>
        <div style="font-size:13px;font-weight:800;margin-bottom:6px;">打卡背景</div>
        <div class="wardrobe-grid">
          ${DRESSUP_CATALOG.background.map((item) => `
            <button class="wardrobe-item ${outfit.background === item.id ? 'active' : ''}" data-pick-cat="background" data-pick-id="${esc(item.id)}">
              <span style="font-size:22px;">${esc(item.emoji)}</span>
              <span>${esc(item.label)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  const list = DRESSUP_CATALOG[activeTab] || [];
  return `
    <div class="wardrobe-grid">
      ${list.map((item) => `
        <button class="wardrobe-item ${outfit[activeTab] === item.id ? 'active' : ''}" data-pick-cat="${esc(activeTab)}" data-pick-id="${esc(item.id)}">
          <span style="font-size:22px;">${esc(item.emoji || '✨')}</span>
          <span>${esc(item.label)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

export function renderDressUpView(container, store, navigate) {
  const { state, mode, myRole } = store.getSnapshot();
  const du = state.games.dressUp;
  const { p1, p2 } = state.players;
  const stylist = mode === 'room' ? myRole : localStylist;
  const targetPartner = state.players[stylist === 'p1' ? 'p2' : 'p1'];
  const activeStylistPlayer = state.players[stylist];

  if (du.phase !== 'dressing') {
    draftOutfits = { p1: null, p2: null };
  }

  const currentOutfit =
    draftOutfits[stylist] || du.outfits[stylist] || createDefaultOutfit(stylist);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-wrap">
        <button class="btn-jelly btn-soft btn-sm" id="du-back-btn">← 返回目录</button>
        <h1 class="page-title">👗 变装小游戏</h1>
      </div>
      <div class="flex-row">
        <button class="btn-jelly btn-soft btn-sm" id="du-album-btn">📸 穿搭相册 (${(du.album || []).length})</button>
        <span class="tag-pill">${esc(p1.avatar)} ${esc(p1.name)}: ${p1.score}分</span>
        <span class="tag-pill">${esc(p2.avatar)} ${esc(p2.name)}: ${p2.score}分</span>
      </div>
    </div>

    ${du.phase === 'theme' ? `
      <div class="cute-card" style="text-align:center;padding:30px 20px;">
        <div style="font-size:44px;margin-bottom:8px;">🎀✨</div>
        <div class="tag-pill" style="margin-bottom:10px;">${esc(du.theme?.tag || '穿搭主题')}</div>
        <h2 style="font-size:26px;font-weight:900;color:#E84A86;margin-bottom:6px;">
          本轮主题：${esc(du.theme?.title || '草莓周末约会')}
        </h2>
        <p class="muted" style="max-width:460px;margin:0 auto 20px;">
          ${esc(du.theme?.desc || '按照主题互相给对方搭配一套 Q 版穿搭吧！')}
        </p>

        <div class="flex-row" style="justify-content:center;margin-bottom:18px;">
          <button class="btn-jelly btn-soft" id="du-draw-theme-btn">🎲 换一个随机主题</button>
          <button class="btn-jelly btn-pink btn-lg" id="du-start-dressing-btn">👗 开始给对方搭配！</button>
        </div>

        <div class="flex-row" style="justify-content:center;max-width:440px;margin:0 auto;">
          <input id="du-custom-theme" class="cute-input" style="flex:1;" maxlength="24" placeholder="或者自己写主题（如：见家长穿搭）..." />
          <button class="btn-jelly btn-blue btn-sm" id="du-use-custom-theme">使用主题</button>
        </div>
      </div>
    ` : ''}

    ${du.phase === 'dressing' ? `
      <div class="cute-card" style="margin-bottom:16px;">
        <div class="flex-between">
          <div>
            <span class="tag-pill">🎨 主题：${esc(du.theme?.title)}</span>
            <span style="font-weight:900;margin-left:8px;">
              ${esc(activeStylistPlayer.avatar)} ${esc(activeStylistPlayer.name)} 正在为
              <span style="color:#E84A86;">${esc(targetPartner.avatar)} ${esc(targetPartner.name)}</span> 搭配
            </span>
          </div>
          ${mode === 'local' ? `
            <div class="flex-row">
              <button class="chip-btn ${localStylist === 'p1' ? 'active' : ''}" data-switch-stylist="p1">
                ${esc(p1.avatar)} ${esc(p1.name)} 搭配 ${du.locked.p1 ? '✅' : ''}
              </button>
              <button class="chip-btn ${localStylist === 'p2' ? 'active' : ''}" data-switch-stylist="p2">
                ${esc(p2.avatar)} ${esc(p2.name)} 搭配 ${du.locked.p2 ? '✅' : ''}
              </button>
            </div>
          ` : `
            <div class="flex-row">
              <span class="tag-pill">${du.locked.p1 ? '✅' : '⏳'} ${esc(p1.name)}</span>
              <span class="tag-pill">${du.locked.p2 ? '✅' : '⏳'} ${esc(p2.name)}</span>
            </div>
          `}
        </div>
      </div>

      ${du.locked[stylist] ? `
        <div class="cute-card" style="text-align:center;padding:36px 20px;">
          <div style="font-size:44px;margin-bottom:8px;">🤫✨</div>
          <h2 style="font-size:20px;font-weight:900;margin-bottom:8px;">你的神仙搭配已锁定保密！</h2>
          <p class="muted" style="margin-bottom:16px;">
            ${mode === 'room' ? '等待对方点击「搭配完成锁定」后，两人造型将一起同台揭晓~' : '请点击上方切换按钮，让另一位玩家完成搭配！'}
          </p>
          ${mode === 'local' ? `
            <button class="btn-jelly btn-pink" id="du-switch-other-btn">
              👉 切换到 ${esc(targetPartner.avatar)} ${esc(targetPartner.name)} 搭配
            </button>
          ` : ''}
        </div>
      ` : `
        <div class="dressup-workspace">
          <div class="chibi-preview-box">
            <div class="chibi-svg-wrap" id="du-preview-svg">
              ${renderChibiSvg(currentOutfit, 240)}
            </div>
            <div class="flex-row" style="width:100%;">
              <button class="btn-jelly btn-soft btn-sm" id="du-random-outfit" style="flex:1;">🎲 随机灵感</button>
              <button class="btn-jelly btn-pink" id="du-lock-outfit" style="flex:1.4;">✨ 搭配完成锁定</button>
            </div>
          </div>

          <div class="cute-card">
            <div class="pill-tabs" style="margin-bottom:14px;">
              ${WARDROBE_TABS.map((t) => `
                <button class="chip-btn ${activeTab === t.key ? 'active' : ''}" data-wardrobe-tab="${esc(t.key)}">
                  ${esc(t.emoji)} ${esc(t.label)}
                </button>
              `).join('')}
            </div>
            <div id="du-wardrobe-body">
              ${renderWardrobePanel(currentOutfit)}
            </div>
          </div>
        </div>
      `}
    ` : ''}

    ${du.phase === 'reveal' ? `
      <div class="cute-card" style="margin-bottom:16px;text-align:center;">
        <span class="tag-pill">🌟 走秀大揭晓 · 主题：${esc(du.theme?.title)}</span>
        ${du.roundWinner ? `
          <h2 style="font-size:22px;font-weight:900;color:#E84A86;margin-top:8px;">
            ${du.roundWinner === 'tie'
              ? '💞 审美心有灵犀平局！双方各 +1 分！'
              : `🏆 ${esc(state.players[du.roundWinner]?.avatar)} ${esc(state.players[du.roundWinner]?.name)} 设计的造型胜出，+2 分！`}
          </h2>
          <button class="btn-jelly btn-pink" id="du-new-round-btn" style="margin-top:12px;">🎲 抽取新主题再来一局</button>
        ` : `
          <p class="muted" style="margin-top:6px;">双方造型已亮出！互相给对方的搭配打分（1~5颗星）后自动结算积分~</p>
        `}
      </div>

      <div class="runway-grid">
        ${['p1', 'p2'].map((sKey) => {
          const designer = state.players[sKey];
          const model = state.players[sKey === 'p1' ? 'p2' : 'p1'];
          const rated = du.ratings[sKey];
          return `
            <div class="cute-card" style="text-align:center;">
              <div style="font-weight:900;font-size:16px;margin-bottom:8px;">
                ${esc(designer.avatar)} ${esc(designer.name)} 为 ${esc(model.avatar)} ${esc(model.name)} 打造
              </div>
              <div class="chibi-svg-wrap" style="display:inline-block;margin-bottom:10px;">
                ${renderChibiSvg(du.outfits[sKey], 210)}
              </div>
              ${rated ? `
                <div style="background:#FFF5F8;border:2px solid #FFB3C8;border-radius:16px;padding:10px;">
                  <div style="font-size:20px;">${'⭐'.repeat(rated.stars)}</div>
                  <div style="font-weight:800;color:#E84A86;margin-top:4px;">${esc(rated.tag)}</div>
                </div>
              ` : `
                <div style="background:#FFF9FB;border:2px dashed var(--border);border-radius:16px;padding:12px;">
                  <div style="font-size:13px;font-weight:800;margin-bottom:8px;">
                    请 ${esc(model.avatar)} ${esc(model.name)} 给这套穿搭打分：
                  </div>
                  <select class="cute-select" data-tag-select="${sKey}" style="margin-bottom:10px;">
                    ${RATING_TAGS.map((t) => `<option value="${esc(t)}" ${selectedTagDraft[sKey] === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                  </select>
                  <div class="flex-row" style="justify-content:center;">
                    ${[1, 2, 3, 4, 5].map((n) => `
                      <button class="btn-jelly btn-amber btn-sm" data-rate-stylist="${sKey}" data-stars="${n}">${n}⭐</button>
                    `).join('')}
                  </div>
                </div>
              `}
            </div>
          `;
        }).join('')}
      </div>
    ` : ''}
  `;

  container.querySelector('#du-back-btn').onclick = () => {
    sound.playPop();
    navigate('lobby');
  };

  container.querySelector('#du-album-btn').onclick = () => {
    sound.playPop();
    openAlbumModal(state);
  };

  const drawBtn = container.querySelector('#du-draw-theme-btn');
  if (drawBtn) {
    drawBtn.onclick = async () => {
      sound.playPop();
      await store.dispatch('dressUp:drawTheme', {});
    };
  }

  const startBtn = container.querySelector('#du-start-dressing-btn');
  if (startBtn) {
    startBtn.onclick = async () => {
      sound.playPop();
      draftOutfits = { p1: null, p2: null };
      await store.dispatch('dressUp:startDressing', {});
    };
  }

  const customBtn = container.querySelector('#du-use-custom-theme');
  if (customBtn) {
    customBtn.onclick = async () => {
      const val = container.querySelector('#du-custom-theme').value.trim();
      if (!val) return showToast('请输入主题名称~');
      sound.playPop();
      await store.dispatch('dressUp:drawTheme', { customTitle: val, startNow: true });
    };
  }

  container.querySelectorAll('[data-switch-stylist]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      localStylist = btn.dataset.switchStylist;
      renderDressUpView(container, store, navigate);
    };
  });

  const switchOther = container.querySelector('#du-switch-other-btn');
  if (switchOther) {
    switchOther.onclick = () => {
      sound.playPop();
      localStylist = localStylist === 'p1' ? 'p2' : 'p1';
      renderDressUpView(container, store, navigate);
    };
  }

  container.querySelectorAll('[data-wardrobe-tab]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      activeTab = btn.dataset.wardrobeTab;
      renderDressUpView(container, store, navigate);
    };
  });

  container.querySelectorAll('[data-pick-cat]').forEach((btn) => {
    btn.onclick = () => {
      sound.playPop();
      const cat = btn.dataset.pickCat;
      const id = btn.dataset.pickId;
      const updated = { ...currentOutfit, [cat]: id };
      draftOutfits[stylist] = updated;
      renderDressUpView(container, store, navigate);
    };
  });

  const randomBtn = container.querySelector('#du-random-outfit');
  if (randomBtn) {
    randomBtn.onclick = () => {
      sound.playPop();
      draftOutfits[stylist] = makeRandomOutfit();
      renderDressUpView(container, store, navigate);
    };
  }

  const lockBtn = container.querySelector('#du-lock-outfit');
  if (lockBtn) {
    lockBtn.onclick = async () => {
      sound.playSuccess();
      const res = await store.dispatch('dressUp:lockOutfit', {
        stylist,
        outfit: currentOutfit
      });
      if (!res.error) {
        if (res.state.games.dressUp.phase === 'reveal') {
          launchConfetti();
          showToast('🎉 双方搭配都完成啦，走秀揭晓！');
        } else if (mode === 'local') {
          localStylist = localStylist === 'p1' ? 'p2' : 'p1';
          showToast('✅ 已锁定！现在轮到另一位搭配~');
        } else {
          showToast('✅ 已锁定！等待对方完成~');
        }
      }
    };
  }

  container.querySelectorAll('[data-tag-select]').forEach((sel) => {
    sel.onchange = () => {
      selectedTagDraft[sel.dataset.tagSelect] = sel.value;
    };
  });

  container.querySelectorAll('[data-rate-stylist]').forEach((btn) => {
    btn.onclick = async () => {
      const sKey = btn.dataset.rateStylist;
      const stars = Number(btn.dataset.stars);
      const tag = selectedTagDraft[sKey] || RATING_TAGS[0];
      const res = await store.dispatch('dressUp:rate', { stylist: sKey, stars, tag });
      if (!res.error) {
        if (res.meta?.roundWinner) {
          sound.playSuccess();
          launchConfetti();
        } else {
          sound.playPop();
        }
      }
    };
  });

  const newRoundBtn = container.querySelector('#du-new-round-btn');
  if (newRoundBtn) {
    newRoundBtn.onclick = async () => {
      sound.playPop();
      draftOutfits = { p1: null, p2: null };
      await store.dispatch('dressUp:newRound');
    };
  }
}
