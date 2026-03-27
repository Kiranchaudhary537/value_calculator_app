import { Env } from './types';

interface ServiceUrls {
  core: string;
  zap: string;
}

const URL_MAP: Record<Env, ServiceUrls> = {
  staging: {
    core: 'https://staging.dzap.io/v1',
    zap: 'https://zaps.dzap.io/v1',
  },
  production: {
    core: 'https://api.dzap.io/v1',
    zap: 'https://zap.dzap.io/v1',
  },
  development: {
    core: 'http://localhost:8080/v1',
    zap: 'http://localhost:8081/v1',
  },
};

export function getUrls(env: Env): ServiceUrls {
  return URL_MAP[env];
}
