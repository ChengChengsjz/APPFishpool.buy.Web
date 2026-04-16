namespace SmartHome.Storage {
    const CACHE_PREFIX = 'fishtank_cache_';
    const DATASTREAMS_KEY = 'fishtank_datastreams';
    const MAX_CACHE_DAYS = 30;

    function getCacheKey(name: string): string {
        return `${CACHE_PREFIX}${name}`;
    }

    function getDatastreamNames(): string[] {
        try {
            const raw = localStorage.getItem(DATASTREAMS_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    }

    function addDatastream(name: string): void {
        const names = new Set(getDatastreamNames());
        names.add(name);
        localStorage.setItem(DATASTREAMS_KEY, JSON.stringify([...names]));
    }

    export function pushDataPoint(name: string, value: number, timestamp?: number): void {
        const ts = timestamp || Date.now();
        addDatastream(name);

        const key = getCacheKey(name);
        let points: SmartHome.DataPoint[] = [];
        try {
            const raw = localStorage.getItem(key);
            if (raw) points = JSON.parse(raw);
        } catch {
            points = [];
        }

        const existingIdx = points.findIndex(p => p.timestamp === ts);
        if (existingIdx >= 0) {
            points[existingIdx].value = value;
        } else {
            points.push({ timestamp: ts, value });
        }

        points.sort((a, b) => a.timestamp - b.timestamp);

        const cutoff = Date.now() - MAX_CACHE_DAYS * 24 * 60 * 60 * 1000;
        points = points.filter(p => p.timestamp >= cutoff);

        try {
            localStorage.setItem(key, JSON.stringify(points));
        } catch (e) {
            console.error('localStorage write error:', e);
        }
    }

    export function getRange(name: string, from: number, to: number): SmartHome.DataPoint[] {
        const key = getCacheKey(name);
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return [];
            const points: SmartHome.DataPoint[] = JSON.parse(raw);
            return points.filter(p => p.timestamp >= from && p.timestamp <= to);
        } catch {
            return [];
        }
    }

    export function getAllDatastreams(): string[] {
        return getDatastreamNames();
    }

    export function clearCache(): void {
        const names = getDatastreamNames();
        for (const name of names) {
            localStorage.removeItem(getCacheKey(name));
        }
        localStorage.removeItem(DATASTREAMS_KEY);
    }

    export function trimOlderThan(days: number): void {
        const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
        for (const name of getDatastreamNames()) {
            const key = getCacheKey(name);
            try {
                const raw = localStorage.getItem(key);
                if (!raw) continue;
                const points: SmartHome.DataPoint[] = JSON.parse(raw);
                const trimmed = points.filter(p => p.timestamp >= cutoff);
                localStorage.setItem(key, JSON.stringify(trimmed));
            } catch {
                // ignore
            }
        }
    }

    export function cacheFromMqttPayload(topic: string, payload: Uint8Array): void {
        try {
            const text = new TextDecoder().decode(payload);
            const data = JSON.parse(text);

            if (data.dp) {
                for (const [name, entries] of Object.entries(data.dp as Record<string, unknown>)) {
                    if (Array.isArray(entries)) {
                        for (const entry of entries) {
                            const e = entry as { v?: unknown; t?: string };
                            const val = typeof e.v === 'number'
                                ? e.v
                                : parseFloat(String(e.v));
                            const ts = e.t ? new Date(e.t).getTime() : Date.now();
                            if (!isNaN(val)) {
                                pushDataPoint(name, val, ts);
                            }
                        }
                    }
                }
            }
        } catch (e) {
            console.error('Failed to parse MQTT payload:', e);
        }
    }
}
