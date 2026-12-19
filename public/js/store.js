import {
  createInitialRoomState,
  applyGameAction
} from './shared/gameLogic.js';

const LOCAL_STATE_KEY = 'couple_game_local_state_v1';
const ROOM_SESSION_KEY = 'couple_game_room_session_v1';

const NON_JSON_ERROR = '无法连接游戏后端接口（请确认已运行「启动游戏.bat」并通过 http://localhost:3456 访问）';
const NETWORK_ERROR = '连接后端服务失败！请确认「启动游戏.bat」的黑色窗口仍在运行，且浏览器地址是 http://localhost:3456';

async function parseApiResponse(resp, fallbackMsg) {
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(NON_JSON_ERROR);
  }
  if (!resp.ok) {
    throw new Error((data && data.error) || fallbackMsg);
  }
  return data;
}

class GameStore {
  constructor() {
    this.mode = 'local'; // 'local' | 'room'
    this.roomCode = null;
    this.myRole = 'p1'; // 'p1' | 'p2'
    this.online = { p1: true, p2: true };
    this.connected = false;
    this.state = this.loadLocalState();
    this.listeners = new Set();
    this.eventSource = null;
    this.onError = null;
  }

  loadLocalState() {
    try {
      const raw = localStorage.getItem(LOCAL_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.players && parsed.games) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted local storage
    }
    return createInitialRoomState('LOCAL');
  }

  saveLocalState() {
    if (this.mode !== 'local') return;
    try {
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage quota errors
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) {
      fn(this.getSnapshot());
    }
  }

  getSnapshot() {
    return {
      mode: this.mode,
      roomCode: this.roomCode,
      myRole: this.myRole,
      online: this.online,
      connected: this.connected,
      state: this.state
    };
  }

  saveRoomSession() {
    if (this.mode === 'room' && this.roomCode) {
      localStorage.setItem(
        ROOM_SESSION_KEY,
        JSON.stringify({ roomCode: this.roomCode, myRole: this.myRole })
      );
    } else {
      localStorage.removeItem(ROOM_SESSION_KEY);
    }
  }

  async restoreSessionFromUrlOrStorage() {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    const urlRole = params.get('role');
    if (urlRoom) {
      const role = urlRole === 'p2' || urlRole === 'p1' ? urlRole : 'p2';
      try {
        await this.joinRoom(urlRoom, role);
        return { joined: true, roomCode: this.roomCode, role };
      } catch {
        return { joined: false };
      }
    }

    try {
      const raw = localStorage.getItem(ROOM_SESSION_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.roomCode) {
          await this.joinRoom(saved.roomCode, saved.myRole || 'p1');
          return { joined: true, roomCode: this.roomCode, role: this.myRole };
        }
      }
    } catch {
      this.switchToLocal();
    }
    return { joined: false };
  }

  async checkServerHealth() {
    try {
      const resp = await fetch('/api/health', { cache: 'no-store' });
      const data = await parseApiResponse(resp, '服务检查失败');
      return { ok: Boolean(data && data.ok) };
    } catch (err) {
      return { ok: false, reason: err?.message || NETWORK_ERROR };
    }
  }

  async createRoom(role = 'p1', customCode = '') {
    const cleanCode = String(customCode || '').trim().toUpperCase();
    let resp;
    try {
      resp = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanCode ? { code: cleanCode } : {})
      });
    } catch {
      throw new Error(NETWORK_ERROR);
    }
    const data = await parseApiResponse(resp, '创建房间失败');
    this.mode = 'room';
    this.roomCode = data.code;
    this.myRole = role === 'p2' ? 'p2' : 'p1';
    this.state = data.state;
    this.online = data.online || { p1: false, p2: false };
    this.saveRoomSession();
    this.connectStream();
    this.emit();
    return data.code;
  }

  async joinRoom(code, role = 'p2') {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('请输入房间号');
    let resp;
    try {
      resp = await fetch(`/api/rooms/${encodeURIComponent(cleanCode)}`);
    } catch {
      throw new Error(NETWORK_ERROR);
    }
    const data = await parseApiResponse(resp, '加入房间失败');
    this.mode = 'room';
    this.roomCode = data.code;
    this.myRole = role === 'p1' ? 'p1' : 'p2';
    this.state = data.state;
    this.online = data.online || { p1: false, p2: false };
    this.saveRoomSession();
    this.connectStream();
    this.emit();
    return data.code;
  }

  setMyRole(role) {
    this.myRole = role === 'p2' ? 'p2' : 'p1';
    if (this.mode === 'room') {
      this.saveRoomSession();
      this.connectStream();
    }
    this.emit();
  }

  switchToLocal() {
    this.closeStream();
    this.mode = 'local';
    this.roomCode = null;
    this.connected = false;
    this.online = { p1: true, p2: true };
    this.state = this.loadLocalState();
    this.saveRoomSession();
    this.emit();
  }

  closeStream() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  connectStream() {
    this.closeStream();
    if (this.mode !== 'room' || !this.roomCode) return;
    const url = `/api/rooms/${encodeURIComponent(this.roomCode)}/stream?player=${encodeURIComponent(this.myRole)}`;
    const es = new EventSource(url);
    this.eventSource = es;

    es.onopen = () => {
      this.connected = true;
      this.emit();
    };

    es.addEventListener('state', (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed.state) this.state = parsed.state;
        if (parsed.online) this.online = parsed.online;
        this.connected = true;
        this.emit();
      } catch {
        // ignore malformed event
      }
    });

    es.onerror = () => {
      this.connected = false;
      this.emit();
    };
  }

  async dispatch(type, payload = {}) {
    if (this.mode === 'local') {
      const result = applyGameAction(this.state, type, payload, this.myRole);
      if (result.error) {
        if (this.onError) this.onError(result.error);
        return { error: result.error };
      }
      this.state = result.state;
      this.saveLocalState();
      this.emit();
      return { ok: true, meta: result.meta, state: this.state };
    }

    let resp;
    try {
      resp = await fetch(`/api/rooms/${encodeURIComponent(this.roomCode)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          payload,
          actor: this.myRole
        })
      });
    } catch {
      if (this.onError) this.onError(NETWORK_ERROR);
      return { error: NETWORK_ERROR };
    }
    let data;
    try {
      data = await parseApiResponse(resp, '操作失败');
    } catch (err) {
      const msg = err?.message || '操作失败';
      if (this.onError) this.onError(msg);
      return { error: msg };
    }
    if (data.error) {
      if (this.onError) this.onError(data.error);
      return { error: data.error };
    }
    if (data.state) this.state = data.state;
    if (data.online) this.online = data.online;
    this.emit();
    return { ok: true, meta: data.meta, state: this.state };
  }

  resetLocalProgress() {
    if (this.mode !== 'local') return;
    this.state = createInitialRoomState('LOCAL');
    this.saveLocalState();
    this.emit();
  }
}

export const store = new GameStore();
