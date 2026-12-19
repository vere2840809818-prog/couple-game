import { TRUTH_DECKS } from '../data/truthQuestions.js';
import { esc, showToast } from '../ui/dom.js';
import { sound, launchConfetti } from '../ui/sound.js';

const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

let rollingWho = { p1: false, p2: false };

function renderDiceFace(value, isRolling) {
  if (isRolling) {
    return `
      <div class="dice-face rolling">
        <div></div><div></div><div></div>
        <div></div><div class="pip"></div><div></div>
        <div></div><div></div><div></div>
      </div>
    `;
  }
  if (!value) {
    return `
      <div class="dice-face" style="display:flex;align-items:center;justify-content:center;font-size:28px;">
        🎲
      </div>
    `;
  }
  const active = new Set(DICE_PIPS[value] || []);
  const cells = Array.from({ length: 9 }, (_, i) =>
    active.has(i) ? '<div class="pip"></div>' : '<div></div>'
  ).join('');
  return `<div class="dice-face">${cells}</div>`;
}

export function renderDiceTruthView(container, store, navigate) {
  const { state, mode, myRole } = store.getSnapshot();
  const dice = state.games.dice;
  const { p1, p2 } = state.players;
  const usedSet = new Set(dice.usedCardIds || []);

  const enabledSet = new Set(dice.enabledDecks || []);
  let totalEnabled = 0;
  let remainingEnabled = 0;
  for (const deck of TRUTH_DECKS) {
    if (enabledSet.has(deck.key)) {
      totalEnabled += deck.questions.length;
      remainingEnabled += deck.questions.filter((q) => !usedSet.has(q.id)).length;
    }
  }

  const winnerPlayer = dice.winner ? state.players[dice.winner] : null;
  const answererPlayer = dice.winner ? state.players[dice.winner === 'p1' ? 'p2' : 'p1'] : null;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-wrap">
        <button class="btn-jelly btn-soft btn-sm" id="dt-back-btn">← 返回目录</button>
        <h1 class="page-title">🎲 掷骰子真心话</h1>
      </div>
      <div class="flex-row">
        <span class="tag-pill">${esc(p1.avatar)} ${esc(p1.name)}: ${p1.score}分</span>
        <span class="tag-pill">${esc(p2.avatar)} ${esc(p2.name)}: ${p2.score}分</span>
      </div>
    </div>

    <div class="cute-card" style="margin-bottom:16px;">
      <div class="flex-between" style="margin-bottom:10px;">
        <strong style="font-size:15px;">📚 选择真心话 & 大冒险盲盒题库（点亮即加入抽题池）</strong>
        <span class="tag-pill">当前题池剩余 ${remainingEnabled} / ${totalEnabled} 题</span>
      </div>
      <div class="pill-tabs">
        ${TRUTH_DECKS.map((d) => {
          const isOn = enabledSet.has(d.key);
          const rem = d.questions.filter((q) => !usedSet.has(q.id)).length;
          return `
            <button class="chip-btn ${isOn ? 'active' : ''}" data-deck-key="${esc(d.key)}">
              ${esc(d.emoji)} ${esc(d.title)} (${rem}/${d.questions.length})
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="dice-arena">
      <div class="dice-box-card p1 ${dice.winner === 'p1' ? 'winner' : ''}">
        <div style="font-weight:900;font-size:17px;">${esc(p1.avatar)} ${esc(p1.name)}</div>
        ${renderDiceFace(dice.rolls.p1, rollingWho.p1)}
        <div style="font-weight:800;font-size:15px;color:#3B8ED4;">
          ${dice.rolls.p1 ? `掷出 ${dice.rolls.p1} 点` : '等待掷骰子'}
        </div>
        <button class="btn-jelly btn-blue btn-sm" id="roll-p1-btn" ${mode === 'room' && myRole !== 'p1' ? 'disabled' : ''}>
          🎲 ${esc(p1.name)} 掷骰子
        </button>
      </div>

      <div class="vs-center">
        <div class="vs-badge">${dice.rolls.p1 && dice.rolls.p2 ? `${dice.rolls.p1}:${dice.rolls.p2}` : 'VS'}</div>
        ${mode === 'local' ? `
          <button class="btn-jelly btn-amber btn-sm" id="roll-both-btn">⚡ 双人同时掷</button>
        ` : ''}
      </div>

      <div class="dice-box-card p2 ${dice.winner === 'p2' ? 'winner' : ''}">
        <div style="font-weight:900;font-size:17px;">${esc(p2.avatar)} ${esc(p2.name)}</div>
        ${renderDiceFace(dice.rolls.p2, rollingWho.p2)}
        <div style="font-weight:800;font-size:15px;color:#E8537E;">
          ${dice.rolls.p2 ? `掷出 ${dice.rolls.p2} 点` : '等待掷骰子'}
        </div>
        <button class="btn-jelly btn-pink btn-sm" id="roll-p2-btn" ${mode === 'room' && myRole !== 'p2' ? 'disabled' : ''}>
          🎲 ${esc(p2.name)} 掷骰子
        </button>
      </div>
    </div>

    ${dice.isTie ? `
      <div class="cute-card" style="text-align:center;background:#FFFDF0;">
        <div style="font-size:34px;margin-bottom:6px;">💞</div>
        <h3 style="font-size:18px;font-weight:900;">心有灵犀！两人都是 ${dice.rolls.p1} 点！</h3>
        <p class="muted" style="margin:6px 0 12px;">重新掷一次决出本轮提问官吧~</p>
        <button class="btn-jelly btn-amber" id="dt-reroll-btn">🎲 重新掷骰子</button>
      </div>
    ` : ''}

    ${winnerPlayer ? `
      <div class="cute-card" style="margin-top:16px;">
        <div class="flex-between" style="margin-bottom:14px;">
          <div>
            <span class="tag-pill" style="background:#FFF3CD;color:#B45309;">👑 本轮赢家 +1 分</span>
            <h2 style="font-size:20px;font-weight:900;margin-top:6px;">
              ${esc(winnerPlayer.avatar)} ${esc(winnerPlayer.name)} 点数更大，担任【提问官】向 ${esc(answererPlayer.avatar)} ${esc(answererPlayer.name)} 提问！
            </h2>
          </div>
          <button class="btn-jelly btn-soft btn-sm" id="dt-reset-btn">🔄 下一轮掷骰子</button>
        </div>

        ${dice.currentCard ? `
          <div class="truth-card-box" style="margin-bottom:16px;">
            <span class="tag-pill" style="margin-bottom:10px;">
              ${esc(dice.currentCard.deckEmoji || '🃏')} ${esc(dice.currentCard.deckTitle || '真心话盲盒')}
            </span>
            <div style="font-size:22px;font-weight:900;line-height:1.5;margin:10px 0 16px;">
              ${esc(dice.currentCard.text)}
            </div>
            <div class="flex-row" style="justify-content:center;">
              <button class="btn-jelly btn-soft" id="dt-draw-card-btn">🔄 换一题</button>
              <button class="btn-jelly btn-mint btn-lg" id="dt-done-btn">✅ 回答完毕，开始下一局</button>
            </div>
          </div>
        ` : `
          <div style="text-align:center;padding:24px;background:#FFF9FB;border:2px dashed #FFB3C8;border-radius:22px;margin-bottom:14px;">
            <button class="btn-jelly btn-pink btn-lg" id="dt-draw-card-btn">🃏 抽取一张真心话盲盒</button>
            <div class="muted" style="margin-top:8px;">或由提问官在下方亲自手写一个问题~</div>
          </div>
        `}

        <div class="flex-row">
          <input id="dt-custom-input" class="cute-input" style="flex:1;" maxlength="120" placeholder="提问官手写专属问题：比如 你最想和我一起去哪看海？" />
          <button class="btn-jelly btn-purple" id="dt-custom-btn">✍️ 发出此题</button>
        </div>
      </div>
    ` : ''}
  `;

  container.querySelector('#dt-back-btn').onclick = () => {
    sound.playPop();
    navigate('lobby');
  };

  container.querySelectorAll('[data-deck-key]').forEach((btn) => {
    btn.onclick = async () => {
      sound.playPop();
      await store.dispatch('dice:toggleDeck', { deckKey: btn.dataset.deckKey });
    };
  });

  function triggerRoll(who) {
    sound.playDice();
    if (who === 'both') {
      rollingWho = { p1: true, p2: true };
    } else {
      rollingWho[who] = true;
    }
    renderDiceTruthView(container, store, navigate);

    setTimeout(async () => {
      rollingWho = { p1: false, p2: false };
      const res = await store.dispatch('dice:roll', who === 'both' ? { both: true } : { player: who });
      if (!res.error && res.meta?.winner) {
        sound.playSuccess();
        launchConfetti();
      } else if (!res.error && res.meta?.isTie) {
        sound.playReveal();
      }
    }, 450);
  }

  container.querySelector('#roll-p1-btn').onclick = () => triggerRoll('p1');
  container.querySelector('#roll-p2-btn').onclick = () => triggerRoll('p2');

  const rollBoth = container.querySelector('#roll-both-btn');
  if (rollBoth) rollBoth.onclick = () => triggerRoll('both');

  const rerollBtn = container.querySelector('#dt-reroll-btn');
  if (rerollBtn) {
    rerollBtn.onclick = async () => {
      sound.playPop();
      await store.dispatch('dice:resetRound');
    };
  }

  const resetBtn = container.querySelector('#dt-reset-btn');
  if (resetBtn) {
    resetBtn.onclick = async () => {
      sound.playPop();
      await store.dispatch('dice:resetRound');
    };
  }

  const drawCardBtn = container.querySelector('#dt-draw-card-btn');
  if (drawCardBtn) {
    drawCardBtn.onclick = async () => {
      sound.playReveal();
      await store.dispatch('dice:drawCard');
    };
  }

  const doneBtn = container.querySelector('#dt-done-btn');
  if (doneBtn) {
    doneBtn.onclick = async () => {
      sound.playSuccess();
      await store.dispatch('dice:resetRound');
      showToast('💖 真心话记录完成，可以继续掷骰子啦~');
    };
  }

  const customBtn = container.querySelector('#dt-custom-btn');
  const customInput = container.querySelector('#dt-custom-input');
  if (customBtn && customInput) {
    customBtn.onclick = async () => {
      const q = customInput.value.trim();
      if (!q) return showToast('写个问题再发出去吧~');
      sound.playReveal();
      await store.dispatch('dice:askCustom', { question: q });
    };
    customInput.onkeydown = (e) => {
      if (e.key === 'Enter') customBtn.click();
    };
  }
}
