import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import {
  createFleet,
  ROBOT_BATTERY_LOW_TRIGGER,
  ROBOT_STATE_CHANGED_TRIGGER,
} from '../src/fleet.js';
import { handleSetValue } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ email: 'a', password: 'b', api_base_url: 'https://x.test' });

function setup() {
  const gladys = createFakeGladys();
  const sent = [];
  let telemetry = { battery: 80, state: 'idle', headType: 'mower' };
  const fleet = createFleet(gladys, {
    clientFactory: () => ({
      login: async () => {},
      listRobots: async () => [{ serial: 'S1', name: 'Rex' }],
      getTelemetry: async () => telemetry,
      sendCommand: async (serial, cmd, payload) => sent.push({ serial, cmd, payload }),
    }),
  });
  fleet.configure(config);
  return { gladys, fleet, sent, setTelemetry: (t) => (telemetry = { ...telemetry, ...t }) };
}

test('without credentials nothing is discovered', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet(gladys);
  fleet.configure(normalizeConfig());
  assert.deepEqual(await fleet.discover(), []);
});

test('Gladys accepts the discovery payload, features carry every mandatory column', async () => {
  const { gladys, fleet } = setup();
  const devices = await fleet.discover();
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
  }
});

test('the external id is built from the serial, not the name', async () => {
  const { gladys, fleet } = setup();
  const [device] = await fleet.discover();
  assert.equal(device.external_id, gladys.externalIds('robot', 'S1').device);
});

test('refresh publishes battery and state, then fires state and low-battery triggers', async () => {
  const { gladys, fleet, setTelemetry } = setup();
  await fleet.discover();
  await fleet.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read fires nothing');
  setTelemetry({ state: 'working', battery: 15 });
  await fleet.refresh();
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys, [ROBOT_STATE_CHANGED_TRIGGER, ROBOT_BATTERY_LOW_TRIGGER]);
  await fleet.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 2, 'low battery fires once per descent');

  for (const event of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === event.key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const key of Object.keys(event.data)) {
      assert.ok(declared.includes(key), `data.${key} is not declared in ${event.key}`);
    }
  }
});

test('feature commands become Yarbo commands; read-only features are refused', async () => {
  const { gladys, fleet, sent } = setup();
  const [device] = await fleet.discover();
  const feature = (key) => device.features.find((f) => f.external_id.endsWith(`:${key}`));
  await handleSetValue(fleet, device, feature('headlight'), 1);
  await handleSetValue(fleet, device, feature('return-to-charge'), 1);
  assert.deepEqual(
    sent.map((s) => s.cmd),
    ['set_headlight', 'return_to_charge'],
  );
  await assert.rejects(handleSetValue(fleet, device, feature('battery'), 1), /read-only/);
  assert.ok(gladys);
});

test('scene actions return the declared outputs', async () => {
  const { gladys, fleet, sent } = setup();
  const [device] = await fleet.discover();
  const ctx = (fields) => ({ fleet, fields });
  assert.deepEqual(
    await SCENE_ACTIONS.return_to_charge(gladys, ctx({ device: device.external_id })),
    { sent: true },
  );
  assert.deepEqual(
    await SCENE_ACTIONS.set_headlight(gladys, ctx({ device: device.external_id, state: 'off' })),
    { sent: true },
  );
  assert.equal(sent.at(-1).payload.state, 0);
  assert.deepEqual(await SCENE_ACTIONS.return_to_charge(gladys, ctx({ device: 'ext:nope' })), {
    sent: false,
  });
  assert.deepEqual(await SCENE_ACTIONS.refresh_robots(gladys, ctx({})), { refreshed: 1 });
  for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
    assert.ok(handler && manifest.scene_actions.some((a) => a.key === key));
  }
});
