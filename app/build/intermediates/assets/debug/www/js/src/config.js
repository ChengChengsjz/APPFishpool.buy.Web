"use strict";
var SmartHome;
(function (SmartHome) {
    var Config;
    (function (Config) {
        const STORAGE_KEY = 'fishtank_config';
        function getDefaultConfig() {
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
        function loadConfig() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    const defaults = getDefaultConfig();
                    return {
                        mode: parsed.mode || defaults.mode,
                        onenet: { ...defaults.onenet, ...(parsed.onenet || {}) },
                        mqtt: { ...defaults.mqtt, ...(parsed.mqtt || {}) }
                    };
                }
            }
            catch (e) {
                console.error('Failed to load config:', e);
            }
            return getDefaultConfig();
        }
        Config.loadConfig = loadConfig;
        function saveConfig(config) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
            }
            catch (e) {
                console.error('Failed to save config:', e);
            }
        }
        Config.saveConfig = saveConfig;
        function resetConfig() {
            const defaults = getDefaultConfig();
            saveConfig(defaults);
            return defaults;
        }
        Config.resetConfig = resetConfig;
        function getMode() {
            return loadConfig().mode;
        }
        Config.getMode = getMode;
        Config.DEFAULT_ONENET_BROKER = 'mqtts.heclouds.com';
        Config.DEFAULT_ONENET_WS_PORT = 8083;
        Config.DEFAULT_ONENET_WSS_PORT = 8084;
        Config.DEFAULT_ONENET_API_BASE = 'http://api.onenet.hk.chinamobile.com';
    })(Config = SmartHome.Config || (SmartHome.Config = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=config.js.map