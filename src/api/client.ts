import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { Env } from '../config/types';
import { getUrls } from '../config/urls';
import { getLogger } from '../utils/logger';

export type Service = 'core' | 'zap';

export class ApiClient {
  private coreClient: AxiosInstance;
  private zapClient: AxiosInstance;
  private apiKey: string;
  private logCurl: boolean;

  constructor(env: Env, apiKey: string, timeout: number, logCurl: boolean) {
    const urls = getUrls(env);
    this.apiKey = apiKey;
    this.logCurl = logCurl;

    this.coreClient = axios.create({
      baseURL: urls.core,
      timeout,
      headers: {
        'accept': 'application/json, text/plain, */*',
        'x-api-key': apiKey,
      },
    });

    this.zapClient = axios.create({
      baseURL: urls.zap,
      timeout,
      headers: {
        'accept': 'application/json, text/plain, */*',
      },
    });
  }

  async request<T = any>(
    service: Service,
    method: 'GET' | 'POST',
    path: string,
    params?: Record<string, any>,
    body?: any
  ): Promise<T> {
    const client = service === 'core' ? this.coreClient : this.zapClient;
    const logger = getLogger();

    const config: AxiosRequestConfig = { method, url: path, params };
    if (body) config.data = body;

    // Log curl
    const fullUrl = `${client.defaults.baseURL}${path}${params ? '?' + new URLSearchParams(params).toString() : ''}`;
    const headers: Record<string, string> = {
      'accept': 'application/json, text/plain, */*',
    };
    if (service === 'core') headers['x-api-key'] = this.apiKey;
    if (body) headers['Content-Type'] = 'application/json';
    logger.curl(method, fullUrl, headers, body);

    try {
      const response = await client.request<T>(config);
      return response.data;
    } catch (error: any) {
      // Handle 429 — single retry with 2s delay
      if (error.response?.status === 429) {
        logger.verbose('[429] Rate limited, retrying in 2s...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        try {
          const retryResponse = await client.request<T>(config);
          return retryResponse.data;
        } catch (retryError: any) {
          throw this.extractError(retryError);
        }
      }
      throw this.extractError(error);
    }
  }

  private extractError(error: any): Error {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Unknown API error';
    const status = error.response?.status || 0;
    const err = new Error(`[${status}] ${message}`);
    (err as any).statusCode = status;
    (err as any).apiMessage = message;
    return err;
  }
}
