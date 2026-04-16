namespace SmartHome.ControlPage {
    const SHORTCUTS_KEY = 'fishtank_shortcuts';
    const LOG_KEY = 'fishtank_command_log';
    const MAX_LOG_ENTRIES = 50;

    let currentConfig: SmartHome.AppConfig | null = null;
    let shortcuts: SmartHome.Shortcut[] = [];
    let logEntries: SmartHome.LogEntry[] = [];

    export function init(config: SmartHome.AppConfig): void {
        currentConfig = config;
        loadShortcuts();
        loadLog();
        renderShortcuts();
        renderLog();
        setupEventListeners();
    }

    function setupEventListeners(): void {
        const sendBtn = document.getElementById('send-command-btn');
        const input = document.getElementById('custom-command') as HTMLInputElement;

        if (sendBtn) {
            sendBtn.addEventListener('click', () => {
                const cmd = input?.value?.trim();
                if (cmd) {
                    sendCommand(cmd);
                    if (input) input.value = '';
                }
            });
        }

        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const cmd = input.value.trim();
                    if (cmd) {
                        sendCommand(cmd);
                        input.value = '';
                    }
                }
            });
        }

        const addBtn = document.getElementById('add-shortcut-btn');
        if (addBtn) {
            addBtn.addEventListener('click', addShortcut);
        }

        const clearBtn = document.getElementById('clear-log-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                logEntries = [];
                saveLog();
                renderLog();
            });
        }
    }

    function loadShortcuts(): void {
        try {
            const raw = localStorage.getItem(SHORTCUTS_KEY);
            shortcuts = raw ? JSON.parse(raw) : [];
        } catch {
            shortcuts = [];
        }
    }

    function saveShortcuts(): void {
        localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
    }

    function loadLog(): void {
        try {
            const raw = localStorage.getItem(LOG_KEY);
            logEntries = raw ? JSON.parse(raw) : [];
        } catch {
            logEntries = [];
        }
    }

    function saveLog(): void {
        localStorage.setItem(LOG_KEY, JSON.stringify(logEntries));
    }

    function addShortcut(): void {
        const name = prompt('快捷命令名称:');
        if (!name) return;
        const command = prompt('命令内容:');
        if (!command) return;

        shortcuts.push({ name: name.trim(), command: command.trim() });
        saveShortcuts();
        renderShortcuts();
    }

    function deleteShortcut(index: number): void {
        shortcuts.splice(index, 1);
        saveShortcuts();
        renderShortcuts();
    }

    function renderShortcuts(): void {
        const grid = document.getElementById('shortcut-grid');
        if (!grid) return;

        if (shortcuts.length === 0) {
            grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;">点击"+新增"添加快捷命令</div>';
            return;
        }

        grid.innerHTML = '';
        shortcuts.forEach((sc, idx) => {
            const card = document.createElement('div');
            card.className = 'shortcut-card';
            card.innerHTML = `
                <button class="delete-btn" data-idx="${idx}" title="删除">&times;</button>
                <div class="shortcut-name">${escapeHtml(sc.name)}</div>
                <div class="shortcut-cmd">${escapeHtml(sc.command)}</div>
            `;

            card.addEventListener('click', (e) => {
                if ((e.target as HTMLElement).classList.contains('delete-btn')) return;
                sendCommand(sc.command);
            });

            const delBtn = card.querySelector('.delete-btn');
            if (delBtn) {
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteShortcut(idx);
                });
            }

            grid.appendChild(card);
        });
    }

    function sendCommand(command: string): void {
        const config = SmartHome.Config.loadConfig();
        let topic = config.mqtt.publishTopic;

        if (config.mode === 'onenet') {
            topic = topic
                .replace('{pid}', config.onenet.productId)
                .replace('{dname}', config.onenet.deviceName);
        }

        SmartHome.MQTTClient.publish(topic, command, config.mqtt.qos);
        addLogEntry(command);
    }

    function addLogEntry(command: string): void {
        const entry: SmartHome.LogEntry = {
            timestamp: Date.now(),
            command
        };

        logEntries.unshift(entry);
        if (logEntries.length > MAX_LOG_ENTRIES) {
            logEntries = logEntries.slice(0, MAX_LOG_ENTRIES);
        }
        saveLog();
        renderLog();
    }

    function renderLog(): void {
        const container = document.getElementById('command-log');
        if (!container) return;

        container.innerHTML = '';
        for (const entry of logEntries) {
            const div = document.createElement('div');
            div.className = 'log-entry';
            div.innerHTML = `<span class="log-time">[${formatTime(entry.timestamp)}]</span> <span class="log-cmd">${escapeHtml(entry.command)}</span>`;
            container.appendChild(div);
        }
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

    export function updateConfig(config: SmartHome.AppConfig): void {
        currentConfig = config;
    }
}
