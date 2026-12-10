// Registry helpers: map Gladys commands on robot features to Yarbo commands.

import { FEATURE } from './robot.js';

// Yarbo command names, from the community yarbo-data-sdk.
export const COMMANDS = {
  RETURN_TO_CHARGE: 'return_to_charge',
  SET_HEADLIGHT: 'set_headlight',
};

/** Run the command a user gave on a feature; throws when it cannot. */
export async function handleSetValue(fleet, device, feature, value) {
  const key = feature.external_id.split(':').pop();
  let sent;
  if (key === FEATURE.HEADLIGHT) {
    sent = await fleet.command(device.external_id, COMMANDS.SET_HEADLIGHT, {
      state: value ? 1 : 0,
    });
  } else if (key === FEATURE.RETURN_TO_CHARGE) {
    sent = await fleet.command(device.external_id, COMMANDS.RETURN_TO_CHARGE);
  } else {
    throw new Error(`Feature ${feature.external_id} is read-only`);
  }
  if (!sent) throw new Error(`Unknown or unconfigured robot ${device.external_id}`);
}
