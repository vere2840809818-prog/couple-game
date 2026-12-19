import { TRUTH_DECKS } from '../data/truthQuestions.js';
import {
  DRESSUP_THEMES,
  DRESSUP_CATALOG,
  SWEET_TALK_PUNISHMENTS
} from '../data/gameContent.js';

function randomInt(maxExclusive) {
  if (maxExclusive <= 1) return 0;
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${randomInt(1e6).toString(36)}`;
}

export function createDefaultOutfit(playerId = 'p1') {
  if (playerId === 'p2') {
    return {
      skin: 'fair',
      hairColor: 'chestnut',
      hair: 'twin_tails',
      expression: 'wink',
      top: 'strawberry_hoodie',
      bottom: 'pleated_skirt',
      shoes: 'mary_janes',
      accessory: 'bow_clip',
      prop: 'milktea',
      background: 'sakura'
    };
  }
  return {
    skin: 'peach',
    hairColor: 'espresso',
    hair: 'short_fluffy',
    expression: 'happy',
    top: 'knit_cardigan',
    bottom: 'baggy_jeans',
    shoes: 'sneakers',
    accessory: 'cap',
    prop: 'camera',
    background: 'sunset'
  };
}

export function createInitialRoomState(code = 'LOCAL') {
  return {
    code,
    version: 1,
    updatedAt: Date.now(),
    targetScore: 10,
    players: {
      p1: {
        id: 'p1',
        name: '小熊',
        avatar: '🐻',
        color: '#64B5F6',
        score: 0
      },
      p2: {
        id: 'p2',
        name: '小兔',
        avatar: '🐰',
        color: '#FF85A2',
        score: 0
      }
    },
    designatedGame: null,
    wishes: [
      {
        id: 'wish_welcome',
        title: '下次见面要一个大大的拥抱',
        note: '系统送给你们的第一张示例心愿卡，也可以随时新增或标记已实现~',
        tag: '见面兑现',
        fromPlayer: 'p2',
        toPlayer: 'p1',
        status: 'pending',
        createdAt: Date.now(),
        doneAt: null
      }
    ],
    games: {
      guessSong: {
        presetKey: 'hot_cn',
        clipDuration: 10,
        playlist: [],
        currentIndex: 0,
        phase: 'idle', // idle | playing | revealed
        revealedBy: null,
        hintLevel: 0,
        roundWinner: null,
        lastGuess: null,
        playNonce: 0
      },
      sweetTalk: {
        category: 'random',
        turn: 'p1',
        combo: 0,
        timerSeconds: 30,
        messages: [],
        status: 'playing', // playing | finished
        winner: null,
        loser: null,
        punishment: null,
        currentInspiration: null
      },
      dressUp: {
        phase: 'theme', // theme | dressing | reveal
        theme: DRESSUP_THEMES[0],
        outfits: {
          p1: createDefaultOutfit('p1'),
          p2: createDefaultOutfit('p2')
        },
        locked: {
          p1: false,
          p2: false
        },
        ratings: {
          p1: null, // rated FOR p1's styled outfit (which p1 designed for partner)
          p2: null
        },
        roundWinner: null,
        album: []
      },
      dice: {
        rolls: { p1: null, p2: null },
        phase: 'ready', // ready | rolled | question | done
        winner: null,
        isTie: false,
        enabledDecks: ['heartbeat', 'conflict', 'boundary', 'intimate', 'future', 'funTruth', 'dare'],
        currentCard: null,
        usedCardIds: [],
        customQuestion: ''
      }
    }
  };
}

export function normalizeSongTitle(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\(.*?\)|（.*?）|\[.*?\]|【.*?】/g, '')
    .replace(/feat\..*|ft\..*/gi, '')
    .replace(/[\s\-_·.,!?！？，。、~～'"“”‘’《》<>:：;；/\\]/g, '')
    .trim();
}

function isValidPlayer(p) {
  return p === 'p1' || p === 'p2';
}

function otherPlayer(p) {
  return p === 'p1' ? 'p2' : 'p1';
}

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

function sanitizeOutfit(raw, fallbackPlayer) {
  const base = createDefaultOutfit(fallbackPlayer);
  if (!raw || typeof raw !== 'object') return base;
  for (const key of Object.keys(base)) {
    const validList = DRESSUP_CATALOG[key];
    if (Array.isArray(validList) && validList.some((item) => item.id === raw[key])) {
      base[key] = raw[key];
    }
  }
  return base;
}

export function applyGameAction(prevState, type, payload = {}, actor = null) {
  const state = cloneState(prevState);
  let meta = null;

  switch (type) {
    case 'profile:update': {
      const { p1Name, p1Avatar, p2Name, p2Avatar, targetScore } = payload;
      if (typeof p1Name === 'string' && p1Name.trim()) {
        state.players.p1.name = p1Name.trim().slice(0, 12);
      }
      if (typeof p1Avatar === 'string' && p1Avatar.trim()) {
        state.players.p1.avatar = p1Avatar.trim().slice(0, 4);
      }
      if (typeof p2Name === 'string' && p2Name.trim()) {
        state.players.p2.name = p2Name.trim().slice(0, 12);
      }
      if (typeof p2Avatar === 'string' && p2Avatar.trim()) {
        state.players.p2.avatar = p2Avatar.trim().slice(0, 4);
      }
      if (typeof targetScore === 'number' && [5, 10, 15, 20].includes(targetScore)) {
        state.targetScore = targetScore;
      }
      break;
    }

    case 'score:adjust': {
      const { player, delta, set } = payload;
      if (!isValidPlayer(player)) return { error: '无效玩家' };
      if (typeof set === 'number' && Number.isFinite(set)) {
        state.players[player].score = Math.max(0, Math.round(set));
      } else if (typeof delta === 'number' && Number.isFinite(delta)) {
        state.players[player].score = Math.max(0, state.players[player].score + Math.round(delta));
      }
      break;
    }

    case 'reward:redeem': {
      const player = isValidPlayer(payload.player) ? payload.player : actor;
      if (!isValidPlayer(player)) return { error: '请指定兑换特权的玩家' };
      const cost = state.targetScore || 10;
      if (state.players[player].score < cost) {
        return { error: `${state.players[player].name} 还差 ${cost - state.players[player].score} 分才能兑换哦~` };
      }

      const gameId = payload.gameId;
      const wishTitle = String(payload.wishTitle || '').trim();
      if (!gameId && !wishTitle) {
        return { error: '请至少指定一个游戏或填写一个心愿' };
      }

      state.players[player].score -= cost;

      if (gameId) {
        state.designatedGame = {
          gameId,
          byPlayer: player,
          message: String(payload.message || '').trim().slice(0, 60),
          createdAt: Date.now()
        };
      }

      if (wishTitle) {
        state.wishes.unshift({
          id: makeId('wish'),
          title: wishTitle.slice(0, 60),
          note: String(payload.wishNote || '').trim().slice(0, 120),
          tag: String(payload.wishTag || '浪漫惊喜'),
          fromPlayer: player,
          toPlayer: otherPlayer(player),
          status: 'pending',
          createdAt: Date.now(),
          doneAt: null
        });
      }
      meta = { redeemedBy: player };
      break;
    }

    case 'designated:clear': {
      state.designatedGame = null;
      break;
    }

    case 'wish:add': {
      const title = String(payload.title || '').trim();
      if (!title) return { error: '心愿内容不能为空哦' };
      const fromPlayer = isValidPlayer(payload.fromPlayer) ? payload.fromPlayer : (isValidPlayer(actor) ? actor : 'p1');
      state.wishes.unshift({
        id: makeId('wish'),
        title: title.slice(0, 60),
        note: String(payload.note || '').trim().slice(0, 120),
        tag: String(payload.tag || '见面兑现'),
        fromPlayer,
        toPlayer: otherPlayer(fromPlayer),
        status: 'pending',
        createdAt: Date.now(),
        doneAt: null
      });
      break;
    }

    case 'wish:toggleDone': {
      const wish = state.wishes.find((w) => w.id === payload.wishId);
      if (!wish) return { error: '心愿不存在' };
      if (wish.status === 'done') {
        wish.status = 'pending';
        wish.doneAt = null;
      } else {
        wish.status = 'done';
        wish.doneAt = Date.now();
        meta = { wishCompleted: wish.id };
      }
      break;
    }

    case 'wish:delete': {
      state.wishes = state.wishes.filter((w) => w.id !== payload.wishId);
      break;
    }

    // ======================== 听词猜歌 ========================
    case 'guessSong:setPlaylist': {
      const tracks = Array.isArray(payload.playlist) ? payload.playlist.slice(0, 40) : [];
      state.games.guessSong.presetKey = payload.presetKey || state.games.guessSong.presetKey;
      state.games.guessSong.playlist = tracks;
      state.games.guessSong.currentIndex = 0;
      state.games.guessSong.phase = 'idle';
      state.games.guessSong.revealedBy = null;
      state.games.guessSong.hintLevel = 0;
      state.games.guessSong.roundWinner = null;
      state.games.guessSong.lastGuess = null;
      break;
    }

    case 'guessSong:setClipDuration': {
      const sec = Number(payload.clipDuration);
      if ([5, 10, 15, 30].includes(sec)) {
        state.games.guessSong.clipDuration = sec;
      }
      break;
    }

    case 'guessSong:startPlay': {
      if (state.games.guessSong.playlist.length === 0) {
        return { error: '请先加载歌单哦~' };
      }
      state.games.guessSong.phase = 'playing';
      state.games.guessSong.playNonce = (state.games.guessSong.playNonce || 0) + 1;
      break;
    }

    case 'guessSong:hint': {
      state.games.guessSong.hintLevel = Math.min(2, (state.games.guessSong.hintLevel || 0) + 1);
      break;
    }

    case 'guessSong:reveal': {
      state.games.guessSong.phase = 'revealed';
      state.games.guessSong.revealedBy = payload.reason || 'manual';
      break;
    }

    case 'guessSong:guess': {
      const gs = state.games.guessSong;
      const track = gs.playlist[gs.currentIndex];
      if (!track) return { error: '当前没有歌曲' };
      const player = isValidPlayer(payload.player) ? payload.player : (isValidPlayer(actor) ? actor : 'p1');
      const rawGuess = String(payload.guess || '').trim();
      if (!rawGuess) return { error: '请输入歌名再提交~' };

      const normalizedGuess = normalizeSongTitle(rawGuess);
      const normalizedTarget = normalizeSongTitle(track.title);
      const matched =
        normalizedGuess.length >= 1 &&
        normalizedTarget.length >= 1 &&
        (normalizedGuess === normalizedTarget ||
          (normalizedGuess.length >= 2 && normalizedTarget.includes(normalizedGuess)) ||
          (normalizedTarget.length >= 2 && normalizedGuess.includes(normalizedTarget)));

      gs.lastGuess = {
        player,
        text: rawGuess,
        matched,
        at: Date.now()
      };

      if (matched) {
        if (!gs.roundWinner) {
          state.players[player].score += 1;
          gs.roundWinner = player;
        }
        gs.phase = 'revealed';
        gs.revealedBy = player;
        meta = { matched: true, winner: player };
      } else {
        meta = { matched: false };
      }
      break;
    }

    case 'guessSong:awardPoint': {
      const gs = state.games.guessSong;
      const player = isValidPlayer(payload.player) ? payload.player : null;
      if (!player) return { error: '无效玩家' };
      if (!gs.roundWinner) {
        state.players[player].score += 1;
        gs.roundWinner = player;
      }
      gs.phase = 'revealed';
      gs.revealedBy = player;
      meta = { winner: player };
      break;
    }

    case 'guessSong:next': {
      const gs = state.games.guessSong;
      if (gs.playlist.length === 0) return { error: '歌单为空' };
      gs.currentIndex = (gs.currentIndex + 1) % gs.playlist.length;
      gs.phase = 'idle';
      gs.revealedBy = null;
      gs.hintLevel = 0;
      gs.roundWinner = null;
      gs.lastGuess = null;
      break;
    }

    // ======================== 情话大挑战 ========================
    case 'sweetTalk:setCategory': {
      state.games.sweetTalk.category = payload.category || 'random';
      break;
    }

    case 'sweetTalk:startNew': {
      const starter = isValidPlayer(payload.starter) ? payload.starter : 'p1';
      state.games.sweetTalk = {
        ...state.games.sweetTalk,
        turn: starter,
        combo: 0,
        messages: [],
        status: 'playing',
        winner: null,
        loser: null,
        punishment: null
      };
      break;
    }

    case 'sweetTalk:sendLine': {
      const st = state.games.sweetTalk;
      if (st.status !== 'playing') return { error: '本轮已结束，请开启下一轮' };
      const player = isValidPlayer(payload.player) ? payload.player : st.turn;
      const text = String(payload.text || '').trim();
      if (!text) return { error: '请输入一句情话哦~' };
      st.messages.push({
        id: makeId('msg'),
        player,
        text: text.slice(0, 140),
        at: Date.now()
      });
      if (st.messages.length > 30) st.messages.shift();
      st.combo += 1;
      st.turn = otherPlayer(player);
      break;
    }

    case 'sweetTalk:passTurn': {
      const st = state.games.sweetTalk;
      if (st.status !== 'playing') return { error: '本轮已结束' };
      const player = isValidPlayer(payload.player) ? payload.player : st.turn;
      st.messages.push({
        id: makeId('msg'),
        player,
        text: '🎙️ （语音/当面甜言蜜语暴击 +1）',
        at: Date.now()
      });
      if (st.messages.length > 30) st.messages.shift();
      st.combo += 1;
      st.turn = otherPlayer(player);
      break;
    }

    case 'sweetTalk:breakDefense': {
      const st = state.games.sweetTalk;
      if (st.status === 'finished') return { error: '本轮已结算' };
      const loser = isValidPlayer(payload.loser) ? payload.loser : st.turn;
      const winner = otherPlayer(loser);
      const punishment = SWEET_TALK_PUNISHMENTS[randomInt(SWEET_TALK_PUNISHMENTS.length)];
      st.status = 'finished';
      st.loser = loser;
      st.winner = winner;
      st.punishment = punishment;
      state.players[winner].score += 2;
      meta = { winner, loser, punishment };
      break;
    }

    // ======================== 变装小游戏 ========================
    case 'dressUp:drawTheme': {
      const du = state.games.dressUp;
      let theme;
      if (payload.customTitle && String(payload.customTitle).trim()) {
        theme = {
          id: 'custom',
          title: String(payload.customTitle).trim().slice(0, 24),
          desc: '你们亲手定制的专属穿搭盲盒主题~',
          tag: '自定义主题'
        };
      } else {
        const pool = DRESSUP_THEMES.filter((t) => !du.theme || t.id !== du.theme.id);
        theme = pool[randomInt(pool.length)] || DRESSUP_THEMES[0];
      }
      du.theme = theme;
      du.phase = payload.startNow ? 'dressing' : 'theme';
      du.locked = { p1: false, p2: false };
      du.ratings = { p1: null, p2: null };
      du.roundWinner = null;
      break;
    }

    case 'dressUp:startDressing': {
      state.games.dressUp.phase = 'dressing';
      state.games.dressUp.locked = { p1: false, p2: false };
      state.games.dressUp.ratings = { p1: null, p2: null };
      state.games.dressUp.roundWinner = null;
      break;
    }

    case 'dressUp:saveOutfit': {
      const stylist = isValidPlayer(payload.stylist) ? payload.stylist : actor;
      if (!isValidPlayer(stylist)) return { error: '无效搭配者' };
      state.games.dressUp.outfits[stylist] = sanitizeOutfit(payload.outfit, stylist);
      break;
    }

    case 'dressUp:lockOutfit': {
      const du = state.games.dressUp;
      const stylist = isValidPlayer(payload.stylist) ? payload.stylist : actor;
      if (!isValidPlayer(stylist)) return { error: '无效搭配者' };
      if (payload.outfit) {
        du.outfits[stylist] = sanitizeOutfit(payload.outfit, stylist);
      }
      du.locked[stylist] = true;
      if (du.locked.p1 && du.locked.p2) {
        du.phase = 'reveal';
      }
      break;
    }

    case 'dressUp:rate': {
      const du = state.games.dressUp;
      if (du.phase !== 'reveal') return { error: '请先完成换装再打分哦' };
      // stylist = whose work is being rated ('p1' means P2 is rating P1's design)
      const stylist = isValidPlayer(payload.stylist) ? payload.stylist : null;
      if (!stylist) return { error: '无效评分目标' };
      const stars = Math.min(5, Math.max(1, Number(payload.stars || 5)));
      const tag = String(payload.tag || '心动满分💘').slice(0, 20);
      du.ratings[stylist] = { stars, tag };

      if (du.ratings.p1 && du.ratings.p2 && !du.roundWinner) {
        const s1 = du.ratings.p1.stars;
        const s2 = du.ratings.p2.stars;
        if (s1 > s2) {
          du.roundWinner = 'p1';
          state.players.p1.score += 2;
        } else if (s2 > s1) {
          du.roundWinner = 'p2';
          state.players.p2.score += 2;
        } else {
          du.roundWinner = 'tie';
          state.players.p1.score += 1;
          state.players.p2.score += 1;
        }
        du.album.unshift({
          id: makeId('look'),
          themeTitle: du.theme?.title || '自由穿搭',
          outfits: cloneState(du.outfits),
          ratings: cloneState(du.ratings),
          winner: du.roundWinner,
          at: Date.now()
        });
        if (du.album.length > 16) du.album.pop();
        meta = { roundWinner: du.roundWinner };
      }
      break;
    }

    case 'dressUp:newRound': {
      const du = state.games.dressUp;
      const pool = DRESSUP_THEMES.filter((t) => !du.theme || t.id !== du.theme.id);
      du.theme = pool[randomInt(pool.length)] || DRESSUP_THEMES[0];
      du.phase = 'theme';
      du.locked = { p1: false, p2: false };
      du.ratings = { p1: null, p2: null };
      du.roundWinner = null;
      break;
    }

    // ======================== 掷骰子真心话 ========================
    case 'dice:roll': {
      const dice = state.games.dice;
      if (payload.both) {
        dice.rolls.p1 = randomInt(6) + 1;
        dice.rolls.p2 = randomInt(6) + 1;
      } else {
        const player = isValidPlayer(payload.player) ? payload.player : actor;
        if (!isValidPlayer(player)) return { error: '请指定掷骰子的玩家' };
        if (dice.phase === 'done' || dice.phase === 'question') {
          // Reset for a fresh roll if starting over
          dice.rolls = { p1: null, p2: null };
          dice.winner = null;
          dice.isTie = false;
          dice.currentCard = null;
          dice.customQuestion = '';
          dice.phase = 'ready';
        }
        dice.rolls[player] = randomInt(6) + 1;
      }

      if (dice.rolls.p1 !== null && dice.rolls.p2 !== null) {
        dice.phase = 'rolled';
        if (dice.rolls.p1 > dice.rolls.p2) {
          dice.winner = 'p1';
          dice.isTie = false;
          state.players.p1.score += 1;
        } else if (dice.rolls.p2 > dice.rolls.p1) {
          dice.winner = 'p2';
          dice.isTie = false;
          state.players.p2.score += 1;
        } else {
          dice.winner = null;
          dice.isTie = true;
        }
        meta = { rolls: dice.rolls, winner: dice.winner, isTie: dice.isTie };
      }
      break;
    }

    case 'dice:toggleDeck': {
      const deckKey = payload.deckKey;
      const valid = TRUTH_DECKS.some((d) => d.key === deckKey);
      if (!valid) return { error: '无效题库分类' };
      const list = state.games.dice.enabledDecks;
      if (list.includes(deckKey)) {
        if (list.length <= 1) return { error: '至少保留一个题库分类哦' };
        state.games.dice.enabledDecks = list.filter((k) => k !== deckKey);
      } else {
        state.games.dice.enabledDecks.push(deckKey);
      }
      break;
    }

    case 'dice:drawCard': {
      const dice = state.games.dice;
      const enabled = new Set(dice.enabledDecks);
      let pool = [];
      for (const deck of TRUTH_DECKS) {
        if (enabled.has(deck.key)) {
          pool.push(...deck.questions.map((q) => ({ ...q, deckTitle: deck.title, deckEmoji: deck.emoji })));
        }
      }
      if (pool.length === 0) {
        pool = TRUTH_DECKS[0].questions.map((q) => ({ ...q, deckTitle: TRUTH_DECKS[0].title, deckEmoji: TRUTH_DECKS[0].emoji }));
      }
      const usedSet = new Set(dice.usedCardIds || []);
      let unused = pool.filter((q) => !usedSet.has(q.id));
      if (unused.length === 0) {
        // Reset used cards for enabled decks
        const poolIds = new Set(pool.map((q) => q.id));
        dice.usedCardIds = (dice.usedCardIds || []).filter((id) => !poolIds.has(id));
        unused = pool;
      }
      const picked = unused[randomInt(unused.length)];
      dice.currentCard = picked;
      dice.customQuestion = '';
      dice.usedCardIds.push(picked.id);
      dice.phase = 'question';
      meta = { card: picked };
      break;
    }

    case 'dice:askCustom': {
      const text = String(payload.question || '').trim();
      if (!text) return { error: '请输入要问的真心话问题~' };
      const dice = state.games.dice;
      dice.customQuestion = text.slice(0, 120);
      dice.currentCard = {
        id: makeId('custom_q'),
        deck: 'custom',
        deckTitle: '提问官手写提问',
        deckEmoji: '✍️',
        text: dice.customQuestion
      };
      dice.phase = 'question';
      break;
    }

    case 'dice:completeRound': {
      state.games.dice.phase = 'done';
      break;
    }

    case 'dice:resetRound': {
      state.games.dice.rolls = { p1: null, p2: null };
      state.games.dice.phase = 'ready';
      state.games.dice.winner = null;
      state.games.dice.isTie = false;
      state.games.dice.currentCard = null;
      state.games.dice.customQuestion = '';
      break;
    }

    default:
      return { error: `未知操作类型: ${type}` };
  }

  state.version = (state.version || 0) + 1;
  state.updatedAt = Date.now();
  return { state, meta };
}
