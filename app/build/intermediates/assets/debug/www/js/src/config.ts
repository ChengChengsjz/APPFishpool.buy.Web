namespace SmartHome.Config {
    const STORAGE_KEY = 'fishtank_config';

    function getDefaultConfig(): SmartHome.AppConfig {
        return {
            mode: 'onenet',
            onenet: {
                productId: '',
                deviceName: '',
                deviceKey: '',
                deviceId: ''
            },
            mqtt: {
                protocol: 'ws',
                broker: 'mqtts.heclouds.com',
                port: 8083,
                path: '/mqtt',
                clientId: '',
                username: '',
                password: '',
                tokenProduct: '',
                tokenDevice: '',
                tokenKey: '',
                subscribeTopic: '$sys/{pid}/{dname}/#',
                publishTopic: '$sys/{pid}/{dname}/dp/post/json',
                qos: 0,
                keepalive: 60,
                autoReconnect: true
            }
        };
    }

    export function loadConfig(): SmartHome.AppConfig {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as SmartHome.AppConfig;
                const defaults = getDefaultConfig();
                return {
                    mode: parsed.mode || defaults.mode,
                    onenet: { ...defaults.onenet, ...(parsed.onenet || {}) },
                    mqtt: { ...defaults.mqtt, ...(parsed.mqtt || {}) }
                };
            }
        } catch (e) {
            console.error('Failed to load config:', e);
        }
        return getDefaultConfig();
    }

    export function saveConfig(config: SmartHome.AppConfig): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        } catch (e) {
            console.error('Failed to save config:', e);
        }
    }

    export function resetConfig(): SmartHome.AppConfig {
        const defaults = getDefaultConfig();
        saveConfig(defaults);
        return defaults;
    }

    export function getMode(): 'onenet' | 'mqtt' {
        return loadConfig().mode;
    }

    export const DEFAULT_ONENET_BROKER = 'mqtts.heclouds.com';
    export const DEFAULT_ONENET_WS_PORT = 8083;
    export const DEFAULT_ONENET_WSS_PORT = 8084;
    export const DEFAULT_ONENET_API_BASE = 'http://api.onenet.hk.chinamobile.com';
}
