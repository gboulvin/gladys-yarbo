// Dashboard widget: one block per robot (live battery, state, return button).

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { COMMANDS } from './devices/index.js';
import { FEATURE } from './devices/robot.js';
import { STATES } from './yarbo.js';

export const ROBOTS_WIDGET = 'robots_status';
const ACTIONS = { RETURN_TO_CHARGE: 'return_to_charge' };

const STATE_STATUS = {
  [STATES.working]: {
    value: { en: 'Working', fr: 'Au travail', de: 'Arbeitet', es: 'Trabajando' },
    color: WIDGET_COLORS.INFO,
  },
  [STATES.charging]: {
    value: { en: 'Charging', fr: 'En charge', de: 'Lädt', es: 'Cargando' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [STATES.idle]: {
    value: { en: 'Idle', fr: 'Au repos', de: 'Bereit', es: 'En reposo' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  [STATES.error]: {
    value: { en: 'Error', fr: 'Erreur', de: 'Fehler', es: 'Error' },
    color: WIDGET_COLORS.DANGER,
  },
};

export const WIDGETS = {
  [ROBOTS_WIDGET]: {
    async get(gladys, { fleet }) {
      const components = [];
      for (const robot of fleet.list()) {
        const ids = gladys.externalIds('robot', robot.serial);
        components.push(
          {
            type: 'value',
            label: robot.name,
            icon: 'battery',
            device_feature: ids.feature(FEATURE.BATTERY),
          },
          {
            type: 'status',
            items: [
              {
                label: robot.name,
                icon: 'activity',
                ...(STATE_STATUS[robot.state] ?? STATE_STATUS[STATES.idle]),
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Return to charge',
              fr: 'Retour à la charge',
              de: 'Zur Ladestation',
              es: 'Volver a cargar',
            },
            icon: 'home',
            style: 'secondary',
            action: { key: ACTIONS.RETURN_TO_CHARGE, params: { device: ids.device } },
          },
        );
      }
      if (components.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No robot found: check the configuration.',
            fr: 'Aucun robot trouvé : vérifiez la configuration.',
            de: 'Kein Roboter gefunden: Konfiguration prüfen.',
            es: 'Ningún robot encontrado: revise la configuración.',
          },
        });
      }
      return { ttl_seconds: 120, components };
    },

    async action(_gladys, { fleet, actionKey, params }) {
      if (actionKey !== ACTIONS.RETURN_TO_CHARGE) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      if (!(await fleet.command(params.device, COMMANDS.RETURN_TO_CHARGE))) {
        throw new Error('Unknown robot');
      }
      return {
        en: 'The robot is heading back to its dock.',
        fr: 'Le robot retourne à sa base.',
        de: 'Der Roboter fährt zur Ladestation.',
        es: 'El robot vuelve a su base.',
      };
    },
  },
};

/** Nudge the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
