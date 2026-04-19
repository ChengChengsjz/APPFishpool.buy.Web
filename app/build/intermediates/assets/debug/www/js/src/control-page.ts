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
                    openSendModal(cmd);
                }
            });
        }

        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const cmd = input.value.trim();
                    if (cmd) {
                        openSendModal(cmd);
                    }
                }
            });
        }

        const addBtn = document.getElementById('add-shortcut-btn');
        if (addBtn) {
            addBtn.addEventListener('click', () => openShortcutEditor(-1));
        }

        const clearBtn = document.getElementById('clear-log-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                logEntries = [];
                saveLog();
                renderLog();
            });
        }

        // Shortcut editor modal buttons
        document.getElementById('shortcut-modal-save-btn')?.addEventListener('click', () => saveShortcut());
        document.getElementById('shortcut-modal-close-btn')?.addEventListener('click', closeShortcutEditor);
        document.getElementById('shortcut-modal-cancel-btn')?.addEventListener('click', closeShortcutEditor);
        document.getElementById('shortcut-modal-overlay')?.addEventListener('click', (e) => {
            if ((e.target as HTMLElement).id === 'shortcut-modal-overlay') closeShortcutEditor();
        });

        // Live preview for shortcut editor
        ['shortcut-edit-name', 'shortcut-edit-param', 'shortcut-edit-value'].forEach(id => {
            const el = document.getElementById(id);
            el?.addEventListener('input', updateShortcutPreview);
        });

        // Send confirm modal buttons
        document.getElementById('send-modal-send-btn')?.addEventListener('click', () => doSend());
        document.getElementById('send-modal-close-btn')?.addEventListener('click', closeSendModal);
        document.getElementById('send-modal-cancel-btn')?.addEventListener('click', closeSendModal);
        document.getElementById('send-modal-overlay')?.addEventListener('click', (e) => {
            if ((e.target as HTMLElement).id === 'send-modal-overlay') closeSendModal();
        });
    }

    function loadShortcuts(): void {
        try {
            const raw = localStorage.getItem(SHORTCUTS_KEY);
            if (raw) {
                shortcuts = JSON.parse(raw);
            } else {
                shortcuts = getDefaultShortcuts();
            }
        } catch {
            shortcuts = getDefaultShortcuts();
        }
    }

    function getDefaultShortcuts(): SmartHome.Shortcut[] {
        return [
            { name: '自动模式', command: 'CMD', paramName: 'CMD', value: 'Automatic' },
            { name: '手动模式', command: 'CMD', paramName: 'CMD', value: 'Manual' },
            { name: '加热开', command: 'CMD', paramName: 'CMD', value: 'Switch1ON' },
            { name: '加热关', command: 'CMD', paramName: 'CMD', value: 'Switch1OFF' }
        ];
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

    // ---- Shortcut CRUD ----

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

            // Display command preview
            let cmdDisplay = sc.command;
            if (sc.paramName && sc.value !== undefined) {
                let parsedValue: string | number = sc.value;
                if (sc.value && !isNaN(Number(sc.value)) && sc.value !== '') {
                    parsedValue = Number(sc.value);
                }
                cmdDisplay = JSON.stringify({ [sc.paramName]: { value: parsedValue } });
            }

            card.innerHTML = `
                <button class="card-delete-btn" data-idx="${idx}" title="删除">&times;</button>
                <button class="card-edit-btn" data-idx="${idx}" title="编辑"><i class="fas fa-pen"></i></button>
                <div class="shortcut-name">${escapeHtml(sc.name)}</div>
                <div class="shortcut-cmd">${escapeHtml(cmdDisplay)}</div>
            `;

            card.addEventListener('click', (e) => {
                const target = e.target as HTMLElement;
                if (target.closest('.card-delete-btn') || target.closest('.card-edit-btn')) return;

                // Format command before sending
                let cmdToSend = sc.command;
                if (sc.paramName && sc.value !== undefined) {
                    let parsedValue: string | number = sc.value;
                    if (sc.value && !isNaN(Number(sc.value)) && sc.value !== '') {
                        parsedValue = Number(sc.value);
                    }
                    cmdToSend = JSON.stringify({ [sc.paramName]: { value: parsedValue } });
                }
                openSendModal(cmdToSend);
            });

            const delBtn = card.querySelector('.card-delete-btn');
            if (delBtn) {
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm('确定要删除吗？')) {
                        shortcuts.splice(idx, 1);
                        saveShortcuts();
                        renderShortcuts();
                        showToast('已删除');
                    }
                });
            }

            const editBtn = card.querySelector('.card-edit-btn');
            if (editBtn) {
                editBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openShortcutEditor(idx);
                });
            }

            grid.appendChild(card);
        });
    }

    let editingShortcutIndex: number = -1;

    function openShortcutEditor(index: number): void {
        editingShortcutIndex = index;
        const overlay = document.getElementById('shortcut-modal-overlay') as HTMLElement;
        if (!overlay) return;

        overlay.classList.remove('hidden');
        const isEdit = index >= 0;

        document.getElementById('shortcut-modal-title')!.textContent = isEdit ? '编辑快捷命令' : '添加快捷命令';

        const sc = isEdit ? shortcuts[index] : null;
        (document.getElementById('shortcut-edit-name') as HTMLInputElement).value = sc ? sc.name : '';
        (document.getElementById('shortcut-edit-param') as HTMLInputElement).value = sc ? (sc.paramName || '') : '';
        (document.getElementById('shortcut-edit-value') as HTMLInputElement).value = sc ? (sc.value || '') : '';
        updateShortcutPreview();
    }

    function closeShortcutEditor(): void {
        const overlay = document.getElementById('shortcut-modal-overlay') as HTMLElement;
        if (overlay) overlay.classList.add('hidden');
        editingShortcutIndex = -1;
    }

    function saveShortcut(): void {
        const name = (document.getElementById('shortcut-edit-name') as HTMLInputElement).value.trim();
        const paramName = (document.getElementById('shortcut-edit-param') as HTMLInputElement).value.trim();
        const value = (document.getElementById('shortcut-edit-value') as HTMLInputElement).value.trim();

        if (!name || !paramName) {
            showToast('请填写名称和参数名');
            return;
        }

        const sc: SmartHome.Shortcut = { name, command: paramName, paramName, value };

        if (editingShortcutIndex >= 0) {
            shortcuts[editingShortcutIndex] = sc;
        } else {
            shortcuts.push(sc);
        }

        saveShortcuts();
        closeShortcutEditor();
        renderShortcuts();
        showToast(editingShortcutIndex >= 0 ? '已保存' : '已添加');
    }

    function updateShortcutPreview(): void {
        const paramName = (document.getElementById('shortcut-edit-param') as HTMLInputElement).value.trim();
        const value = (document.getElementById('shortcut-edit-value') as HTMLInputElement).value.trim();
        const preview = document.getElementById('shortcut-preview');
        if (!preview) return;

        if (!paramName) {
            preview.textContent = '预览: {}';
            return;
        }

        // Try to parse value as number
        let parsedValue: string | number = value;
        if (value && !isNaN(Number(value)) && value !== '') {
            parsedValue = Number(value);
        }

        const cmd = JSON.stringify({ [paramName]: { value: parsedValue } });
        preview.textContent = '预览: ' + cmd;
    }

    // ---- Send Command Modal ----

    let pendingCommand: string = '';

    function openSendModal(command: string): void {
        pendingCommand = command;
        const overlay = document.getElementById('send-modal-overlay') as HTMLElement;
        if (!overlay) return;

        // Syntax check and format preview
        const checkResult = validateAndFormat(command);

        document.getElementById('send-modal-command')!.textContent = checkResult.display;
        document.getElementById('send-modal-status')!.textContent = checkResult.valid ? '✓ 语法正确' : '✗ ' + checkResult.error;
        document.getElementById('send-modal-status')!.style.color = checkResult.valid ? '#4caf50' : '#f44336';

        overlay.classList.remove('hidden');
    }

    function closeSendModal(): void {
        const overlay = document.getElementById('send-modal-overlay') as HTMLElement;
        if (overlay) overlay.classList.add('hidden');
        pendingCommand = '';
    }

    function validateAndFormat(command: string): { valid: boolean; formatted: string; display: string; error: string } {
        // Try to parse as JSON
        let parsed: unknown;
        try {
            parsed = JSON.parse(command);
        } catch {
            return {
                valid: false,
                formatted: '',
                display: command,
                error: '不是有效的 JSON'
            };
        }

        // Check if it's a single key-value pair
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return {
                valid: false,
                formatted: '',
                display: command,
                error: '应为单个键值对对象'
            };
        }

        const keys = Object.keys(parsed);
        if (keys.length !== 1) {
            return {
                valid: false,
                formatted: '',
                display: command,
                error: `应有1个键，实际有${keys.length}个`
            };
        }

        const paramKey = keys[0];
        const paramValue = (parsed as Record<string, unknown>)[paramKey];

        // Format to standard: {"paramKey": {"value": paramValue}}
        const formatted = JSON.stringify({ [paramKey]: { value: paramValue } });

        return {
            valid: true,
            formatted,
            display: `${paramKey}: ${String(paramValue)}`,
            error: ''
        };
    }

    async function doSend(): Promise<void> {
        closeSendModal();

        const checkResult = validateAndFormat(pendingCommand);
        const commandToSend = checkResult.valid ? checkResult.formatted : pendingCommand;

        let params: Record<string, unknown>;
        try {
            params = JSON.parse(commandToSend);
        } catch {
            addLogEntry('❌ 无效的命令: ' + commandToSend);
            showToast('发送失败：无效命令');
            return;
        }

        // Map internal IDs to cloud keys using the data model
        const dataModel = SmartHome.Config.getDataModel();
        const mappedParams: Record<string, unknown> = {};
        const reverseMap: Record<string, string> = {};

        dataModel.controls.forEach(c => reverseMap[c.id] = c.cloudKey);
        dataModel.sensors.forEach(s => reverseMap[s.id] = s.cloudKey);

        for (const key in params) {
            if (reverseMap[key]) {
                mappedParams[reverseMap[key]] = params[key];
            } else {
                mappedParams[key] = params[key];
            }
        }

        showToast('发送中...');
        const success = await SmartHome.OneNetAPI.setProperty(mappedParams);
        if (success) {
            addLogEntry(commandToSend);
            showToast('发送成功');
        } else {
            addLogEntry('❌ ' + commandToSend);
            showToast('发送失败');
        }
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

    function showToast(msg: string): void {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    export function updateConfig(config: SmartHome.AppConfig): void {
        currentConfig = config;
    }
}
