namespace SmartHome.SettingsPage {
    type ConnectionStatus = 'configured' | 'unconfigured' | 'testing' | 'online' | 'offline';
    type EditorTab = 'connection' | 'sensors' | 'controls';

    let currentConfig: SmartHome.AppConfig;
    let connectionStatus: ConnectionStatus = 'unconfigured';
    let dataModel: SmartHome.DataModel;
    let activeEditorTab: EditorTab = 'connection';
    let editingItemIndex: number = -1; // -1 = adding new, >= 0 = editing existing

    export function init(config: SmartHome.AppConfig, onStatusChange: (status: ConnectionStatus) => void): void {
        currentConfig = config;
        dataModel = SmartHome.Config.getDataModel();
        renderForm();
        setupEventListeners(onStatusChange);

        // Update status from API
        SmartHome.OneNetAPI.onData((_data, isOnline) => {
            setConnectionStatus(isOnline ? 'online' : 'offline', onStatusChange);
        });

        SmartHome.OneNetAPI.onError((_err) => {
            setConnectionStatus('offline', onStatusChange);
        });
    }

    function renderForm(): void {
        // Connection fields
        setVal('onenet-product-id', currentConfig.productId);
        setVal('onenet-device-name', currentConfig.deviceName);
        setVal('onenet-token', currentConfig.token);

        const testBtn = document.getElementById('test-connection-btn') as HTMLButtonElement;
        const clearCacheBtn = document.getElementById('clear-cache-btn') as HTMLButtonElement;
        if (testBtn) testBtn.disabled = !SmartHome.Config.isConfigured();
        if (clearCacheBtn) clearCacheBtn.disabled = false;

        // Render editor tabs
        renderEditorTabs();

        if (activeEditorTab === 'sensors') {
            renderSensorList();
        } else if (activeEditorTab === 'controls') {
            renderControlList();
        }
    }

