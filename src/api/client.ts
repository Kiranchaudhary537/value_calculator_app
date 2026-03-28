import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { Env, ApiError } from '../config/types';
import { getUrls } from '../config/urls';
import { getLogger } from '../utils/logger';

export type Service = 'core' | 'zap';

interface ApiErrorResponse {
  message?: string;
  error?: string;
}

export class ApiClient {
  private coreClient: AxiosInstance;
  private zapClient: AxiosInstance;
  private apiKey: string | undefined;

  constructor(env: Env, apiKey: string | undefined, timeout: number, logCurl: boolean) {
    const urls = getUrls(env);
    this.apiKey = apiKey || undefined;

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

  async request<T>(
    service: Service,
    method: 'GET' | 'POST',
    path: string,
    params?: Record<string, string | number | boolean>,
    body?: Record<string, unknown>
  ): Promise<T> {
    const client = service === 'core' ? this.coreClient : this.zapClient;
    const logger = getLogger();

    const config: AxiosRequestConfig = { method, url: path, params };
    if (body) config.data = body;

    const fullUrl = `${client.defaults.baseURL}${path}${params ? '?' + new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString() : ''}`;
    const headers: Record<string, string> = {
      'accept': 'application/json, text/plain, */*',
    };
    if (service === 'core' && this.apiKey) headers['x-api-key'] = this.apiKey;
    if (body) headers['Content-Type'] = 'application/json';
    logger.curl(method, fullUrl, headers, body);

    const startTime = Date.now();
    try {
      const response = await client.request<T>(config);
      const durationMs = Date.now() - startTime;
      logger.curlResponse(response.status, durationMs);
      return response.data;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const axiosErr = error as AxiosError<ApiErrorResponse>;

      if (axiosErr.response?.status === 429) {
        logger.verbose('[429] Rate limited, retrying in 2s...');
        await new Promise(resolve => setTimeout(resolve, 2000));
        try {
          const retryResponse = await client.request<T>(config);
          logger.curlResponse(retryResponse.status, Date.now() - startTime);
          return retryResponse.data;
        } catch (retryError) {
          throw this.extractError(retryError as AxiosError<ApiErrorResponse>, durationMs);
        }
      }
      throw this.extractError(axiosErr, durationMs);
    }
  }

  private extractError(error: AxiosError<ApiErrorResponse>, durationMs: number): ApiError {
    const logger = getLogger();
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Unknown API error';
    const status = error.response?.status || 0;
    logger.curlResponse(status, durationMs, message);
    return new ApiError(status, message);
  }
}
