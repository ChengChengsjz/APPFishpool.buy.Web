namespace SmartHome.MQTTClient {
    let client: any = null;
    let connected = false;
    let messageCallback: ((topic: string, payload: Uint8Array) => void) | null = null;
    let connectCallback: (() => void) | null = null;
    let errorCallback: ((err: Error) => void) | null = null;
    let reconnectCallback: (() => void) | null = null;

    export function isConnected(): boolean {
        return connected;
    }

    export function connect(config: SmartHome.AppConfig): void {
        if (client) {
            client.end(true);
        }

        const mode = config.mode;
        let url: string;
        let options: any = {};

        if (mode === 'onenet') {
            const onenet = config.onenet;
            url = `wss://mqtts.heclouds.com:8084/mqtt`;

            try {
                const params = SmartHome.Token.buildConnectParams(
                    onenet.productId,
                    onenet.deviceName,
                    onenet.deviceKey
                );

                options = {
                    clientId: params.clientId,
                    username: params.username,
                    password: params.password,
                    keepalive: 60,
                    clean: true,
                    reconnectPeriod: config.mqtt.autoReconnect ? 3000 : 0,
                    connectTimeout: 10000
                };

                initClient(url, options);
            } catch (err) {
                console.error('Token generation failed:', err);
                if (errorCallback) {
                    errorCallback(new Error('Token generation failed'));
                }
            }
        } else {
            const mqtt = config.mqtt;
            url = `${mqtt.protocol}://${mqtt.broker}:${mqtt.port}${mqtt.path}`;

            if (mqtt.tokenProduct && mqtt.tokenDevice && mqtt.tokenKey) {
                try {
                    const params = SmartHome.Token.buildConnectParams(
                        mqtt.tokenProduct,
                        mqtt.tokenDevice,
                        mqtt.tokenKey
                    );
                    options = {
                        clientId: mqtt.clientId || params.clientId,
                        username: mqtt.username || params.username,
                        password: params.password,
                        keepalive: mqtt.keepalive,
                        clean: true,
                        reconnectPeriod: mqtt.autoReconnect ? 3000 : 0,
                        connectTimeout: 10000
                    };
                    initClient(url, options);
                } catch {
                    initClientWithManualAuth(url, mqtt);
                }
            } else {
                initClientWithManualAuth(url, mqtt);
            }
        }
    }

    function initClientWithManualAuth(url: string, mqtt: SmartHome.MqttConfig): void {
        const options = {
            clientId: mqtt.clientId,
            username: mqtt.username,
            password: mqtt.password,
            keepalive: mqtt.keepalive,
            clean: true,
            reconnectPeriod: mqtt.autoReconnect ? 3000 : 0,
            connectTimeout: 10000
        };
        initClient(url, options);
    }

    function initClient(url: string, options: any): void {
        try {
            client = mqtt.connect(url, options);

            client.on('connect', () => {
                connected = true;
                if (connectCallback) connectCallback();
            });

            client.on('message', (topic: string, payload: Uint8Array) => {
                if (messageCallback) messageCallback(topic, payload);
            });

            client.on('error', (err: Error) => {
                console.error('MQTT error:', err);
                if (errorCallback) errorCallback(err);
            });

            client.on('reconnect', () => {
                if (reconnectCallback) reconnectCallback();
            });

            client.on('close', () => {
                connected = false;
            });
        } catch (err) {
            console.error('MQTT connect error:', err);
            if (errorCallback) errorCallback(err as Error);
        }
    }

    export function subscribe(topic: string, qos: number = 0): void {
        if (client && connected) {
            client.subscribe(topic, { qos });
        }
    }

    export function publish(topic: string, payload: string, qos: number = 0): void {
        if (client && connected) {
            client.publish(topic, payload, { qos });
        }
    }

    export function disconnect(): void {
        if (client) {
            client.end(true);
            client = null;
            connected = false;
        }
    }

    export function onMessage(callback: (topic: string, payload: Uint8Array) => void): void {
        messageCallback = callback;
    }

    export function onConnect(callback: () => void): void {
        connectCallback = callback;
    }

    export function onError(callback: (err: Error) => void): void {
        errorCallback = callback;
    }

    export function onReconnect(callback: () => void): void {
        reconnectCallback = callback;
    }
}
