"use strict";
var SmartHome;
(function (SmartHome) {
    var ControlPage;
    (function (ControlPage) {
        const SHORTCUTS_KEY = 'fishtank_shortcuts';
        const LOG_KEY = 'fishtank_command_log';
        const MAX_LOG_ENTRIES = 50;
        let currentConfig = null;
        let shortcuts = [];
        let logEntries = [];
        function init(config) {
            currentConfig = config;
            loadShortcuts();
            loadLog();
            renderShortcuts();
            renderLog();
            setupEventListeners();
        }
        ControlPage.init = init;
        function setupEventListeners() {
            const sendBtn = document.getElementById('send-command-btn');
            const input = document.getElementById('custom-command');
            if (sendBtn) {
                sendBtn.addEventListener('click', () => {
                    const cmd = input?.value?.trim();
                    if (cmd) {
                        sendCommand(cmd);
                        if (input)
                            input.value = '';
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
        function loadShortcuts() {
            try {
                const raw = localStorage.getItem(SHORTCUTS_KEY);
                shortcuts = raw ? JSON.parse(raw) : [];
            }
            catch {
                shortcuts = [];
            }
        }
        function saveShortcuts() {
            localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
        }
        function loadLog() {
            try {
                const raw = localStorage.getItem(LOG_KEY);
                logEntries = raw ? JSON.parse(raw) : [];
            }
            catch {
                logEntries = [];
            }
        }
        function saveLog() {
            localStorage.setItem(LOG_KEY, JSON.stringify(logEntries));
        }
        function addShortcut() {
            const name = prompt('快捷命令名称:');
            if (!name)
                return;
            const command = prompt('命令内容:');
            if (!command)
                return;
            shortcuts.push({ name: name.trim(), command: command.trim() });
            saveShortcuts();
            renderShortcuts();
        }
        function deleteShortcut(index) {
            shortcuts.splice(index, 1);
            saveShortcuts();
            renderShortcuts();
        }
        function renderShortcuts() {
            const grid = document.getElementById('shortcut-grid');
            if (!grid)
                return;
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
                    if (e.target.classList.contains('delete-btn'))
                        return;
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
        function sendCommand(command) {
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
        function addLogEntry(command) {
            const entry = {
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
        function renderLog() {
            const container = document.getElementById('command-log');
            if (!container)
                return;
            container.innerHTML = '';
            for (const entry of logEntries) {
                const div = document.createElement('div');
                div.className = 'log-entry';
                div.innerHTML = `<span class="log-time">[${formatTime(entry.timestamp)}]</span> <span class="log-cmd">${escapeHtml(entry.command)}</span>`;
                container.appendChild(div);
            }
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
        function updateConfig(config) {
            currentConfig = config;
        }
        ControlPage.updateConfig = updateConfig;
    })(ControlPage = SmartHome.ControlPage || (SmartHome.ControlPage = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=control-page.js.map