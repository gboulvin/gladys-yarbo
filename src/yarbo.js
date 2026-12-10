// -----------------------------------------------------------------------------
// Yarbo cloud client.
//
// IMPORTANT: Yarbo publishes no official API. The names below (telemetry
// fields BatteryMSG.capacity, StateMSG.working_state, HeadMsg.head_type and the
// command names) come from the community library `yarbo-data-sdk`; the REST
// paths in ENDPOINTS are NOT verified against the real service. They live in
// one table so they can be corrected in one place. Tests never touch the
// network: `fetchImpl` is injected.
// -----------------------------------------------------------------------------

export const ENDPOINTS = {
  login: '/auth/login',
  robots: '/robots',
  telemetry: (serial) => `/robots/${encodeURIComponent(serial)}/telemetry`,
  command: (serial) => `/robots/${encodeURIComponent(serial)}/commands`,
};

// HeadMsg.head_type values documented by the community library.
export const HEAD_TYPES = { 1: 'snow_blower', 2: 'blower', 3: 'mower', 5: 'mower_pro' };

// StateMSG.working_state is a number on the wire; the labels are ours.
export const STATES = { idle: 'idle', working: 'working', charging: 'charging', error: 'error' };

export class YarboError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'YarboError';
    this.status = status;
  }
}

/** Normalize a raw telemetry payload to the fields the integration uses. */
export function parseTelemetry(raw = {}) {
  const battery = Number(raw.BatteryMSG?.capacity);
  const working = Number(raw.StateMSG?.working_state);
  const head = Number(raw.HeadMsg?.head_type);
  return {
    battery: Number.isFinite(battery) ? Math.min(100, Math.max(0, battery)) : null,
    state:
      working === 1
        ? STATES.working
        : working === 2
          ? STATES.charging
          : working === 3
            ? STATES.error
            : STATES.idle,
    headType: HEAD_TYPES[head] ?? 'unknown',
  };
}

export function createYarboClient({ email, password, baseUrl, fetchImpl = fetch }) {
  let token = null;

  async function request(path, { method = 'GET', body, retry = true } = {}) {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401 && retry && path !== ENDPOINTS.login) {
      await login();
      return request(path, { method, body, retry: false });
    }
    if (!response.ok) {
      throw new YarboError(`Yarbo cloud answered HTTP ${response.status}`, response.status);
    }
    return response.json();
  }

  async function login() {
    const data = await request(ENDPOINTS.login, { method: 'POST', body: { email, password } });
    token = data.token ?? data.access_token;
    if (!token) {
      throw new YarboError('Yarbo cloud login returned no token');
    }
  }

  return {
    login,
    async listRobots() {
      if (!token) await login();
      const data = await request(ENDPOINTS.robots);
      return (data.robots ?? data ?? []).map((r) => ({
        serial: String(r.serial ?? r.sn),
        name: String(r.name ?? r.serial ?? r.sn),
      }));
    },
    async getTelemetry(serial) {
      if (!token) await login();
      return parseTelemetry(await request(ENDPOINTS.telemetry(serial)));
    },
    async sendCommand(serial, cmd, payload = {}) {
      if (!token) await login();
      await request(ENDPOINTS.command(serial), { method: 'POST', body: { cmd, ...payload } });
    },
  };
}
