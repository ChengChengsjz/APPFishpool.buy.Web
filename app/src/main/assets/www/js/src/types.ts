namespace SmartHome {
    export interface AppConfig {
        productId: string;
        deviceName: string;
        token: string;
    }

    export interface SensorConfig {
        id: string;
        name: string;
        cloudKey: string;
        icon: string;
        color: string;
        unit: string;
        min: number;
        max: number;
        dataType: 'int32' | 'float' | 'double' | 'string';
        step: number;
    }

    export interface ControlConfig {
        id: string;
        name: string;
        cloudKey: string;
        icon: string;
        color: string;
        dataType: 'int32' | 'float' | 'double' | 'bool' | 'string';
        step: number;
    }

    export interface DataModel {
        sensors: SensorConfig[];
        controls: ControlConfig[];
    }

    export interface DataPoint {
        timestamp: number;
        value: number;
    }

    export interface Shortcut {
        name: string;
        command: string;
        paramName?: string;
        value?: string;
    }

    export interface LogEntry {
        timestamp: number;
        command: string;
    }

    // OneNET Studio API response types
    export interface OneNETPropertyResponse {
        code: number;
        msg: string;
        data: Array<{
            identifier: string;
            value: string | number | boolean;
        }>;
    }

    export interface OneNETDeviceStatusResponse {
        code: number;
        msg: string;
        data: {
            status: number | string;
        };
    }

    export interface OneNETSetPropertyResponse {
        code: number;
        msg: string;
    }
}
