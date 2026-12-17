import { ZIFRA_API_BASE } from './authSession';

/** Bridge between React Native and the authenticated WebView page.
 * Requests are executed inside the page so the site's HttpOnly cookies are
 * automatically sent (SPEC.md 3.2/5.2).
 */

export interface ApiRequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

export interface ApiResponse<T = unknown> {
  status: number;
  body: T | null;
}

export interface BridgeMessage {
  kind: 'api';
  id: string;
  status: number;
  body: unknown;
  error?: string;
}

export interface ScriptRequest {
  id: string;
  url: string;
  method?: 'GET' | 'POST';
  body?: unknown;
}

export interface BridgeControllerDependencies {
  injectScript: (script: string) => void;
  baseUrl?: string;
  makeId?: () => string;
  timeoutMs?: number;
}

export interface BridgeController {
  request<T = unknown>(
    path: string,
    options?: ApiRequestOptions,
  ): Promise<ApiResponse<T>>;
  handleMessage(raw: unknown): boolean;
  pendingCount(): number;
  rejectAll(reason: Error): void;
}

function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${base}${cleanPath}`;
}

export function buildApiRequestScript(request: ScriptRequest): string {
  const {
    id,
    url,
    method = request.body === undefined ? 'GET' : 'POST',
    body,
  } = request;
  const hasBody = method !== 'GET' && body !== undefined;
  const bodyExpression = hasBody ? `,body:JSON.stringify(${JSON.stringify(body)})` : '';
  const contentType = hasBody
    ? ',headers:{"Content-Type":"application/json","Accept":"application/json"}'
    : ',headers:{"Accept":"application/json"}';

  return `(function(){var id=${JSON.stringify(id)};function post(m){if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage){window.ReactNativeWebView.postMessage(JSON.stringify(m));}}fetch(${JSON.stringify(url)},{method:${JSON.stringify(method)},credentials:"include"${contentType}${bodyExpression}}).then(function(r){return r.text().then(function(t){var b=null;if(t){try{b=JSON.parse(t);}catch(e){b={raw:t};}}post({__myvidget:true,kind:"api",id:id,status:r.status,body:b});});}).catch(function(e){post({__myvidget:true,kind:"api",id:id,status:0,body:null,error:String(e&&e.message||e)});});})(); true;`;
}

export function parseBridgeMessage(raw: unknown): BridgeMessage | null {
  if (typeof raw !== 'string') {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed)
  ) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  if (
    record.__myvidget !== true ||
    record.kind !== 'api' ||
    typeof record.id !== 'string' ||
    record.id === '' ||
    typeof record.status !== 'number' ||
    !Number.isFinite(record.status)
  ) {
    return null;
  }
  return {
    kind: 'api',
    id: record.id,
    status: record.status,
    body: record.body ?? null,
    ...(typeof record.error === 'string' ? { error: record.error } : {}),
  };
}

interface PendingEntry {
  resolve: (response: ApiResponse) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export function createWebViewBridgeController(
  dependencies: BridgeControllerDependencies,
): BridgeController {
  const {
    injectScript,
    baseUrl = ZIFRA_API_BASE,
    makeId = () => `req-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    timeoutMs = 15_000,
  } = dependencies;
  const pending = new Map<string, PendingEntry>();

  return {
    request<T = unknown>(
      path: string,
      options: ApiRequestOptions = {},
    ): Promise<ApiResponse<T>> {
      const id = makeId();
      return new Promise<ApiResponse<T>>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error('Превышено время ожидания ответа сайта'));
        }, timeoutMs);
        pending.set(id, {
          resolve: resolve as (response: ApiResponse) => void,
          reject,
          timer,
        });
        try {
          injectScript(
            buildApiRequestScript({
              id,
              url: joinUrl(baseUrl, path),
              ...(options.method ? { method: options.method } : {}),
              ...(options.body !== undefined ? { body: options.body } : {}),
            }),
          );
        } catch (error) {
          clearTimeout(timer);
          pending.delete(id);
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      });
    },

    handleMessage(raw: unknown): boolean {
      const message = parseBridgeMessage(raw);
      if (!message) {
        return false;
      }
      const entry = pending.get(message.id);
      if (!entry) {
        return false;
      }
      clearTimeout(entry.timer);
      pending.delete(message.id);
      if (message.status === 0) {
        entry.reject(new Error('Нет связи с сервером'));
      } else {
        entry.resolve({ status: message.status, body: message.body });
      }
      return true;
    },

    pendingCount(): number {
      return pending.size;
    },

    rejectAll(reason: Error): void {
      for (const entry of pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(reason);
      }
      pending.clear();
    },
  };
}
