import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createYarboClient, parseTelemetry, STATES } from '../src/yarbo.js';

const json = (status, body) => ({ ok: status < 400, status, json: async () => body });

test('parseTelemetry maps the documented fields and clamps the battery', () => {
  assert.deepEqual(
    parseTelemetry({
      BatteryMSG: { capacity: 140 },
      StateMSG: { working_state: 1 },
      HeadMsg: { head_type: 3 },
    }),
    { battery: 100, state: STATES.working, headType: 'mower' },
  );
  assert.equal(parseTelemetry({}).battery, null);
  assert.equal(parseTelemetry({}).state, STATES.idle);
});

test('the client logs in once, lists robots and re-logs in after a 401', async () => {
  const calls = [];
  let robotsCalls = 0;
  const fetchImpl = async (url, init) => {
    calls.push(`${init.method} ${url}`);
    if (url.endsWith('/auth/login')) return json(200, { token: `t${calls.length}` });
    robotsCalls += 1;
    return robotsCalls === 1
      ? json(401, {})
      : json(200, { robots: [{ serial: 'S1', name: 'Rex' }] });
  };
  const client = createYarboClient({
    email: 'a',
    password: 'b',
    baseUrl: 'https://x.test',
    fetchImpl,
  });
  assert.deepEqual(await client.listRobots(), [{ serial: 'S1', name: 'Rex' }]);
  assert.equal(calls.filter((c) => c.includes('/auth/login')).length, 2);
});

test('a failing request throws a YarboError carrying the status', async () => {
  const fetchImpl = async (url) =>
    url.endsWith('/auth/login') ? json(200, { token: 't' }) : json(500, {});
  const client = createYarboClient({
    email: 'a',
    password: 'b',
    baseUrl: 'https://x.test',
    fetchImpl,
  });
  await assert.rejects(client.getTelemetry('S1'), (err) => err.status === 500);
});
