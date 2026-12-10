// Scene actions (manifest `scene_actions`). Fields arrive resolved; outputs are
// scalars. Throwing fails this action only. Scene TRIGGERS are fired by the
// fleet (src/fleet.js).

import { COMMANDS } from './devices/index.js';

export const SCENE_ACTIONS = {
  async return_to_charge(_gladys, { fleet, fields }) {
    const sent = await fleet.command(fields.device, COMMANDS.RETURN_TO_CHARGE);
    return { sent };
  },

  async set_headlight(_gladys, { fleet, fields }) {
    const sent = await fleet.command(fields.device, COMMANDS.SET_HEADLIGHT, {
      state: fields.state === 'on' ? 1 : 0,
    });
    return { sent };
  },

  async refresh_robots(_gladys, { fleet }) {
    return { refreshed: await fleet.refresh() };
  },
};
