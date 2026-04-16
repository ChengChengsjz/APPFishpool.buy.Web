"use strict";
var SmartHome;
(function (SmartHome) {
    var SettingsPage;
    (function (SettingsPage) {
        let currentConfig;
        let connectionStatus = 'disconnected';
        function init(config, onStatusChange) {
            currentConfig = config;
            renderForm();
            setupEventListeners(onStatusChange);
            SmartHome.MQTTClient.onConnect(() => {
                setConnectionStatus('connected', onStatusChange);
            });
            SmartHome.MQTTClient.onError(() => {
                setConnectionStatus('disconnected', onStatusChange);
            });
            SmartHome.MQTTClient.onReconnect(() => {
                setConnectionStatus('connecting', onStatusChange);
            });
        }
        SettingsPage.init = init;
        function renderForm() {
            const mode = currentConfig.mode;
            const onenetFields = document.getElementById('onenet-fields');
            const mqttFields = document.getElementById('mqtt-fields');
            if (mode === 'onenet') {
                onenetFields?.classList.remove('hidden');
                mqttFields?.classList.add('hidden');
                setVal('onenet-product-id', currentConfig.onenet.productId);
                setVal('onenet-device-name', currentConfig.onenet.deviceName);
                setVal('onenet-device-key', currentConfig.onenet.deviceKey);
                setVal('onenet-device-id', currentConfig.onenet.deviceId);
            }
            else {
                onenetFields?.classList.add('hidden');
                mqttFields?.classList.remove('hidden');
                setVal('mqtt-protocol', currentConfig.mqtt.protocol);
                setVal('mqtt-broker', currentConfig.mqtt.broker);
                setVal('mqtt-port', String(currentConfig.mqtt.port));
                setVal('mqtt-path', currentConfig.mqtt.path);
                setVal('mqtt-clientid', currentConfig.mqtt.clientId);
                setVal('mqtt-username', currentConfig.mqtt.username);
                setVal('mqtt-password', currentConfig.mqtt.password);
                setVal('mqtt-token-product', currentConfig.mqtt.tokenProduct);
                setVal('mqtt-token-device', currentConfig.mqtt.tokenDevice);
                setVal('mqtt-token-key', currentConfig.mqtt.tokenKey);
                setVal('mqtt-subscribe-topic', currentConfig.mqtt.subscribeTopic);
                setVal('mqtt-publish-topic', currentConfig.mqtt.publishTopic);
                setVal('mqtt-qos', String(currentConfig.mqtt.qos));
                setVal('mqtt-keepalive', String(currentConfig.mqtt.keepalive));
                const autoreconnect = document.getElementById('mqtt-autoreconnect');
                if (autoreconnect)
                    autoreconnect.checked = currentConfig.mqtt.autoReconnect;
            }
            document.querySelectorAll('#mode-chips .chip').forEach(chip => {
                chip.classList.toggle('active', chip.dataset.mode === mode);
            });
            const connectBtn = document.getElementById('connect-btn');
            const disconnectBtn = document.getElementById('disconnect-btn');
            if (connectBtn)
                connectBtn.disabled = connectionStatus === 'connected' || connectionStatus === 'connecting';
            if (disconnectBtn)
                disconnectBtn.disabled = connectionStatus === 'disconnected';
        }
        function setupEventListeners(onStatusChange) {
            document.querySelectorAll('#mode-chips .chip').forEach(chip => {
                chip.addEventListener('click', () => {
                    const mode = chip.dataset.mode;
                    currentConfig.mode = mode;
                    SmartHome.Config.saveConfig(currentConfig);
                    renderForm();
                });
            });
            const saveBtn = document.getElementById('save-settings-btn');
            saveBtn?.addEventListener('click', () => {
                readFormValues();
                SmartHome.Config.saveConfig(currentConfig);
                showToast('配置已保存');
            });
            const connectBtn = document.getElementById('connect-btn');
            connectBtn?.addEventListener('click', () => {
                readFormValues();
                SmartHome.Config.saveConfig(currentConfig);
                doConnect(onStatusChange);
            });
            const disconnectBtn = document.getElementById('disconnect-btn');
            disconnectBtn?.addEventListener('click', () => {
                SmartHome.MQTTClient.disconnect();
                setConnectionStatus('disconnected', onStatusChange);
                renderForm();
            });
            const clearCacheBtn = document.getElementById('clear-cache-btn');
            clearCacheBtn?.addEventListener('click', () => {
                if (confirm('确定要清除所有缓存数据吗？')) {
                    const keys = [];
                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);
                        if (key && (key.startsWith('fishtank_cache_') || key === 'fishtank_datastreams')) {
                            keys.push(key);
                        }
                    }
                    keys.forEach(k => localStorage.removeItem(k));
                    showToast('缓存已清除');
                }
            });
        }
        function readFormValues() {
            currentConfig.mode = getChipValue('#mode-chips', 'mode') || currentConfig.mode;
            currentConfig.onenet.productId = getVal('onenet-product-id');
            currentConfig.onenet.deviceName = getVal('onenet-device-name');
            currentConfig.onenet.deviceKey = getVal('onenet-device-key');
            currentConfig.onenet.deviceId = getVal('onenet-device-id');
            currentConfig.mqtt.protocol = getVal('mqtt-protocol');
            currentConfig.mqtt.broker = getVal('mqtt-broker');
            currentConfig.mqtt.port = parseInt(getVal('mqtt-port')) || 8083;
            currentConfig.mqtt.path = getVal('mqtt-path');
            currentConfig.mqtt.clientId = getVal('mqtt-clientid');
            currentConfig.mqtt.username = getVal('mqtt-username');
            currentConfig.mqtt.password = getVal('mqtt-password');
            currentConfig.mqtt.tokenProduct = getVal('mqtt-token-product');
            currentConfig.mqtt.tokenDevice = getVal('mqtt-token-device');
            currentConfig.mqtt.tokenKey = getVal('mqtt-token-key');
            currentConfig.mqtt.subscribeTopic = getVal('mqtt-subscribe-topic');
            currentConfig.mqtt.publishTopic = getVal('mqtt-publish-topic');
            currentConfig.mqtt.qos = parseInt(getVal('mqtt-qos')) || 0;
            currentConfig.mqtt.keepalive = parseInt(getVal('mqtt-keepalive')) || 60;
            currentConfig.mqtt.autoReconnect = document.getElementById('mqtt-autoreconnect')?.checked || false;
            if (currentConfig.mode === 'onenet') {
                currentConfig.mqtt.subscribeTopic = `$sys/${currentConfig.onenet.productId}/${currentConfig.onenet.deviceName}/#`;
                currentConfig.mqtt.publishTopic = `$sys/${currentConfig.onenet.productId}/${currentConfig.onenet.deviceName}/dp/post/json`;
            }
        }
        function doConnect(onStatusChange) {
            setConnectionStatus('connecting', onStatusChange);
            renderForm();
            try {
                SmartHome.MQTTClient.connect(currentConfig);
            }
            catch (e) {
                setConnectionStatus('disconnected', onStatusChange);
                renderForm();
                showToast('连接失败: ' + e.message);
            }
        }
        function setConnectionStatus(status, onStatusChange) {
            connectionStatus = status;
            onStatusChange(status);
            const indicator = document.querySelector('#settings-status .status-indicator');
            const text = document.querySelector('#settings-status .status-text');
            if (indicator) {
                indicator.className = `status-indicator ${status}`;
            }
            if (text) {
                const labels = {
                    connected: '已连接',
                    disconnected: '未连接',
                    connecting: '连接中...'
                };
                text.textContent = labels[status];
            }
            const connectBtn = document.getElementById('connect-btn');
            const disconnectBtn = document.getElementById('disconnect-btn');
            if (connectBtn)
                connectBtn.disabled = status !== 'disconnected';
            if (disconnectBtn)
                disconnectBtn.disabled = status === 'disconnected';
        }
        function getVal(id) {
            const el = document.getElementById(id);
            return el?.value || '';
        }
        function setVal(id, value) {
            const el = document.getElementById(id);
            if (el)
                el.value = value;
        }
        function getChipValue(container, dataAttr) {
            const active = document.querySelector(`${container} .chip.active`);
            return active ? active.dataset[dataAttr] || '' : '';
        }
        function showToast(msg) {
            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.textContent = msg;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2500);
        }
        function getConfig() {
            return currentConfig;
        }
        SettingsPage.getConfig = getConfig;
        function getStatus() {
            return connectionStatus;
        }
        SettingsPage.getStatus = getStatus;
    })(SettingsPage = SmartHome.SettingsPage || (SmartHome.SettingsPage = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=settings-page.js.map