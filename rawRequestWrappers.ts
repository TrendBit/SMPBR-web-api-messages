import { type apiUploadProgress } from "../common-types/Utility";
import { ApiConnectionError, type apiMessageOptions, type onUploadProgressType } from "./apiMessageBase";

export function sendXMLHttpRequest(
    options: apiMessageOptions,
    url: string,
    method: string,
    data: BodyInit | undefined,
    timeout: number,
    contentType: string,
    headers: Record<string, string>,
    onProgress?: onUploadProgressType
): Promise<Response> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        xhr.withCredentials = false;
        xhr.timeout = timeout;
        xhr.setRequestHeader("Accept", "*/*");
        xhr.setRequestHeader("Accept-Language", "cs,sk;q=0.8,en-US;q=0.5,en;q=0.3");
        xhr.setRequestHeader("Content-Type", contentType);
        for (const [headerName, headerValue] of Object.entries(headers)) {
            xhr.setRequestHeader(headerName, headerValue);
        }

        const timeStarted = Date.now()
        const relativeTimeStarted = performance.now()
        let loaded = 0;
        let total = 0;
        let done = false;
        let lastBytes = 0;
        let lastTime = relativeTimeStarted

        const emitProgress = () => {
            const now = performance.now();
            const elapsed = (now - lastTime) / 1000;
            const current = done && total > 0 ? total : loaded;
            const bytesPerSecond = elapsed > 0 ? (current - lastBytes) / elapsed : 0;
            lastBytes = current;
            lastTime = now;
            onProgress?.({
                loaded: current,
                total: total,
                percent: total > 0 ? (current / total) * 100 : 0,
                bytesPerSecond: bytesPerSecond,
                done: done,
                timeStarted: timeStarted,
                timeRemaining: ((total - current) / bytesPerSecond) * 1000,
                timeElapsed: now - relativeTimeStarted
            });
        };
        let intervalId : number | undefined = undefined
        if (onProgress !== undefined) {
            intervalId = window.setInterval(emitProgress, 1000);
        }

        const finish = () => {
            if (intervalId !== undefined) {
                window.clearInterval(intervalId);
            }
        };

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                total = event.total;
            }
            loaded = event.loaded;
        };

        xhr.upload.onload = () => {
            done = true;
            if (total > 0) {
                loaded = total;
            }
            emitProgress();
        };

        xhr.onload = () => {
            done = true;
            if (total > 0) {
                loaded = total;
            }
            emitProgress();
            finish();

            try {
                const headers = new Headers();
                for (const line of xhr.getAllResponseHeaders().trim().split(/[\r\n]+/)) {
                    const separator = line.indexOf(":");
                    if (separator > 0) {
                        headers.append(line.slice(0, separator).trim(), line.slice(separator + 1).trim());
                    }
                }
                const body = xhr.responseText !== "" && xhr.status !== 204 && xhr.status !== 205 && xhr.status !== 304
                    ? xhr.responseText
                    : null;
                resolve(new Response(body, {
                    status: xhr.status,
                    statusText: xhr.statusText,
                    headers: headers
                }));
            } catch (error) {
                reject(new ApiConnectionError(options));
            }
        };

        xhr.onerror = () => {
            finish();
            reject(new ApiConnectionError(options));
        };

        xhr.ontimeout = () => {
            finish();
            reject(new ApiConnectionError(options));
        };

        xhr.onabort = () => {
            finish();
            reject(new ApiConnectionError(options));
        };

        xhr.send((data ?? null) as XMLHttpRequestBodyInit | null);
    });
}

export function sendFetchRequest(
    options: apiMessageOptions,
    url: string,
    method: string,
    data: BodyInit | undefined,
    timeout: number,
    contentType: string,
    headers: Record<string, string>,
): Promise<Response> {
    return fetch(url, {
        "credentials": "omit",
        "headers": {
            "Accept": "*/*",
            "Accept-Language": "cs,sk;q=0.8,en-US;q=0.5,en;q=0.3",
            "Content-Type": contentType,
            ...headers
        },
        "body": data,
        "method": method,
        "mode": "cors",
        signal: AbortSignal.timeout( timeout )
    });
}
