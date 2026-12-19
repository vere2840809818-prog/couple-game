import { SWEET_TALK_CATEGORIES, SWEET_TALK_INSPIRATIONS } from '../data/gameContent.js';
import { esc, showToast } from '../ui/dom.js';
import { sound, launchConfetti } from '../ui/sound.js';

let currentHint = '';
let timerInterval = null;
let countdownLeft = 30;
let timerRunning = false;

export function stopSweetTalkTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  timerRunning = false;
}

function drawInspiration(cat) {
  const keys = Object.keys(SWEET_TALK_INSPIRATIONS);
  const chosenCat = cat && cat !== 'random' && SWEET_TALK_INSPIRATIONS[cat]
    ? cat
    : keys[Math.floor(Math.random() * keys.length)];
  const list = SWEET_TALK_INSPIRATIONS[chosenCat];
  return list[Math.floor(Math.random() * list.length)];
}

export function renderSweetTalkView(container, store, navigate) {
  const { state, mode, myRole } = store.getSnapshot();
  const st = state.games.sweetTalk;
  const { p1, p2 } = state.players;
  const turnPlayer = state.players[st.turn] || p1;

  if (!currentHint) {
    currentHint = drawInspiration(st.category);
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-wrap">
        <button class="btn-jelly btn-soft btn-sm" id="st-back-btn">← 返回目录</button>
        <h1 class="page-title">💘 情话大挑战</h1>
      </div>
      <div class="flex-row">
        <span class="tag-pill">${esc(p1.avatar)} ${esc(p1.name)}: ${p1.score}分</span>
        <span class="tag-pill">${esc(p2.avatar)} ${esc(p2.name)}: ${p2.score}分</span>
      </div>
    </div>

    <div class="cute-card" style="margin-bottom:16px;">
      <div class="flex-between">
        <div class="pill-tabs">
          ${SWEET_TALK_CATEGORIES.map((c) => `
            <button class="chip-btn ${st.category === c.key ? 'active' : ''}" data-st-cat="${esc(c.key)}">
              ${esc(c.emoji)} ${esc(c.label)}
            </button>
          `).join('')}
        </div>
        <div class="flex-row">
          <span class="tag-pill" style="background:#FFF3CD;color:#B45309;">🔥 连击 ${st.combo} 回合</span>
          <button class="btn-jelly btn-soft btn-sm" id="st-timer-btn">
            ⏱️ ${timerRunning ? `${countdownLeft}s (暂停)` : '开启30秒倒计时'}
          </button>
        </div>
      </div>
    </div>

    ${st.status === 'finished' ? `
      <div class="punishment-card" style="margin-bottom:18px;">
        <div style="font-size:46px;margin-bottom:6px;">💘💥</div>
        <h2 style="font-size:22px;font-weight:900;color:#E84A86;margin-bottom:6px;">
          ${esc(state.players[st.loser]?.avatar)} ${esc(state.players[st.loser]?.name)} 破防啦！
        </h2>
        <div style="font-size:16px;font-weight:800;margin-bottom:14px;">
          🏆 恭喜 ${esc(state.players[st.winner]?.avatar)} ${esc(state.players[st.winner]?.name)} 获胜，积分 <strong>+2 分</strong>！
        </div>
        <div style="background:#fff;border:2px dashed #FF85A2;border-radius:18px;padding:16px;max-width:520px;margin:0 auto 16px;">
          <div class="muted" style="font-weight:800;margin-bottom:4px;">🎁 破防小惩罚盲盒</div>
          <div style="font-size:17px;font-weight:900;color:#46323E;">${esc(st.punishment)}</div>
        </div>
        <div class="flex-row" style="justify-content:center;">
          <button class="btn-jelly btn-pink btn-lg" id="st-new-round-btn">✨ 再来一轮</button>
        </div>
      </div>
    ` : ''}

    <div class="sweet-stage">
      <div class="cute-card" style="display:flex;flex-direction:column;gap:12px;">
        <div class="flex-between">
          <div style="font-size:16px;font-weight:900;">
            当前轮到：<span style="color:#E84A86;">${esc(turnPlayer.avatar)} ${esc(turnPlayer.name)}</span> 输送情话
          </div>
          ${mode === 'room' ? `<span class="tag-pill">${myRole === st.turn ? '✨ 轮到你啦！' : '⏳ 等待对方出招...'}</span>` : ''}
        </div>

        <div class="chat-feed" id="st-chat-feed">
          ${st.messages.length === 0 ? `
            <div style="text-align:center;margin:auto;color:#8A6F7D;">
              <div style="font-size:36px;margin-bottom:6px;">💌</div>
              <div>轮流对彼此说甜到掉牙的情话吧！<br/>可以打字发送，也可以直接语音说完点“换对方”~</div>
            </div>
          ` : st.messages.map((m) => {
            const sender = state.players[m.player] || p1;
            return `
              <div class="chat-bubble-row ${m.player}">
                <span style="font-size:11px;font-weight:800;color:#8A6F7D;margin-bottom:3px;">
                  ${esc(sender.avatar)} ${esc(sender.name)}
                </span>
                <div class="chat-bubble">${esc(m.text)}</div>
              </div>
            `;
          }).join('')}
        </div>

        ${st.status === 'playing' ? `
          <div class="flex-row">
            <input id="st-line-input" class="cute-input" style="flex:1;" maxlength="140" placeholder="输入一句让人心动的情话..." />
            <button class="btn-jelly btn-pink" id="st-send-btn">💘 发送</button>
          </div>
          <div class="flex-between">
            <button class="btn-jelly btn-blue btn-sm" id="st-oral-btn">🎙️ 我已口头说完，换对方</button>
            <div class="flex-row">
              <button class="btn-jelly btn-amber btn-sm" id="st-i-lost-btn">😳 ${esc(turnPlayer.name)} 破防了（判负）</button>
              <button class="btn-jelly btn-mint btn-sm" id="st-other-lost-btn">😂 对方破防了（${esc(turnPlayer.name)} 赢 +2）</button>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="cute-card" style="display:flex;flex-direction:column;gap:12px;">
        <h3 style="font-size:16px;font-weight:900;">💡 偷看灵感盲盒</h3>
        <div style="background:#FFF5F8;border:2px dashed #FFB3C8;border-radius:18px;padding:14px;min-height:110px;display:flex;align-items:center;font-weight:700;font-size:14px;">
          “${esc(currentHint)}”
        </div>
        <div class="flex-row">
          <button class="btn-jelly btn-soft btn-sm" id="st-draw-hint-btn" style="flex:1;">🎲 换一条灵感</button>
          <button class="btn-jelly btn-pink btn-sm" id="st-use-hint-btn" style="flex:1;" ${st.status !== 'playing' ? 'disabled' : ''}>✨ 直接用这句</button>
        </div>
        <div class="muted" style="font-size:12px;line-height:1.6;">
          📜 <strong>玩法规则：</strong><br/>
          双方轮流向对方输送情话，谁先笑场、害羞捂脸或接不上来就算「破防」~<br/>
          赢家积 <strong>+2 分</strong>，破防方抽取一个可爱惩罚盲盒！
        </div>
      </div>
    </div>
  `;

  const feed = container.querySelector('#st-chat-feed');
  if (feed) feed.scrollTop = feed.scrollHeight;

  container.querySelector('#st-back-btn').onclick = () => {
    stopSweetTalkTimer();
    sound.playPop();
    navigate('lobby');
  };

  container.querySelectorAll('[data-st-cat]').forEach((btn) => {
    btn.onclick = async () => {
      sound.playPop();
      currentHint = drawInspiration(btn.dataset.stCat);
      await store.dispatch('sweetTalk:setCategory', { category: btn.dataset.stCat });
    };
  });

  container.querySelector('#st-timer-btn').onclick = () => {
    sound.playPop();
    if (timerRunning) {
      stopSweetTalkTimer();
      renderSweetTalkView(container, store, navigate);
    } else {
      countdownLeft = 30;
      timerRunning = true;
      timerInterval = setInterval(() => {
        countdownLeft -= 1;
        const btn = document.getElementById('st-timer-btn');
        if (btn) btn.textContent = `⏱️ ${countdownLeft}s (暂停)`;
        if (countdownLeft <= 0) {
          stopSweetTalkTimer();
          sound.playReveal();
          showToast('⏰ 30秒到！快看谁卡壳破防了~');
          if (btn) btn.textContent = '开启30秒倒计时';
        }
      }, 1000);
    }
  };

  container.querySelector('#st-draw-hint-btn').onclick = () => {
    sound.playPop();
    currentHint = drawInspiration(st.category);
    renderSweetTalkView(container, store, navigate);
  };

  container.querySelector('#st-use-hint-btn').onclick = async () => {
    sound.playPop();
    countdownLeft = 30;
    await store.dispatch('sweetTalk:sendLine', { player: st.turn, text: currentHint });
    currentHint = drawInspiration(st.category);
  };

  const sendBtn = container.querySelector('#st-send-btn');
  const lineInput = container.querySelector('#st-line-input');
  if (sendBtn && lineInput) {
    sendBtn.onclick = async () => {
      const text = lineInput.value.trim();
      if (!text) return;
      sound.playPop();
      countdownLeft = 30;
      await store.dispatch('sweetTalk:sendLine', { player: st.turn, text });
    };
    lineInput.onkeydown = (e) => {
      if (e.key === 'Enter') sendBtn.click();
    };
  }

  const oralBtn = container.querySelector('#st-oral-btn');
  if (oralBtn) {
    oralBtn.onclick = async () => {
      sound.playPop();
      countdownLeft = 30;
      await store.dispatch('sweetTalk:passTurn', { player: st.turn });
    };
  }

  const iLostBtn = container.querySelector('#st-i-lost-btn');
  if (iLostBtn) {
    iLostBtn.onclick = async () => {
      stopSweetTalkTimer();
      const res = await store.dispatch('sweetTalk:breakDefense', { loser: st.turn });
      if (!res.error) {
        sound.playSuccess();
        launchConfetti();
      }
    };
  }

  const otherLostBtn = container.querySelector('#st-other-lost-btn');
  if (otherLostBtn) {
    otherLostBtn.onclick = async () => {
      stopSweetTalkTimer();
      const other = st.turn === 'p1' ? 'p2' : 'p1';
      const res = await store.dispatch('sweetTalk:breakDefense', { loser: other });
      if (!res.error) {
        sound.playSuccess();
        launchConfetti();
      }
    };
  }

  const newRoundBtn = container.querySelector('#st-new-round-btn');
  if (newRoundBtn) {
    newRoundBtn.onclick = async () => {
      sound.playPop();
      await store.dispatch('sweetTalk:startNew', { starter: st.turn });
    };
  }
}
