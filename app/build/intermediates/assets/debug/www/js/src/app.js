"use strict";
var SmartHome;
(function (SmartHome) {
    var App;
    (function (App) {
        App.currentPage = 'monitor';
        function setupTabs() {
            const tabs = document.querySelectorAll('.tab');
            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const pageName = tab.dataset.page;
                    if (!pageName)
                        return;
                    switchPage(pageName);
                });
            });
        }
        function switchPage(pageName) {
            App.currentPage = pageName;
            document.querySelectorAll('.tab').forEach(t => {
                t.classList.toggle('active', t.dataset.page === pageName);
            });
            document.querySelectorAll('.page').forEach(p => {
                p.classList.toggle('active', p.id === `page-${pageName}`);
            });
            switch (pageName) {
                case 'chart':
                    SmartHome.ChartPage.refresh();
                    break;
                case 'control':
                    SmartHome.ControlPage.updateConfig(SmartHome.SettingsPage.getConfig());
                    break;
            }
        }
        function updateMonitorStatus(status) {
            const dot = document.getElementById('connection-status');
            if (dot) {
                dot.className = `status-dot ${status === 'online' ? 'connected' : 'disconnected'}`;
            }
        }
        function init() {
            const config = SmartHome.Config.loadConfig();
            SmartHome.Storage.trimOlderThan(30);
            setupTabs();
            console.log('App init - isConfigured:', SmartHome.Config.isConfigured());
            // Initialize OneNET API client if configured (settings page may override with saved config)
            if (SmartHome.Config.isConfigured()) {
                console.log('App init - calling OneNetAPI.init');
                SmartHome.OneNetAPI.init(config);
            }
            console.log('App init - calling MonitorPage.init');
            SmartHome.MonitorPage.init(config);
            SmartHome.ChartPage.init(config);
            SmartHome.ControlPage.init(config);
            SmartHome.SettingsPage.init(config, (status) => {
                updateMonitorStatus(status);
            });
            console.log('Smart Home IoT app initialized');
        }
        document.addEventListener('DOMContentLoaded', init);
    })(App = SmartHome.App || (SmartHome.App = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=app.js.map