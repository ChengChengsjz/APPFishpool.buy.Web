"use strict";
var SmartHome;
(function (SmartHome) {
    var MonitorPage;
    (function (MonitorPage) {
        let currentConfig = null;
        let dataModel;
        function init(config) {
            currentConfig = config;
            dataModel = SmartHome.Config.getDataModel();
            renderCards();
            renderDebugPanel();
            setupEventListeners();
            // Set up OneNET API data callback
            SmartHome.OneNetAPI.onData((data, isOnline) => {
                handleApiData(data, isOnline);
            });
            SmartHome.OneNetAPI.onError((err) => {
                console.error('Monitor: API error:', err);
            });
            // Restore cached data for instant display
            const cachedData = localStorage.getItem('fishtank_latest_data');
            if (cachedData) {
                try {
                    handleApiData(JSON.parse(cachedData), false);
                }
                catch (e) { /* ignore parse errors */ }
            }
            // Start polling
            SmartHome.OneNetAPI.startPolling(10000);
        }
        MonitorPage.init = init;
        function setupEventListeners() {
            // Poll rate selector
            const rateSelect = document.getElementById('poll-rate-select');
            rateSelect?.addEventListener('change', () => {
                const ms = parseInt(rateSelect.value);
                console.log('MonitorPage: changing poll rate to', ms, 'ms');
                SmartHome.OneNetAPI.startPolling(ms);
            });
            const addBtn = document.getElementById('add-card-btn');
            addBtn?.addEventListener('click', () => {
                // Switch to settings page, open add sensor dialog
                const settingsTab = document.querySelector('.tab[data-page="settings"]');
                if (settingsTab)
                    settingsTab.click();
                // Trigger the settings page to open sensor add dialog
                setTimeout(() => {
                    const addSensorBtn = document.getElementById('add-sensor-btn');
                    if (addSensorBtn)
                        addSensorBtn.click();
                }, 100);
            });
        }
        function renderCards() {
            const container = document.getElementById('sensor-cards');
            if (!container)
                return;
            let html = '';
            // Render sensor cards
            dataModel.sensors.forEach((s, idx) => {
                html += `<div class="sensor-card" id="card-${s.id}" data-type="sensor" data-idx="${idx}">
                <button class="card-delete-btn" data-type="sensor" data-idx="${idx}" title="删除">&times;</button>
                <div class="card-icon ${s.color}">
                    <i class="fas ${s.icon}"></i>
                </div>
                <div class="card-info">
                    <div class="card-name">${escapeHtml(s.name)}</div>
                    <div class="card-value-row">
                        <span class="card-value" id="val-${s.id}">--</span>
                        <span class="card-unit">${escapeHtml(s.unit)}</span>
                    </div>
                </div>
                <div class="card-status" id="status-${s.id}">
                    <span class="status-dot-inner disconnected"></span>
                    <span class="status-text">等待数据</span>
                </div>
            </div>`;
            });
            // Render control cards
            dataModel.controls.forEach((c, idx) => {
                html += `<div class="sensor-card" id="card-${c.id}" data-type="control" data-idx="${idx}">
                <button class="card-delete-btn" data-type="control" data-idx="${idx}" title="删除">&times;</button>
                <div class="card-icon ${c.color}">
                    <i class="fas ${c.icon}"></i>
                </div>
                <div class="card-info">
                    <div class="card-name">${escapeHtml(c.name)}</div>
                    <div class="card-value-row">
                        <span class="card-value" id="val-${c.id}">--</span>
                    </div>
                </div>
                <div class="card-status" id="status-${c.id}">
                    <span class="status-dot-inner disconnected"></span>
                    <span class="status-text">等待数据</span>
                </div>
            </div>`;
            });
            container.innerHTML = html;
            // Attach delete handlers
            container.querySelectorAll('.card-delete-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const type = btn.dataset.type;
                    const idx = parseInt(btn.dataset.idx || '-1');
                    deleteItem(type, idx);
                });
            });
        }
        function deleteItem(type, index) {
            if (!confirm('确定要删除吗？'))
                return;
            if (type === 'sensor') {
                dataModel.sensors.splice(index, 1);
            }
            else {
                dataModel.controls.splice(index, 1);
            }
            SmartHome.Config.saveDataModel(dataModel);
            renderCards();
            showToast('已删除');
        }
        function showToast(msg) {
            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.textContent = msg;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2500);
        }
        function handleApiData(data, isOnline) {
            updateDebugPanel(data, isOnline);
            // Update status indicator
            const dot = document.getElementById('connection-status');
            if (dot) {
                dot.className = `status-dot ${isOnline ? 'connected' : 'disconnected'}`;
            }
            console.log('Monitor handleApiData - received keys:', Object.keys(data));
            const now = Date.now();
            // Update sensor cards
            dataModel.sensors.forEach(s => {
                console.log('Sensor card:', s.id, 'cloudKey:', s.cloudKey, 'value:', data[s.cloudKey]);
                if (data[s.cloudKey] !== undefined) {
                    const val = data[s.cloudKey];
                    const decimals = SmartHome.Config.getDecimals(s.dataType, s.step);
                    const displayVal = typeof val === 'number' ? val.toFixed(decimals) : String(val);
                    const numVal = typeof val === 'number' ? val : parseFloat(String(val));
                    // Update value
                    const valEl = document.getElementById(`val-${s.id}`);
                    if (valEl)
                        valEl.textContent = displayVal;
                    // Update status
                    const statusEl = document.getElementById(`status-${s.id}`);
                    if (statusEl && !isNaN(numVal)) {
                        if (numVal > s.max) {
                            statusEl.innerHTML = '<span class="status-dot-inner error"></span><span class="status-text error">过高</span>';
                        }
                        else if (numVal < s.min) {
                            statusEl.innerHTML = '<span class="status-dot-inner error"></span><span class="status-text error">过低</span>';
                        }
                        else {
                            statusEl.innerHTML = '<span class="status-dot-inner connected"></span><span class="status-text ok">正常</span>';
                        }
                    }
                    // Cache to storage for chart page
                    if (!isNaN(numVal)) {
                        SmartHome.Storage.pushDataPoint(s.id, numVal, now);
                    }
                }
            });
            // Update control cards
            dataModel.controls.forEach(c => {
                if (data[c.cloudKey] !== undefined) {
                    const val = data[c.cloudKey];
                    const valEl = document.getElementById(`val-${c.id}`);
                    const statusEl = document.getElementById(`status-${c.id}`);
                    if (c.dataType === 'bool') {
                        const isOn = val === true || val === 1 || val === 'true' || val === '1';
                        if (valEl)
                            valEl.textContent = isOn ? '开启' : '关闭';
                        if (statusEl) {
                            statusEl.innerHTML = isOn
                                ? '<span class="status-dot-inner connected"></span><span class="status-text ok">已开启</span>'
                                : '<span class="status-dot-inner disconnected"></span><span class="status-text">已关闭</span>';
                        }
                    }
                    else {
                        if (valEl)
                            valEl.textContent = String(val);
                        if (statusEl) {
                            statusEl.innerHTML = '<span class="status-dot-inner connected"></span><span class="status-text ok">已更新</span>';
                        }
                    }
                }
            });
            // Cache latest raw data
            localStorage.setItem('fishtank_latest_data', JSON.stringify(data));
        }
        function escapeHtml(str) {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
        function resetCards() {
            dataModel = SmartHome.Config.getDataModel();
            renderCards();
        }
        MonitorPage.resetCards = resetCards;
        function refreshConfig(cfg) {
            currentConfig = cfg;
        }
        MonitorPage.refreshConfig = refreshConfig;
        function renderDebugPanel() {
            const existing = document.getElementById('debug-panel');
            if (existing)
                existing.remove();
            const panel = document.createElement('div');
            panel.id = 'debug-panel';
            panel.style.cssText = 'position:fixed;bottom:60px;left:0;right:0;background:rgba(0,0,0,0.85);color:#0f0;font:11px monospace;z-index:9999;border-top:2px solid #0f0;cursor:pointer;transition:max-height 0.3s;';
            panel.title = '点击切换展开/折叠';
            panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px;">
                <span style="color:#ff0;">DEBUG</span>
                <span id="debug-toggle" style="color:#0f0;font-size:14px;transition:transform 0.3s;">▼</span>
            </div>
            <div id="debug-body" style="padding:0 8px 8px;max-height:160px;overflow-y:auto;">
                <div id="debug-content">Waiting...</div>
            </div>
        `;
            document.body.appendChild(panel);
            let expanded = true;
            panel.addEventListener('click', (e) => {
                // Don't toggle if user selected text inside
                if (window.getSelection()?.toString())
                    return;
                expanded = !expanded;
                const body = document.getElementById('debug-body');
                const toggle = document.getElementById('debug-toggle');
                if (body)
                    body.style.display = expanded ? '' : 'none';
                if (toggle)
                    toggle.style.transform = expanded ? '' : 'rotate(-90deg)';
            });
        }
        function updateDebugPanel(data, isOnline) {
            const el = document.getElementById('debug-content');
            if (!el)
                return;
            let html = `<div>online: ${isOnline}</div>`;
            html += `<div>data keys: ${JSON.stringify(Object.keys(data))}</div>`;
            html += `<div>raw data: ${JSON.stringify(data)}</div>`;
            html += '<div style="margin-top:4px;">Sensor card lookup:</div>';
            dataModel.sensors.forEach(s => {
                const found = data[s.cloudKey];
                html += `<div>  cloudKey="${s.cloudKey}" → ${found !== undefined ? `FOUND: ${found}` : 'NOT FOUND'}</div>`;
            });
            el.innerHTML = html;
        }
    })(MonitorPage = SmartHome.MonitorPage || (SmartHome.MonitorPage = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=monitor-page.js.map