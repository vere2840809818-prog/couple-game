import {
  createInitialRoomState,
  applyGameAction
} from './shared/gameLogic.js';

const LOCAL_STATE_KEY = 'couple_game_local_state_v1';
const ROOM_SESSION_KEY = 'couple_game_room_session_v1';

const NON_JSON_ERROR = '无法连接游戏后端接口（请确认已运行「启动游戏.bat」并通过 http://localhost:3456 访问）';
const NETWORK_ERROR = '连接后端服务失败！请确认「启动游戏.bat」的黑色窗口仍在运行，且浏览器地址是 http://localhost:3456';

const MQTT_TOPIC_PREFIX = 'couple-game-box-v1/room';
const MQTT_CDN_URLS = [
  'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js',
  'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'
];
const MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt'
];

let mqttLoadPromise = null;

function generateRandomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    return code;
  }
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function loadScript(src, timeoutMs = 9000) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    const timer = setTimeout(() => {
      script.remove();
      reject(new Error(`加载超时: ${src}`));
    }, timeoutMs);
    script.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error(`加载失败: ${src}`));
    };
    document.head.appendChild(script);
  });
}

async function loadMqttLib() {
  if (window.mqtt && typeof window.mqtt.connect === 'function') {
    return window.mqtt;
  }
  if (!mqttLoadPromise) {
    mqttLoadPromise = (async () => {
      let lastErr = null;
      for (const url of MQTT_CDN_URLS) {
        try {
          await loadScript(url);
          if (window.mqtt && typeof window.mqtt.connect === 'function') {
            return window.mqtt;
          }
        } catch (err) {
          lastErr = err;
        }
      }
      mqttLoadPromise = null;
      throw lastErr || new Error('无法加载云端联机组件，请检查网络连接');
    })();
  }
  return mqttLoadPromise;
}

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
    this.transport = 'unknown'; // 'unknown' | 'server' | 'cloud'
    this.roomCode = null;
    this.myRole = 'p1'; // 'p1' | 'p2'
    this.online = { p1: true, p2: true };
    this.connected = false;
    this.state = this.loadLocalState();
    this.listeners = new Set();
    this.eventSource = null;
    this.mqttClient = null;
    this.mqttRole = null;
    this.mqttRoomCode = null;
    this.onError = null;
    this._detectPromise = null;

    window.addEventListener('beforeunload', () => {
      this._publishOfflineSync();
    });
  }

  _publishOfflineSync() {
    if (this.mqttClient && this.mqttRoomCode && this.mqttRole) {
      try {
        const topic = `${MQTT_TOPIC_PREFIX}/${this.mqttRoomCode}/presence/${this.mqttRole}`;
        this.mqttClient.publish(topic, JSON.stringify({ online: false }), { qos: 0, retain: true });
      } catch {
        // ignore on unload
      }
    }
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
      transport: this.transport,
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

  async detectTransport() {
    if (this.transport === 'server' || this.transport === 'cloud') {
      return this.transport;
    }
    if (!this._detectPromise) {
      this._detectPromise = (async () => {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 1800);
          const resp = await fetch('/api/health', {
            cache: 'no-store',
            signal: controller.signal
          });
          clearTimeout(timer);
          if (resp.ok) {
            const text = await resp.text();
            const data = text ? JSON.parse(text) : null;
            if (data && data.ok === true) {
              this.transport = 'server';
              return 'server';
            }
          }
        } catch {
          // static host (e.g. GitHub Pages) or no local server
        }
        this.transport = 'cloud';
        return 'cloud';
      })();
    }
    return this._detectPromise;
  }

  async checkServerHealth() {
    const transport = await this.detectTransport();
    return {
      ok: true,
      transport,
      label: transport === 'server' ? '🟢 本地联机服务已连接' : '🟢 云端免服务器联机就绪'
    };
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
      } catch (err) {
        if (this.onError && err?.message) this.onError(err.message);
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

  _tryConnectSingleBroker(mqttLib, brokerUrl, code, role, timeoutMs = 7000) {
    return new Promise((resolve, reject) => {
      const presenceTopic = `${MQTT_TOPIC_PREFIX}/${code}/presence/${role}`;
      const clientId = `cgb_${code}_${role}_${Math.random().toString(36).slice(2, 8)}`;
      let settled = false;

      const client = mqttLib.connect(brokerUrl, {
        clientId,
        clean: true,
        connectTimeout: timeoutMs,
        reconnectPeriod: 3000,
        keepalive: 30,
        will: {
          topic: presenceTopic,
          payload: JSON.stringify({ online: false }),
          qos: 1,
          retain: true
        }
      });

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try { client.end(true); } catch { /* ignore */ }
        reject(new Error(`连接云端中继超时: ${brokerUrl}`));
      }, timeoutMs + 500);

      client.once('connect', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(client);
      });

      client.once('error', (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { client.end(true); } catch { /* ignore */ }
        reject(err || new Error(`连接云端中继失败: ${brokerUrl}`));
      });
    });
  }

  async connectCloudBroker(code, role) {
    this.closeStream();
    const mqttLib = await loadMqttLib();
    let client = null;
    let lastErr = null;
    for (const brokerUrl of MQTT_BROKERS) {
      try {
        client = await this._tryConnectSingleBroker(mqttLib, brokerUrl, code, role);
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!client) {
      throw new Error(lastErr?.message || '无法连接云端联机中继服务，请检查网络后再试');
    }

    const baseTopic = `${MQTT_TOPIC_PREFIX}/${code}`;
    const stateTopic = `${baseTopic}/state`;
    const presenceTopicBase = `${baseTopic}/presence/`;

    this.mqttClient = client;
    this.mqttRoomCode = code;
    this.mqttRole = role;
    this.connected = true;

    client.on('connect', () => {
      if (this.mqttClient !== client) return;
      this.connected = true;
      client.publish(`${presenceTopicBase}${role}`, JSON.stringify({ online: true }), {
        qos: 1,
        retain: true
      });
      this.emit();
    });

    client.on('close', () => {
      if (this.mqttClient !== client) return;
      this.connected = false;
      this.emit();
    });

    client.on('offline', () => {
      if (this.mqttClient !== client) return;
      this.connected = false;
      this.emit();
    });

    client.on('message', (topic, messageBuffer) => {
      if (this.mqttClient !== client) return;
      const text = messageBuffer ? messageBuffer.toString() : '';
      if (!text) return;

      if (topic === stateTopic) {
        try {
          const incoming = JSON.parse(text);
          if (incoming && incoming.players && incoming.games) {
            const isDifferentRoom = incoming.code && incoming.code !== this.state?.code;
            const isNewerOrEqual = (incoming.version || 0) >= (this.state?.version || 0);
            if (isDifferentRoom || isNewerOrEqual) {
              this.state = incoming;
              this.emit();
            }
          }
        } catch {
          // ignore malformed state
        }
        return;
      }

      if (topic.startsWith(presenceTopicBase)) {
        const who = topic.slice(presenceTopicBase.length);
        if (who === 'p1' || who === 'p2') {
          try {
            const pData = JSON.parse(text);
            this.online = {
              ...this.online,
              [who]: Boolean(pData?.online)
            };
            this.emit();
          } catch {
            // ignore malformed presence
          }
        }
      }
    });

    await new Promise((resolve) => {
      client.subscribe([stateTopic, `${presenceTopicBase}+`], { qos: 1 }, () => resolve());
    });

    return { client, stateTopic, presenceTopic: `${presenceTopicBase}${role}` };
  }

  async createRoom(role = 'p1', customCode = '') {
    const cleanCode = String(customCode || '').trim().toUpperCase();
    const chosenRole = role === 'p2' ? 'p2' : 'p1';
    const transport = await this.detectTransport();

    if (transport === 'server') {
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
      this.myRole = chosenRole;
      this.state = data.state;
      this.online = data.online || { p1: false, p2: false };
      this.saveRoomSession();
      this.connectStream();
      this.emit();
      return data.code;
    }

    // Cloud (serverless MQTT over WSS) mode
    if (cleanCode && !/^[A-Z0-9]{4,10}$/.test(cleanCode)) {
      throw new Error('自定义房间号需为 4~10 位字母或数字哦~');
    }
    const code = cleanCode || generateRandomRoomCode();
    const initialState = createInitialRoomState(code);
    const { client, stateTopic, presenceTopic } = await this.connectCloudBroker(code, chosenRole);

    this.mode = 'room';
    this.roomCode = code;
    this.myRole = chosenRole;
    this.state = initialState;
    this.online = { p1: chosenRole === 'p1', p2: chosenRole === 'p2' };
    this.connected = true;

    client.publish(stateTopic, JSON.stringify(initialState), { qos: 1, retain: true });
    client.publish(presenceTopic, JSON.stringify({ online: true }), { qos: 1, retain: true });

    this.saveRoomSession();
    this.emit();
    return code;
  }

  async joinRoom(code, role = 'p2') {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('请输入房间号');
    const chosenRole = role === 'p1' ? 'p1' : 'p2';
    const transport = await this.detectTransport();

    if (transport === 'server') {
      let resp;
      try {
        resp = await fetch(`/api/rooms/${encodeURIComponent(cleanCode)}`);
      } catch {
        throw new Error(NETWORK_ERROR);
      }
      const data = await parseApiResponse(resp, '加入房间失败');
      this.mode = 'room';
      this.roomCode = data.code;
      this.myRole = chosenRole;
      this.state = data.state;
      this.online = data.online || { p1: false, p2: false };
      this.saveRoomSession();
      this.connectStream();
      this.emit();
      return data.code;
    }

    // Cloud (serverless MQTT over WSS) mode
    const { client, stateTopic, presenceTopic } = await this.connectCloudBroker(cleanCode, chosenRole);

    const initialState = await new Promise((resolve, reject) => {
      let settled = false;
      const onMsg = (topic, buf) => {
        if (topic !== stateTopic || settled) return;
        try {
          const parsed = JSON.parse(buf.toString());
          if (parsed && parsed.players && parsed.games) {
            settled = true;
            clearTimeout(timer);
            client.off('message', onMsg);
            resolve(parsed);
          }
        } catch {
          // ignore malformed retained payload
        }
      };

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        client.off('message', onMsg);
        reject(new Error(`找不到房间号 ${cleanCode}，请确认对方已经创建了房间~`));
      }, 5000);

      client.on('message', onMsg);
      // Re-subscribe to trigger retained delivery if message raced subscribe ack
      client.subscribe(stateTopic, { qos: 1 });
    }).catch((err) => {
      this.closeStream();
      throw err;
    });

    this.mode = 'room';
    this.roomCode = cleanCode;
    this.myRole = chosenRole;
    this.state = initialState;
    this.online = { ...this.online, [chosenRole]: true };
    this.connected = true;

    client.publish(presenceTopic, JSON.stringify({ online: true }), { qos: 1, retain: true });
    this.saveRoomSession();
    this.emit();
    return cleanCode;
  }

  async setMyRole(role) {
    const nextRole = role === 'p2' ? 'p2' : 'p1';
    if (this.myRole === nextRole) return;
    this.myRole = nextRole;
    if (this.mode === 'room') {
      this.saveRoomSession();
      if (this.transport === 'cloud' && this.roomCode) {
        try {
          const { client, presenceTopic } = await this.connectCloudBroker(this.roomCode, nextRole);
          client.publish(presenceTopic, JSON.stringify({ online: true }), { qos: 1, retain: true });
        } catch (err) {
          if (this.onError) this.onError(err?.message || '切换身份失败');
        }
      } else {
        this.connectStream();
      }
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
    if (this.mqttClient) {
      const client = this.mqttClient;
      const roomCode = this.mqttRoomCode;
      const role = this.mqttRole;
      this.mqttClient = null;
      this.mqttRoomCode = null;
      this.mqttRole = null;
      try {
        if (roomCode && role && client.connected) {
          const topic = `${MQTT_TOPIC_PREFIX}/${roomCode}/presence/${role}`;
          client.publish(topic, JSON.stringify({ online: false }), { qos: 0, retain: true });
        }
        client.end(true);
      } catch {
        // ignore close errors
      }
    }
  }

  connectStream() {
    this.closeStream();
    if (this.mode !== 'room' || !this.roomCode || this.transport !== 'server') return;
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

    if (this.transport === 'cloud') {
      const result = applyGameAction(this.state, type, payload, this.myRole);
      if (result.error) {
        if (this.onError) this.onError(result.error);
        return { error: result.error };
      }
      this.state = result.state;
      this.emit();
      if (this.mqttClient && this.roomCode) {
        const stateTopic = `${MQTT_TOPIC_PREFIX}/${this.roomCode}/state`;
        try {
          this.mqttClient.publish(stateTopic, JSON.stringify(this.state), {
            qos: 1,
            retain: true
          });
        } catch {
          if (this.onError) this.onError('云端同步发送失败，正在重连...');
        }
      }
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
