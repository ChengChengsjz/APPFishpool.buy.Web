"use strict";
var SmartHome;
(function (SmartHome) {
    var ChartPage;
    (function (ChartPage) {
        let chart = null;
        let currentRange = 'today';
        let refreshTimer = null;
        function init(config) {
            populateDatastreamDropdown();
            setupChart();
            setupEventListeners();
            startAutoRefresh();
        }
        ChartPage.init = init;
        function populateDatastreamDropdown() {
            const select = document.getElementById('datastream-select');
            if (!select)
                return;
            select.innerHTML = '';
            const streams = SmartHome.Storage.getAllDatastreams();
            if (streams.length === 0) {
                const opt = document.createElement('option');
                opt.value = '';
                opt.textContent = '暂无数据流';
                select.appendChild(opt);
                return;
            }
            for (const name of streams) {
                const opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                select.appendChild(opt);
            }
            if (streams.length > 0)
                select.value = streams[0];
        }
        function setupChart() {
            const ctx = document.getElementById('history-chart');
            if (!ctx)
                return;
            chart = new window.Chart(ctx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                            label: '数据',
                            data: [],
                            borderColor: '#1976D2',
                            backgroundColor: 'rgba(25, 118, 210, 0.1)',
                            borderWidth: 2,
                            pointRadius: 4,
                            pointHoverRadius: 6,
                            tension: 0.1,
                            fill: true
                        }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                title: (items) => items[0]?.label || '',
                                label: (item) => `${item.parsed.y}`
                            }
                        }
                    },
                    scales: {
                        x: {
                            ticks: {
                                maxRotation: 45,
                                maxTicksLimit: 8
                            },
                            grid: { color: 'rgba(0,0,0,0.05)' }
                        },
                        y: {
                            beginAtZero: false,
                            grid: { color: 'rgba(0,0,0,0.05)' }
                        }
                    }
                }
            });
        }
        function setupEventListeners() {
            const select = document.getElementById('datastream-select');
            if (select) {
                select.addEventListener('change', () => loadChartData());
            }
            const chips = document.querySelectorAll('#time-range-chips .chip');
            chips.forEach(chip => {
                chip.addEventListener('click', () => {
                    chips.forEach(c => c.classList.remove('active'));
                    chip.classList.add('active');
                    currentRange = chip.dataset.range || 'today';
                    loadChartData();
                });
            });
        }
        function getTimeRange() {
            const now = Date.now();
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            switch (currentRange) {
                case 'today':
                    return [todayStart.getTime(), now];
                case '7days':
                    return [now - 7 * 24 * 60 * 60 * 1000, now];
                case '30days':
                    return [now - 30 * 24 * 60 * 60 * 1000, now];
                default:
                    return [todayStart.getTime(), now];
            }
        }
        function loadChartData() {
            const select = document.getElementById('datastream-select');
            if (!select || !select.value)
                return;
            const name = select.value;
            const [from, to] = getTimeRange();
            const loading = document.getElementById('chart-loading');
            if (loading)
                loading.classList.remove('hidden');
            // Read from localStorage cache (populated by monitor-page HTTP polling)
            const data = SmartHome.Storage.getRange(name, from, to);
            updateChart(data, name);
            if (loading)
                loading.classList.add('hidden');
        }
        function formatLabel(ts) {
            const d = new Date(ts);
            return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
        }
        function updateChart(data, label) {
            if (!chart)
                return;
            const pointCount = data.length;
            let pointRadius = 4;
            if (pointCount > 200)
                pointRadius = 0;
            else if (pointCount > 50)
                pointRadius = 2;
            chart.data.labels = data.map(d => formatLabel(d.timestamp));
            chart.data.datasets[0].label = label;
            chart.data.datasets[0].data = data.map(d => d.value);
            chart.data.datasets[0].pointRadius = pointRadius;
            chart.update();
        }
        function startAutoRefresh() {
            refreshTimer = window.setInterval(() => {
                const page = document.getElementById('page-chart');
                if (page && page.classList.contains('active')) {
                    loadChartData();
                }
            }, 60000);
        }
        function refresh() {
            populateDatastreamDropdown();
            loadChartData();
        }
        ChartPage.refresh = refresh;
        function cleanup() {
            if (refreshTimer) {
                clearInterval(refreshTimer);
                refreshTimer = null;
            }
        }
        ChartPage.cleanup = cleanup;
    })(ChartPage = SmartHome.ChartPage || (SmartHome.ChartPage = {}));
})(SmartHome || (SmartHome = {}));
//# sourceMappingURL=chart-page.js.map