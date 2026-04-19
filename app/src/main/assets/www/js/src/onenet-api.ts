namespace SmartHome.OneNetAPI {
    const API_BASE = 'https://iot-api.heclouds.com';

    let config: SmartHome.AppConfig | null = null;
    let pollingTimer: number | null = null;
    let deviceOnline = false;
    let isInitialized = false;
    const onDataCallbacks: ((data: Record<string, unknown>, isOnline: boolean) => void)[] = [];
    const onErrorCallbacks: ((err: string) => void)[] = [];

    export function init(cfg: SmartHome.AppConfig): void {
        config = cfg;
        isInitialized = true;
    }

    export function stop(): void {
        if (pollingTimer) {
            clearInterval(pollingTimer);
            pollingTimer = null;
        }
    }

    export function startPolling(intervalMs: number): void {
        if (pollingTimer) {
            clearInterval(pollingTimer);
        }
        fetchData();
        pollingTimer = window.setInterval(() => fetchData(), intervalMs);
    }

    export async function fetchData(): Promise<Record<string, unknown> | null> {
        if (!config) return null;

        try {
            const token = config.token;
            const cacheBuster = `_t=${Date.now()}`;

            const url = `${API_BASE}/thingmodel/query-device-property?product_id=${config.productId}&device_name=${config.deviceName}&${cacheBuster}`;
            const statusUrl = `${API_BASE}/device/detail?product_id=${config.productId}&device_name=${config.deviceName}&${cacheBuster}`;

            const [response, statusResponse] = await Promise.all([
                fetch(url, { method: 'GET', headers: { 'Authorization': token }, cache: 'no-store' }),
                fetch(statusUrl, { method: 'GET', headers: { 'Authorization': token }, cache: 'no-store' }).catch(() => null)
            ]);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('OneNET property fetch failed:', response.status, errorText);
                if (response.status === 406) {
                    const titleMatch = errorText.match(/<title>(.*?)<\/title>/i);
                    const title = titleMatch ? titleMatch[1] : '服务器拒绝请求(406)';
                    throw new Error(`属性请求被拒绝(406): ${title}`);
                }
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            const result = await response.json() as SmartHome.OneNETPropertyResponse;
            console.log('OneNET property response:', JSON.stringify(result));

            if (result.code !== 0) {
                console.error('OneNET API error:', result.code, result.msg);
                throw new Error(`API错误(${result.code}): ${result.msg}`);
            }

            const data: Record<string, unknown> = {};
            if (result.data && Array.isArray(result.data)) {
                console.log('OneNET properties count:', result.data.length);
                result.data.forEach(item => {
                    console.log('OneNET property:', item.identifier, '=', item.value);
                    let val: unknown = item.value;
                    if (val === 'true') val = true;
                    else if (val === 'false') val = false;
                    else if (typeof val === 'string' && val !== '' && !isNaN(Number(val))) {
                        val = Number(val);
                    }
                    data[item.identifier] = val;
                });
            }

            // Parse device status
            let isOnline = false;
            if (statusResponse && statusResponse.ok) {
                const statusResult = await statusResponse.json() as SmartHome.OneNETDeviceStatusResponse;
                console.log('OneNET status response:', JSON.stringify(statusResult));
                if (statusResult.code === 0 && statusResult.data) {
                    const status = statusResult.data.status;
                    console.log('OneNET device status:', status);
                    isOnline = status == 1 || status === '在线' || status == 2;
                }
            }

            deviceOnline = isOnline;
            console.log('OneNET fetch complete - deviceOnline:', isOnline, 'dataKeys:', Object.keys(data));

            onDataCallbacks.forEach(cb => {
                try { cb(data, isOnline); } catch (e) { console.error('onData callback error:', e); }
            });

            return data;
        } catch (err) {
            console.error('OneNET API fetch error:', err);
            onErrorCallbacks.forEach(cb => {
                try { cb((err as Error).message); } catch (e) { /* ignore */ }
            });
            return null;
        }
    }

    export async function setProperty(params: Record<string, unknown>): Promise<boolean> {
        if (!config) return false;

        try {
            const token = config.token;

            const response = await fetch(`${API_BASE}/thingmodel/set-device-property`, {
                method: 'POST',
                headers: {
                    'Authorization': token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    product_id: config.productId,
                    device_name: config.deviceName,
                    params: params
                })
            });

            const result = await response.json() as SmartHome.OneNETSetPropertyResponse;
            return result.code === 0;
        } catch (err) {
            console.error('OneNET API setProperty error:', err);
            return false;
        }
    }

    export function isOnline(): boolean {
        return deviceOnline;
    }

    export function getIsInitialized(): boolean {
        return isInitialized;
    }

    export function onData(callback: (data: Record<string, unknown>, isOnline: boolean) => void): void {
        onDataCallbacks.push(callback);
    }

    export function onError(callback: (err: string) => void): void {
        onErrorCallbacks.push(callback);
    }
}
