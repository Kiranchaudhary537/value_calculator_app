import * as fs from 'fs';
import * as path from 'path';
import { LogLevel } from '../config/types';

export class Logger {
  private logLevel: LogLevel;
  private logCurl: boolean;
  private logLines: string[] = [];

  constructor(logLevel: LogLevel, logCurl: boolean) {
    this.logLevel = logLevel;
    this.logCurl = logCurl;
  }

  verbose(message: string): void {
    if (this.logLevel === 'verbose') {
      console.log(message);
    }
    this.logLines.push(message);
  }

  summary(message: string): void {
    if (this.logLevel !== 'silent') {
      console.log(message);
    }
    this.logLines.push(message);
  }

  always(message: string): void {
    console.log(message);
    this.logLines.push(message);
  }

  error(message: string): void {
    console.error(message);
    this.logLines.push(`[ERROR] ${message}`);
  }

  skip(scenarioId: string, reason: string): void {
    const msg = `[SKIP] ${scenarioId}: ${reason}`;
    this.summary(msg);
  }

  curl(method: string, url: string, headers: Record<string, string>, body?: Record<string, unknown>): void {
    if (!this.logCurl) return;
    let cmd = `curl --request ${method} \\\n  --url '${url}'`;
    for (const [key, value] of Object.entries(headers)) {
      cmd += ` \\\n  -H '${key}: ${value}'`;
    }
    if (body) {
      cmd += ` \\\n  --data '${JSON.stringify(body)}'`;
    }
    this.verbose(`\n${cmd}`);
  }

  curlResponse(status: number, durationMs: number, errorMessage?: string): void {
    if (!this.logCurl) return;
    const duration = `${(durationMs / 1000).toFixed(2)}s`;
    if (errorMessage) {
      this.verbose(`  → ${status} FAIL (${duration}) ${errorMessage}\n`);
    } else {
      this.verbose(`  → ${status} OK (${duration})\n`);
    }
  }

  writeToFile(filePath: string): void {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, this.logLines.join('\n'), 'utf-8');
  }
}

// Singleton — set after config is loaded
let _logger: Logger;

export function initLogger(logLevel: LogLevel, logCurl: boolean): Logger {
  _logger = new Logger(logLevel, logCurl);
  return _logger;
}

export function getLogger(): Logger {
  if (!_logger) throw new Error('Logger not initialized. Call initLogger first.');
  return _logger;
}
