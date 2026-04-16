namespace SmartHome {
    export interface AppConfig {
        mode: 'onenet' | 'mqtt';
        onenet: OneNETConfig;
        mqtt: MqttConfig;
    }

    export interface OneNETConfig {
        productId: string;
        deviceName: string;
        deviceKey: string;
        deviceId: string;
    }

    export interface MqttConfig {
        protocol: 'ws' | 'wss';
        broker: string;
        port: number;
        path: string;
        clientId: string;
        username: string;
        password: string;
        tokenProduct: string;
        tokenDevice: string;
        tokenKey: string;
        subscribeTopic: string;
        publishTopic: string;
        qos: number;
        keepalive: number;
        autoReconnect: boolean;
    }

    export interface SensorData {
        name: string;
        value: number | string;
        timestamp: number;
        unit?: string;
    }

    export interface DataPoint {
        timestamp: number;
        value: number;
    }

    export interface Shortcut {
        name: string;
        command: string;
    }

    export interface LogEntry {
        timestamp: number;
        command: string;
    }

    export interface OneNETDatapointResponse {
        errno: number;
        error: string;
        data: {
            count: string;
            cursor?: string;
            datastreams: OneNETDatastream[];
        };
    }

    export interface OneNETDatastream {
        id: string;
        datapoints: OneNETRawDatapoint[];
    }

    export interface OneNETRawDatapoint {
        at: string;
        value: string | number;
    }

    export interface MQTTMessagePayload {
        id?: number;
        dp: Record<string, Array<{ v: number | string; t?: string }>>;
    }
}
