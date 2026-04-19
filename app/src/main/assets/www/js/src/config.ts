namespace SmartHome.Config {
    const STORAGE_KEY = 'fishtank_config';

    function getDefaultConfig(): SmartHome.AppConfig {
        return {
            productId: '',
            deviceName: '',
            token: ''
        };
    }

    export function loadConfig(): SmartHome.AppConfig {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as SmartHome.AppConfig;
                const defaults = getDefaultConfig();
                return {
                    productId: parsed.productId || defaults.productId,
                    deviceName: parsed.deviceName || defaults.deviceName,
                    token: parsed.token || defaults.token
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

    export function isConfigured(): boolean {
        const config = loadConfig();
        return !!(config.productId && config.deviceName && config.token);
    }

    export const API_BASE = 'https://iot-api.heclouds.com';

    // Data Model Configuration
    const DATA_MODEL_KEY = 'fishtank_data_model';

    const DEFAULT_DATA_MODEL: SmartHome.DataModel = {
        sensors: [
            { id: 'Temperature', name: 'Temperature', cloudKey: 'Temperature', icon: 'fa-thermometer-half', color: 'orange', unit: '', min: 0, max: 65535, dataType: 'int32', step: 1 },
            { id: 'Humidity', name: 'Humidity', cloudKey: 'Humidity', icon: 'fa-droplet', color: 'blue', unit: '', min: 0, max: 65535, dataType: 'int32', step: 1 },
            { id: 'Lightness', name: 'Lightness', cloudKey: 'Lightness', icon: 'fa-sun', color: 'yellow', unit: '', min: 0, max: 65535, dataType: 'int32', step: 1 },
            { id: 'Turbidity', name: 'Turbidity', cloudKey: 'Turbidity', icon: 'fa-water', color: 'cyan', unit: '', min: 0, max: 65535, dataType: 'int32', step: 1 },
            { id: 'pHValue', name: 'pHValue', cloudKey: 'pHValue', icon: 'fa-flask', color: 'green', unit: '', min: 0, max: 14.0, dataType: 'float', step: 0.1 }
        ],
        controls: []
    };

    export const COMMON_ICONS = [
        'fa-thermometer-half', 'fa-droplet', 'fa-water', 'fa-fire',
        'fa-bolt', 'fa-lightbulb', 'fa-fan', 'fa-flask', 'fa-utensils',
        'fa-bell', 'fa-plug', 'fa-power-off', 'fa-microchip',
        'fa-server', 'fa-battery-full', 'fa-cloud', 'fa-sun',
        'fa-snowflake', 'fa-lock', 'fa-video', 'fa-camera'
    ];

    export const COLOR_OPTIONS = [
        { name: '橙色', value: 'orange' },
        { name: '蓝色', value: 'blue' },
        { name: '红色', value: 'red' },
        { name: '绿色', value: 'green' },
        { name: '灰色', value: 'slate' },
        { name: '青色', value: 'cyan' },
        { name: '紫色', value: 'purple' },
        { name: '黄色', value: 'yellow' }
    ];

    export function getDataModel(): SmartHome.DataModel {
        try {
            const raw = localStorage.getItem(DATA_MODEL_KEY);
            if (raw) {
                return JSON.parse(raw);
            }
        } catch (e) {
            console.error('Failed to load data model:', e);
        }
        return JSON.parse(JSON.stringify(DEFAULT_DATA_MODEL));
    }

    export function saveDataModel(model: SmartHome.DataModel): void {
        localStorage.setItem(DATA_MODEL_KEY, JSON.stringify(model));
    }

    export function resetDataModel(): SmartHome.DataModel {
        const defaults = JSON.parse(JSON.stringify(DEFAULT_DATA_MODEL));
        saveDataModel(defaults);
        return defaults;
    }

    export function getDecimals(dataType: string, step: number): number {
        if (dataType === 'int32') return 0;
        if (step === undefined || step === null) return 1;
        const stepStr = String(step);
        if (stepStr.includes('.')) {
            return stepStr.split('.')[1].length;
        }
        return 0;
    }
}