    function renderEditorTabs(): void {
        const container = document.getElementById('editor-tabs');
        if (!container) return;

        const tabs: { id: EditorTab; label: string }[] = [
            { id: 'connection', label: '连接' },
            { id: 'sensors', label: '传感器' },
            { id: 'controls', label: '控制器' }
        ];

        container.innerHTML = tabs.map(t =>
            `<button class="editor-tab ${activeEditorTab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`
        ).join('');

        container.querySelectorAll('.editor-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                activeEditorTab = (btn as HTMLElement).dataset.tab as EditorTab;
                renderForm();
            });
        });

        // Show/hide sections
        document.getElementById('connection-section')?.classList.toggle('hidden', activeEditorTab !== 'connection');
        document.getElementById('sensors-section')?.classList.toggle('hidden', activeEditorTab !== 'sensors');
        document.getElementById('controls-section')?.classList.toggle('hidden', activeEditorTab !== 'controls');
    }

    function renderSensorList(): void {
        const container = document.getElementById('sensor-list');
        if (!container) return;

        if (dataModel.sensors.length === 0) {
            container.innerHTML = '<div class="empty-state">暂无传感器，点击下方按钮添加</div>';
            return;
        }

        container.innerHTML = dataModel.sensors.map((s, i) => `
            <div class="data-model-item">
                <div class="data-model-item-icon ${s.color}"><i class="fas ${s.icon}"></i></div>
                <div class="data-model-item-info">
                    <div class="data-model-item-name">${escapeHtml(s.name)}</div>
                    <div class="data-model-item-detail">${escapeHtml(s.cloudKey)} · ${escapeHtml(s.unit)} · ${s.dataType} · ${s.min}-${s.max}</div>
                </div>
                <div class="data-model-item-actions">
                    <button class="btn-icon edit" data-type="sensor" data-idx="${i}"><i class="fas fa-pen"></i></button>
                    <button class="btn-icon delete" data-type="sensor" data-idx="${i}"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('.btn-icon.edit').forEach(btn => {
            btn.addEventListener('click', () => openEditor('sensor', parseInt((btn as HTMLElement).dataset.idx || '-1')));
        });
        container.querySelectorAll('.btn-icon.delete').forEach(btn => {
            btn.addEventListener('click', () => deleteItem('sensor', parseInt((btn as HTMLElement).dataset.idx || '-1')));
        });
    }

    function renderControlList(): void {
        const container = document.getElementById('control-list');
        if (!container) return;

        if (dataModel.controls.length === 0) {
            container.innerHTML = '<div class="empty-state">暂无控制器，点击下方按钮添加</div>';
            return;
        }

        container.innerHTML = dataModel.controls.map((c, i) => `
            <div class="data-model-item">
                <div class="data-model-item-icon ${c.color}"><i class="fas ${c.icon}"></i></div>
                <div class="data-model-item-info">
                    <div class="data-model-item-name">${escapeHtml(c.name)}</div>
                    <div class="data-model-item-detail">${escapeHtml(c.cloudKey)} · ${c.dataType}</div>
                </div>
                <div class="data-model-item-actions">
                    <button class="btn-icon edit" data-type="control" data-idx="${i}"><i class="fas fa-pen"></i></button>
                    <button class="btn-icon delete" data-type="control" data-idx="${i}"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `).join('');

        container.querySelectorAll('.btn-icon.edit').forEach(btn => {
            btn.addEventListener('click', () => openEditor('control', parseInt((btn as HTMLElement).dataset.idx || '-1')));
        });
        container.querySelectorAll('.btn-icon.delete').forEach(btn => {
            btn.addEventListener('click', () => deleteItem('control', parseInt((btn as HTMLElement).dataset.idx || '-1')));
        });
    }

    function setupEventListeners(onStatusChange: (status: ConnectionStatus) => void): void {
        const saveBtn = document.getElementById('save-settings-btn');
        saveBtn?.addEventListener('click', async () => {
            readFormValues();
            SmartHome.Config.saveConfig(currentConfig);

            SmartHome.OneNetAPI.init(currentConfig);
            SmartHome.OneNetAPI.startPolling(10000);

            setConnectionStatus('testing', onStatusChange);
            renderForm();
            showToast('配置已保存，正在连接...');

            try {
                const data = await SmartHome.OneNetAPI.fetchData();
                if (data && Object.keys(data).length > 0) {
                    setConnectionStatus('online', onStatusChange);
                    showToast('连接成功！');
                } else {
                    setConnectionStatus('offline', onStatusChange);
                    showToast('连接失败：未获取到数据');
                }
            } catch (e) {
                setConnectionStatus('offline', onStatusChange);
                showToast('连接失败: ' + (e as Error).message);
            }
            renderForm();
        });

        const testBtn = document.getElementById('test-connection-btn');
        testBtn?.addEventListener('click', async () => {
            readFormValues();
            SmartHome.Config.saveConfig(currentConfig);
            setConnectionStatus('testing', onStatusChange);
            renderForm();

            try {
                const data = await SmartHome.OneNetAPI.fetchData();
                if (data && Object.keys(data).length > 0) {
                    setConnectionStatus('online', onStatusChange);
                    showToast('连接成功！');
                } else {
                    setConnectionStatus('offline', onStatusChange);
                    showToast('连接失败：未获取到数据');
                }
            } catch (e) {
                setConnectionStatus('offline', onStatusChange);
                showToast('连接失败: ' + (e as Error).message);
            }
            renderForm();
        });

        const clearCacheBtn = document.getElementById('clear-cache-btn');
        clearCacheBtn?.addEventListener('click', () => {
            if (confirm('确定要清除所有缓存数据吗？')) {
                const keys: string[] = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && (key.startsWith('fishtank_') && key !== 'fishtank_config' && key !== 'fishtank_data_model')) {
                        keys.push(key);
                    }
                }
                keys.forEach(k => localStorage.removeItem(k));
                showToast('缓存已清除');
            }
        });

        // Add new sensor button
        document.getElementById('add-sensor-btn')?.addEventListener('click', () => openEditor('sensor', -1));

        // Add new control button
        document.getElementById('add-control-btn')?.addEventListener('click', () => openEditor('control', -1));

        // Reset data model button
        document.getElementById('reset-model-btn')?.addEventListener('click', () => {
            if (confirm('确定要重置数据模型吗？这将恢复默认传感器和控制器配置。')) {
                dataModel = SmartHome.Config.resetDataModel();
                showToast('数据模型已重置');
                renderForm();
            }
        });

        // Modal: save item
        document.getElementById('modal-save-btn')?.addEventListener('click', () => saveEditorItem());
        // Modal: close buttons
        document.getElementById('modal-close-btn')?.addEventListener('click', closeEditor);
        document.getElementById('modal-cancel-btn')?.addEventListener('click', closeEditor);
        // Close on overlay click
        document.getElementById('editor-modal')?.addEventListener('click', (e) => {
            if ((e.target as HTMLElement).id === 'editor-modal') closeEditor();
        });
    }

    function readFormValues(): void {
        currentConfig.productId = getVal('onenet-product-id');
        currentConfig.deviceName = getVal('onenet-device-name');
        currentConfig.token = getVal('onenet-token');
    }

    function setConnectionStatus(status: ConnectionStatus, onStatusChange: (status: ConnectionStatus) => void): void {
        connectionStatus = status;
        onStatusChange(status);

        const indicator = document.querySelector('#settings-status .status-indicator');
        const text = document.querySelector('#settings-status .status-text');
        if (indicator) {
            indicator.className = `status-indicator ${status === 'online' ? 'connected' : status === 'testing' ? 'connecting' : 'disconnected'}`;
        }
        if (text) {
            const labels: Record<ConnectionStatus, string> = {
                configured: '已配置',
                unconfigured: '未配置',
                testing: '测试中...',
                online: '设备在线',
                offline: '设备离线'
            };
            text.textContent = labels[status];
        }
    }

    function getVal(id: string): string {
        const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement;
        return el?.value || '';
    }

    function setVal(id: string, value: string): void {
        const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement;
        if (el) el.value = value;
    }

    function showToast(msg: string): void {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    function escapeHtml(str: string): string {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ---- Editor Modal ----

    function openEditor(type: 'sensor' | 'control', index: number): void {
        editingItemIndex = index;
        const isEditing = index >= 0;
        const item = isEditing
            ? (type === 'sensor' ? dataModel.sensors[index] : dataModel.controls[index])
            : null;

        const modal = document.getElementById('editor-modal');
        if (!modal) return;

        modal.classList.remove('hidden');

        // Set title
        document.getElementById('modal-title')!.textContent = isEditing
            ? (type === 'sensor' ? '编辑传感器' : '编辑控制器')
            : (type === 'sensor' ? '添加传感器' : '添加控制器');

        // Toggle sensor-only fields
        const sensorFields = document.getElementById('sensor-only-fields');
        if (sensorFields) sensorFields.classList.toggle('hidden', type !== 'sensor');

        // Set values
        const field = (id: string) => document.getElementById(id) as HTMLInputElement;
        field('edit-id').value = isEditing ? (item as any).id : '';
        field('edit-id').disabled = isEditing; // ID can't change when editing
        field('edit-name').value = isEditing ? (item as any).name : '';
        field('edit-cloudkey').value = isEditing ? (item as any).cloudKey : '';
        field('edit-icon').value = isEditing ? (item as any).icon : (type === 'sensor' ? 'fa-microchip' : 'fa-plug');
        field('edit-color').value = isEditing ? (item as any).color : 'blue';
        field('edit-datatype').value = isEditing ? (item as any).dataType : (type === 'sensor' ? 'float' : 'bool');
        field('edit-step').value = isEditing ? String((item as any).step) : '1';

        if (type === 'sensor') {
            field('edit-unit').value = isEditing ? (item as SmartHome.SensorConfig).unit : '';
            field('edit-min').value = isEditing ? String((item as SmartHome.SensorConfig).min) : '0';
            field('edit-max').value = isEditing ? String((item as SmartHome.SensorConfig).max) : '100';
        }

        // Store type for save
        (document.getElementById('editor-modal') as HTMLElement).dataset.type = type;
    }

    function closeEditor(): void {
        const modal = document.getElementById('editor-modal');
        if (modal) modal.classList.add('hidden');
        editingItemIndex = -1;
    }

    function saveEditorItem(): void {
        const modal = document.getElementById('editor-modal');
        if (!modal) return;

        const type = modal.dataset.type as 'sensor' | 'control';
        const field = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();

        const id = field('edit-id');
        const name = field('edit-name');
        const cloudKey = field('edit-cloudkey');
        const icon = field('edit-icon');
        const color = field('edit-color');
        const dataType = field('edit-datatype') as any;
        const step = parseFloat(field('edit-step')) || 1;

        // Validate
        if (!id || !/^[a-zA-Z0-9_]+$/.test(id)) {
            showToast('内部ID 只能包含字母、数字和下划线');
            return;
        }
        if (!name || !cloudKey) {
            showToast('请填写所有必填项');
            return;
        }

        // Check for duplicate IDs (across both sensors and controls)
        const allIds = [...dataModel.sensors.map(s => s.id), ...dataModel.controls.map(c => c.id)];
        const isEditing = editingItemIndex >= 0;
        const currentId = isEditing
            ? (type === 'sensor' ? dataModel.sensors[editingItemIndex].id : dataModel.controls[editingItemIndex].id)
            : null;

        if (!isEditing && allIds.includes(id)) {
            showToast('该 ID 已存在');
            return;
        }
        if (isEditing && currentId !== id && allIds.includes(id)) {
            showToast('该 ID 已存在');
            return;
        }

        if (type === 'sensor') {
            const unit = field('edit-unit');
            const min = parseFloat(field('edit-min')) || 0;
            const max = parseFloat(field('edit-max')) || 100;

            const sensor: SmartHome.SensorConfig = { id, name, cloudKey, icon, color, unit, min, max, dataType, step };

            if (isEditing) {
                dataModel.sensors[editingItemIndex] = sensor;
            } else {
                dataModel.sensors.push(sensor);
            }
        } else {
            const control: SmartHome.ControlConfig = { id, name, cloudKey, icon, color, dataType, step };

            if (isEditing) {
                dataModel.controls[editingItemIndex] = control;
            } else {
                dataModel.controls.push(control);
            }
        }

        SmartHome.Config.saveDataModel(dataModel);
        closeEditor();
        renderForm();
        showToast(isEditing ? '已保存' : '已添加');

        // Refresh monitor page cards
        SmartHome.MonitorPage.resetCards();
    }

    function deleteItem(type: 'sensor' | 'control', index: number): void {
        if (!confirm('确定要删除吗？')) return;

        if (type === 'sensor') {
            dataModel.sensors.splice(index, 1);
        } else {
            dataModel.controls.splice(index, 1);
        }

        SmartHome.Config.saveDataModel(dataModel);
        renderForm();
        SmartHome.MonitorPage.resetCards();
        showToast('已删除');
    }

    export function getConfig(): SmartHome.AppConfig {
        return currentConfig;
    }

    export function getStatus(): ConnectionStatus {
        return connectionStatus;
    }
}
