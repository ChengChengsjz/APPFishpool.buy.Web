namespace SmartHome.MonitorPage {
    interface SensorCard {
        name: string;
        value: number | string;
        lastUpdate: number;
    }

    const cards: Map<string, SensorCard> = new Map();
    let currentConfig: SmartHome.AppConfig | null = null;

    export function init(config: SmartHome.AppConfig): void {
        currentConfig = config;
        renderEmpty();

        SmartHome.MQTTClient.onMessage((topic, payload) => {
            handleMqttMessage(topic, payload);
        });

        if (SmartHome.MQTTClient.isConnected()) {
            subscribeToTopics();
        }
    }

    function subscribeToTopics(): void {
        if (!currentConfig) return;
        const topic = currentConfig.mqtt.subscribeTopic
            .replace('{pid}', currentConfig.onenet.productId)
            .replace('{dname}', currentConfig.onenet.deviceName);
        SmartHome.MQTTClient.subscribe(topic, currentConfig.mqtt.qos);
    }

    function handleMqttMessage(topic: string, payload: Uint8Array): void {
        SmartHome.Storage.cacheFromMqttPayload(topic, payload);

        try {
            const text = new TextDecoder().decode(payload);
            const data = JSON.parse(text);

            if (data.dp) {
                for (const [name, entries] of Object.entries(data.dp as Record<string, unknown>)) {
                    if (Array.isArray(entries) && entries.length > 0) {
                        const entry = entries[0] as { v?: unknown };
                        updateCard(name, entry.v as (number | string));
                    }
                }
            }
        } catch (e) {
            console.error('Monitor: failed to parse message:', e);
        }
    }

    function updateCard(name: string, value: number | string): void {
        const container = document.getElementById('sensor-cards');
        if (!container) return;

        let card = cards.get(name);
        if (!card) {
            card = { name, value, lastUpdate: Date.now() };
            cards.set(name, card);
            renderCard(card, container);
        } else {
            card.value = value;
            card.lastUpdate = Date.now();
            updateCardDom(card);
        }
    }

    function renderCard(card: SensorCard, container: HTMLElement): void {
        const empty = container.querySelector('.empty-state');
        if (empty) empty.remove();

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

    function updateCardDom(card: SensorCard): void {
        const el = document.getElementById(`card-${card.name}`);
        if (!el) return;

        const valueEl = el.querySelector('.card-value');
        const timeEl = el.querySelector('.card-time');
        if (valueEl) valueEl.textContent = formatValue(card.value);
        if (timeEl) timeEl.textContent = formatTime(card.lastUpdate);

        el.classList.add('updating');
        setTimeout(() => el.classList.remove('updating'), 300);
    }

    function renderEmpty(): void {
        const container = document.getElementById('sensor-cards');
        if (!container) return;
        container.innerHTML = '<div class="empty-state">暂无数据，请在设置中检查连接</div>';
        cards.clear();
    }

    function formatValue(value: number | string): string {
        if (typeof value === 'number') {
            return Number.isInteger(value) ? String(value) : value.toFixed(2);
        }
        return String(value);
    }

    function formatTime(ts: number): string {
        const d = new Date(ts);
        return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    function escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    export function resetCards(): void {
        renderEmpty();
    }

    export function refreshConfig(config: SmartHome.AppConfig): void {
        currentConfig = config;
    }
}
