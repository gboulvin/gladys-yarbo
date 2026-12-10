import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createFleet } from '../src/fleet.js';
import { ROBOTS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const widget = WIDGETS[ROBOTS_WIDGET];

async function setup() {
  const gladys = createFakeGladys();
  const sent = [];
  const fleet = createFleet(gladys, {
    clientFactory: () => ({
      listRobots: async () => [{ serial: 'S1', name: 'Rex' }],
      getTelemetry: async () => ({ battery: 50, state: 'working', headType: 'mower' }),
      sendCommand: async (serial, cmd) => sent.push(cmd),
    }),
  });
  fleet.configure(normalizeConfig({ email: 'a', password: 'b', api_base_url: 'https://x.test' }));
  await fleet.discover();
  await fleet.refresh();
  return { gladys, fleet, sent };
}

test('the content is valid and its live tile references a published feature', async () => {
  const { gladys, fleet } = await setup();
  const content = await widget.get(gladys, { fleet });
  assert.deepEqual(validateWidgetContent(content), []);
  const tile = content.components.find((c) => c.device_feature);
  assert.equal(tile.device_feature, gladys.externalIds('robot', 'S1').feature('battery'));
});

test('without robots the widget explains what to do', async () => {
  const gladys = createFakeGladys();
  const fleet = createFleet(gladys);
  const content = await widget.get(gladys, { fleet });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the return button sends the command, an unknown action fails', async () => {
  const { gladys, fleet, sent } = await setup();
  const { action } = (await widget.get(gladys, { fleet })).components.find(
    (c) => c.type === 'button',
  );
  const toast = await widget.action(gladys, {
    fleet,
    actionKey: action.key,
    params: action.params,
  });
  assert.ok(toast.en.length <= 200);
  assert.deepEqual(sent, ['return_to_charge']);
  await assert.rejects(widget.action(gladys, { fleet, actionKey: 'x', params: {} }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
