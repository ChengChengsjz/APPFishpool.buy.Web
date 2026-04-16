"use strict";
var SmartHome;
(function (SmartHome) {
    var Storage;
    (function (Storage) {
        const CACHE_PREFIX = 'fishtank_cache_';
        const DATASTREAMS_KEY = 'fishtank_datastreams';
        const MAX_CACHE_DAYS = 30;
        function getCacheKey(name) {
            return `${CACHE_PREFIX}${name}`;
        }
        function getDatastreamNames() {
            try {
                const raw = localStorage.getItem(DATASTREAMS_KEY);
                return raw ? JSON.parse(raw) : [];
            }
            catch {
                return [];
            }
        }
        function addDatastream(name) {
            const names = new Set(getDatastreamNames());
            names.add(name);
            localStorage.setItem(DATASTREAMS_KEY, JSON.stringify([...names]));
        }
        function pushDataPoint(name, value, timestamp) {
            const ts = timestamp || Date.now();
            addDatastream(name);
            const key = getCacheKey(name);
            let points = [];
            try {
                const raw = localStorage.getItem(key);
                if (raw)
                    points = JSON.parse(raw);
            }
            catch {
                points = [];
            }
            const existingIdx = points.findIndex(p => p.timestamp === ts);
            if (existingIdx >= 0) {
                points[existingIdx].value = value;
            }
            else {
                points.push({ timestamp: ts, value });
            }
            points.sort((a, b) => a.timestamp - b.timestamp);
            const cutoff = Date.now() - MAX_CACHE_DAYS * 24 * 60 * 60 * 1000;
            points = points.filter(p => p.timestamp >= cutoff);
            try {
                localStorage.setItem(key, JSON.stringify(points));
            }
            catch (e) {
                console.error('localStorage write error:', e);
            }
        }
        Storage.pushDataPoint = pushDataPoint;
        function getRange(name, from, to) {
            const key = getCacheKey(name);
            try {
                const raw = localStorage.getItem(key);
                if (!raw)
                    return [];
                const points = JSON.parse(raw);
                return points.filter(p => p.timestamp >= from && p.timestamp <= to);
            }
            catch {
                return [];
            }
        }
        Storage.getRange = getRange;
        function getAllDatastreams() {
            return getDatastreamNames();
        }
        Storage.getAllDatastreams = getAllDatastreams;
        function clearCache() {
            const names = getDatastreamNames();
            for (const name of names) {
                localStorage.removeItem(getCacheKey(name));
            }
            localStorage.removeItem(DATASTREAMS_KEY);
        }
        Storage.clearCache = clearCache;
        function trimOlderThan(days) {
            const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
            for (const name of getDatastreamNames()) {
                const key = getCacheKey(name);
                try {
                    const raw = localStorage.getItem(key);
                    if (!raw)
                        continue;
                    const points = JSON.parse(raw);
                    const trimmed = points.filter(p => p.timestamp >= cutoff);
                    localStorage.setItem(key, JSON.stringify(trimmed));
                }
                catch {
                    // ignore
                }
            }
        }
        Storage.trimOlderThan = trimOlderThan;
        function cacheFromMqttPayload(topic, payload) {
            try {
                const text = new TextDecoder().decode(payload);
                const data = JSON.parse(text);
                if (data.dp) {
                    for (const [name, entries] of Object.entries(data.dp)) {
                        if (Array.isArray(entries)) {
                            for (const entry of entries) {
                                const e = entry;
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
            }
            catch (e) {
                console.error('Failed to parse MQTT payload:', e);
            }
        }
        Storage.cacheFromMqttPayload = cacheFromMqttPayload;
    })(Storage = SmartHome.Storage || (SmartHome.Storage = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=storage.js.map