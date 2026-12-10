// Entry point: SDK wiring only. Handlers are registered BEFORE connect().

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { handleSetValue } from './src/devices/index.js';
import { createFleet } from './src/fleet.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const fleet = createFleet(gladys);
let config = normalizeConfig();

// Poll ticks drift by a few ms: a read due within the next half-minute runs now.
const POLL_TOLERANCE_MS = 30_000;
let lastRefresh = 0;

async function applyConfig(raw) {
  config = normalizeConfig(raw);
  fleet.configure(config);
  if (!fleet.configured) {
    await gladys.setConnectionStatus(false, {
      en: 'Enter your Yarbo account and API address in the configuration.',
      fr: "Renseignez votre compte Yarbo et l'adresse de l'API dans la configuration.",
      de: 'Yarbo-Konto und API-Adresse in der Konfiguration eintragen.',
      es: 'Introduzca su cuenta Yarbo y la dirección de la API en la configuración.',
    });
    return;
  }
  await gladys.publishDiscoveredDevices(await fleet.discover());
  await fleet.refresh();
  lastRefresh = Date.now();
  refreshWidgets(gladys);
  await gladys.setConnectionStatus(true);
}

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(await fleet.discover());
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id}`);
  await handleSetValue(fleet, device, feature, value);
});

gladys.onPoll(async (device) => {
  // One cloud read per interval, whichever robot Gladys polls first.
  if (Date.now() - lastRefresh < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) return;
  lastRefresh = Date.now();
  await fleet.refresh(device.external_id);
});

// Manifest action: the "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  if (!fleet.configured) {
    return {
      en: 'Fill in the account and API address first.',
      fr: "Renseignez d'abord le compte et l'adresse de l'API.",
      de: 'Zuerst Konto und API-Adresse eintragen.',
      es: 'Primero introduzca la cuenta y la dirección de la API.',
    };
  }
  try {
    const count = await fleet.testConnection();
    return {
      en: `Connected: ${count} robot(s) found.`,
      fr: `Connecté : ${count} robot(s) trouvé(s).`,
      de: `Verbunden: ${count} Roboter gefunden.`,
      es: `Conectado: ${count} robot(s) encontrado(s).`,
    };
  } catch (err) {
    logger.error(`Connection test failed: ${err.message}`);
    return {
      en: 'Connection failed: check the account and the API address.',
      fr: "Échec de la connexion : vérifiez le compte et l'adresse de l'API.",
      de: 'Verbindung fehlgeschlagen: Konto und API-Adresse prüfen.',
      es: 'Conexión fallida: compruebe la cuenta y la dirección de la API.',
    };
  }
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fleet, fields }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, fleet }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { fleet, actionKey, params, settings }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  try {
    await applyConfig(newConfig);
  } catch (err) {
    logger.error(`Applying the configuration failed: ${err.message}`);
    await gladys.setConnectionStatus(false).catch(() => {});
  }
});

gladys.on('connected', async () => {
  try {
    await applyConfig(await gladys.getConfig());
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, {
        en: 'Could not reach the Yarbo cloud, check the integration logs.',
        fr: "Le cloud Yarbo est injoignable, consultez les logs de l'intégration.",
        de: 'Yarbo-Cloud nicht erreichbar, Logs der Integration prüfen.',
        es: 'No se pudo acceder a la nube de Yarbo, revise los registros.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => logger.info(`Received ${signal} -> graceful shutdown`));

logger.info('Starting the Yarbo integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
