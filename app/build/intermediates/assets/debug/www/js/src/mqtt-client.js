"use strict";
var SmartHome;
(function (SmartHome) {
    var MQTTClient;
    (function (MQTTClient) {
        let client = null;
        let connected = false;
        let messageCallback = null;
        let connectCallback = null;
        let errorCallback = null;
        let reconnectCallback = null;
        function isConnected() {
            return connected;
        }
        MQTTClient.isConnected = isConnected;
        function connect(config) {
            if (client) {
                client.end(true);
            }
            const mode = config.mode;
            let url;
            let options = {};
            if (mode === 'onenet') {
                const onenet = config.onenet;
                url = `wss://mqtts.heclouds.com:8084/mqtt`;
                try {
                    const params = SmartHome.Token.buildConnectParams(onenet.productId, onenet.deviceName, onenet.deviceKey);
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
                }
                catch (err) {
                    console.error('Token generation failed:', err);
                    if (errorCallback) {
                        errorCallback(new Error('Token generation failed'));
                    }
                }
            }
            else {
                const mqtt = config.mqtt;
                url = `${mqtt.protocol}://${mqtt.broker}:${mqtt.port}${mqtt.path}`;
                if (mqtt.tokenProduct && mqtt.tokenDevice && mqtt.tokenKey) {
                    try {
                        const params = SmartHome.Token.buildConnectParams(mqtt.tokenProduct, mqtt.tokenDevice, mqtt.tokenKey);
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
                    }
                    catch {
                        initClientWithManualAuth(url, mqtt);
                    }
                }
                else {
                    initClientWithManualAuth(url, mqtt);
                }
            }
        }
        MQTTClient.connect = connect;
        function initClientWithManualAuth(url, mqtt) {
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
        function initClient(url, options) {
            try {
                client = mqtt.connect(url, options);
                client.on('connect', () => {
                    connected = true;
                    if (connectCallback)
                        connectCallback();
                });
                client.on('message', (topic, payload) => {
                    if (messageCallback)
                        messageCallback(topic, payload);
                });
                client.on('error', (err) => {
                    console.error('MQTT error:', err);
                    if (errorCallback)
                        errorCallback(err);
                });
                client.on('reconnect', () => {
                    if (reconnectCallback)
                        reconnectCallback();
                });
                client.on('close', () => {
                    connected = false;
                });
            }
            catch (err) {
                console.error('MQTT connect error:', err);
                if (errorCallback)
                    errorCallback(err);
            }
        }
        function subscribe(topic, qos = 0) {
            if (client && connected) {
                client.subscribe(topic, { qos });
            }
        }
        MQTTClient.subscribe = subscribe;
        function publish(topic, payload, qos = 0) {
            if (client && connected) {
                client.publish(topic, payload, { qos });
            }
        }
        MQTTClient.publish = publish;
        function disconnect() {
            if (client) {
                client.end(true);
                client = null;
                connected = false;
            }
        }
        MQTTClient.disconnect = disconnect;
        function onMessage(callback) {
            messageCallback = callback;
        }
        MQTTClient.onMessage = onMessage;
        function onConnect(callback) {
            connectCallback = callback;
        }
        MQTTClient.onConnect = onConnect;
        function onError(callback) {
            errorCallback = callback;
        }
        MQTTClient.onError = onError;
        function onReconnect(callback) {
            reconnectCallback = callback;
        }
        MQTTClient.onReconnect = onReconnect;
    })(MQTTClient = SmartHome.MQTTClient || (SmartHome.MQTTClient = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=mqtt-client.js.map