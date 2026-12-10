// -----------------------------------------------------------------------------
// The robots of the Yarbo account: discovery, polling, commands and the scene
// triggers fired when a robot changes state or runs low on battery.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { buildDevice, FEATURE } from './devices/robot.js';
import { createYarboClient } from './yarbo.js';

const logger = createLogger({ name: 'fleet' });

export const ROBOT_STATE_CHANGED_TRIGGER = 'robot_state_changed';
export const ROBOT_BATTERY_LOW_TRIGGER = 'robot_battery_low';
export const SCENE_TRIGGER_KEYS = [ROBOT_STATE_CHANGED_TRIGGER, ROBOT_BATTERY_LOW_TRIGGER];

// Below this percentage a robot is "low": one event per descent.
export const BATTERY_LOW_THRESHOLD = 20;

export function createFleet(gladys, { clientFactory = createYarboClient } = {}) {
  let client = null;
  // external_id of the device -> { serial, name, battery, state, headType, low }
  const robots = new Map();

  const idsOf = (robot) => gladys.externalIds('robot', robot.serial);

  async function publish(robot, telemetry) {
    const ids = idsOf(robot);
    const previousState = robot.state;
    const wasLow = robot.low;
    Object.assign(robot, telemetry);
    robot.low = telemetry.battery !== null && telemetry.battery < BATTERY_LOW_THRESHOLD;

    const states = [{ device_feature_external_id: ids.feature(FEATURE.STATE), text: robot.state }];
    if (robot.battery !== null) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.BATTERY),
        state: robot.battery,
      });
    }
    await gladys.publishChangedStates(states, { heartbeat: 30 * 60 * 1000 });

    // Triggers are fired from observed changes only, never from a command we
    // received (a scene bound to the event would loop back into us).
    if (previousState !== undefined && previousState !== robot.state) {
      await gladys.publishSceneEvent(ROBOT_STATE_CHANGED_TRIGGER, {
        device: ids.device,
        robot: robot.name,
        state: robot.state,
        previous_state: previousState,
      });
    }
    if (robot.low && !wasLow) {
      await gladys.publishSceneEvent(ROBOT_BATTERY_LOW_TRIGGER, {
        device: ids.device,
        robot: robot.name,
        battery: robot.battery,
      });
    }
  }

  return {
    /** (Re)build the client from the config; forget the robots if unset. */
    configure(config) {
      client = isConfigured(config)
        ? clientFactory({
            email: config.email,
            password: config.password,
            baseUrl: config.api_base_url,
          })
        : null;
      if (!client) robots.clear();
    },

    get configured() {
      return client !== null;
    },

    /** List the robots of the account and return their discovery payloads. */
    async discover() {
      if (!client) return [];
      for (const found of await client.listRobots()) {
        const known = [...robots.values()].find((r) => r.serial === found.serial);
        const robot = known ?? { serial: found.serial, low: false };
        robot.name = found.name;
        robots.set(idsOf(robot).device, robot);
      }
      return [...robots.values()].map((robot) => buildDevice(gladys, robot));
    },

    list() {
      return [...robots.values()];
    },

    byDevice(externalId) {
      return robots.get(externalId);
    },

    /** Read one robot (or all) and publish states and triggers. */
    async refresh(externalId) {
      if (!client) return 0;
      const targets = externalId ? [robots.get(externalId)].filter(Boolean) : [...robots.values()];
      let done = 0;
      for (const robot of targets) {
        try {
          await publish(robot, await client.getTelemetry(robot.serial));
          done += 1;
        } catch (err) {
          // One unreachable robot must not hide the others.
          logger.error(`Refresh of ${robot.serial} failed: ${err.message}`);
        }
      }
      return done;
    },

    /** Send a command to a robot; false when the robot is unknown. */
    async command(externalId, cmd, payload) {
      const robot = robots.get(externalId);
      if (!client || !robot) return false;
      await client.sendCommand(robot.serial, cmd, payload);
      return true;
    },

    async testConnection() {
      if (!client) throw new Error('not configured');
      await client.login();
      return (await client.listRobots()).length;
    },
  };
}
