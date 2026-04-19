namespace SmartHome.App {
    export let currentPage = 'monitor';

    function setupTabs(): void {
        const tabs = document.querySelectorAll('.tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const pageName = (tab as HTMLElement).dataset.page;
                if (!pageName) return;
                switchPage(pageName);
            });
        });
    }

    function switchPage(pageName: string): void {
        currentPage = pageName;

        document.querySelectorAll('.tab').forEach(t => {
            t.classList.toggle('active', (t as HTMLElement).dataset.page === pageName);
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

    function updateMonitorStatus(status: 'online' | 'offline' | 'testing' | 'unconfigured' | 'configured'): void {
        const dot = document.getElementById('connection-status');
        if (dot) {
            dot.className = `status-dot ${status === 'online' ? 'connected' : 'disconnected'}`;
        }
    }

    function init(): void {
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
}
