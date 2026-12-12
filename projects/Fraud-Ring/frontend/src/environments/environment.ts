export interface AppEnvironment {
  production: boolean;
  apiBaseUrl: string;
  actuatorBaseUrl: string;
  appVersion: string;
}

const runtimeConfig = (globalThis as { __FRAUDRING_ENV__?: Partial<AppEnvironment> }).__FRAUDRING_ENV__;

export const environment: AppEnvironment = {
  production: false,
  apiBaseUrl: runtimeConfig?.apiBaseUrl ?? '/api/v1',
  actuatorBaseUrl: runtimeConfig?.actuatorBaseUrl ?? '/actuator',
  appVersion: '0.5.0-rc1',
};
