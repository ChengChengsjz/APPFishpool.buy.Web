"use strict";
var SmartHome;
(function (SmartHome) {
    var MonitorPage;
    (function (MonitorPage) {
        const cards = new Map();
        let currentConfig = null;
        function init(config) {
            currentConfig = config;
            renderEmpty();
            SmartHome.MQTTClient.onMessage((topic, payload) => {
                handleMqttMessage(topic, payload);
            });
            if (SmartHome.MQTTClient.isConnected()) {
                subscribeToTopics();
            }
        }
        MonitorPage.init = init;
        function subscribeToTopics() {
            if (!currentConfig)
                return;
            const topic = currentConfig.mqtt.subscribeTopic
                .replace('{pid}', currentConfig.onenet.productId)
                .replace('{dname}', currentConfig.onenet.deviceName);
            SmartHome.MQTTClient.subscribe(topic, currentConfig.mqtt.qos);
        }
        function handleMqttMessage(topic, payload) {
            SmartHome.Storage.cacheFromMqttPayload(topic, payload);
            try {
                const text = new TextDecoder().decode(payload);
                const data = JSON.parse(text);
                if (data.dp) {
                    for (const [name, entries] of Object.entries(data.dp)) {
                        if (Array.isArray(entries) && entries.length > 0) {
                            const entry = entries[0];
                            updateCard(name, entry.v);
                        }
                    }
                }
            }
            catch (e) {
                console.error('Monitor: failed to parse message:', e);
            }
        }
        function updateCard(name, value) {
            const container = document.getElementById('sensor-cards');
            if (!container)
                return;
            let card = cards.get(name);
            if (!card) {
                card = { name, value, lastUpdate: Date.now() };
                cards.set(name, card);
                renderCard(card, container);
            }
            else {
                card.value = value;
                card.lastUpdate = Date.now();
                updateCardDom(card);
            }
        }
        function renderCard(card, container) {
            const empty = container.querySelector('.empty-state');
            if (empty)
                empty.remove();
            const el = document.createElement('div');
            el.className = 'sensor-card';
            el.id = `card-${card.name}`;
            el.innerHTML = `
            <div>
                <div class="card-name">${escapeHtml(card.name)}</div>
                <div class="card-value">${formatValue(card.value)}</div>
            </div>
            <div class="card-time">${formatTime(card.lastUpdate)}</div>
        `;
            container.appendChild(el);
            requestAnimationFrame(() => {
                el.classList.add('updating');
                setTimeout(() => el.classList.remove('updating'), 300);
            });
        }
        function updateCardDom(card) {
            const el = document.getElementById(`card-${card.name}`);
            if (!el)
                return;
            const valueEl = el.querySelector('.card-value');
            const timeEl = el.querySelector('.card-time');
            if (valueEl)
                valueEl.textContent = formatValue(card.value);
            if (timeEl)
                timeEl.textContent = formatTime(card.lastUpdate);
            el.classList.add('updating');
            setTimeout(() => el.classList.remove('updating'), 300);
        }
        function renderEmpty() {
            const container = document.getElementById('sensor-cards');
            if (!container)
                return;
            container.innerHTML = '<div class="empty-state">暂无数据，请在设置中检查连接</div>';
            cards.clear();
        }
        function formatValue(value) {
            if (typeof value === 'number') {
                return Number.isInteger(value) ? String(value) : value.toFixed(2);
            }
            return String(value);
        }
        function formatTime(ts) {
            const d = new Date(ts);
            return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
        function escapeHtml(str) {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
        function resetCards() {
            renderEmpty();
        }
        MonitorPage.resetCards = resetCards;
        function refreshConfig(config) {
            currentConfig = config;
        }
        MonitorPage.refreshConfig = refreshConfig;
    })(MonitorPage = SmartHome.MonitorPage || (SmartHome.MonitorPage = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=monitor-page.js.map