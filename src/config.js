// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // Base URL of the Yarbo cloud REST API. Yarbo publishes no official API:
  // the URL is a setting so it can be corrected without a new release.
  api_base_url: '',
  // Seconds between two refreshes of the robots (Gladys polls once a minute).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    api_base_url: String(raw.api_base_url ?? '')
      .trim()
      .replace(/\/+$/, ''),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

export const isConfigured = (config) =>
  Boolean(config.email && config.password && config.api_base_url);
