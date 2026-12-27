'use strict';
'require ui';
'require rpc';
'require poll';

var translations = {
	"en": {
		"Zaawansowana diagnostyka modułów SFP": "Advanced SFP Diagnostics",
		"Informacje o module": "Module Information",
		"Status połączenia": "Connection Status",
		"Połączony": "Connected",
		"Brak linku": "No Link",
		"Producent": "Vendor",
		"Model (PN)": "Model (PN)",
		"Numer seryjny (SN)": "Serial Number (SN)",
		"Status slotu": "Slot Status",
		"Brak wkładki SFP": "No SFP module",
		"Status połączenia (Link)": "Link Status",
		"Parametry pracy w czasie rzeczywistym (DDM)": "Real-time Diagnostics (DDM)",
		"Temperatura modułu": "Module Temperature",
		"Napięcie zasilania": "Supply Voltage",
		"Prąd lasera (Bias Current)": "Laser Bias Current",
		"Moc nadawania (TX Power)": "Transmit Power (TX)",
		"Moc odbierania (RX Power)": "Receive Power (RX)",
		"Specyfikacja techniczna": "Technical Specification",
		"Typ modułu": "Identifier",
		"Typ złącza": "Connector Type",
		"Długość fali - TX": "Wavelength - TX",
		"Szybkość nominalna": "Nominal Bitrate",
		"Kodowanie linii": "Encoding",
		"Zasięg (SMF)": "Reach (SMF)",
		"Obsługiwane standardy": "Standard Compliance",
		"Wersja (Rev)": "Revision (Rev)",
		"Data produkcji": "Manufacturing Date",
		"OUI Producenta": "Vendor OUI",
		"Statusy diagnostyczne": "Diagnostic Status",
		"Aktywne alarmy": "Active Alarms",
		"Zaimplementowane funkcje": "Implemented Options",
		"Odśwież dane": "Refresh Data",
		"SFP/Optical Transceivers": "SFP/Optical Transceivers",
		"Auto-odświeżanie": "Auto-refresh",
		"Wyłączone": "Disabled",
		"Brak (Wszystkie parametry w normie)": "None (All parameters normal)",
		"Historia parametrów sygnału": "Signal Parameters History",
		"Zbieranie danych (potrzeba min. 2 pomiarów). Ustaw auto-odświeżanie...": "Collecting data (need at least 2 measurements). Set auto-refresh...",
		"Brak": "None",
		"Ukryj": "Hide",
		"Pokaż": "Show"
	}
};

var _ = function(s) {
	var lang = document.querySelector('html').getAttribute('lang') || 'pl';
	if (lang.indexOf('en') === 0 && translations["en"] && translations["en"][s]) return translations["en"][s];
	return L.tr ? L.tr(s) : s;
};

return L.view.extend({
	handleSave: null, handleSaveApply: null, handleReset: null,

	callSfpStatus: L.rpc.declare({
		object: 'sfp',
		method: 'status',
		params: [ 'interface' ]
	}),

	ensureStyles: function() {
		if (document.getElementById('sfp-diag-styles')) return;
		var style = document.createElement('style');
		style.id = 'sfp-diag-styles';
		style.textContent = [
			'.sfp-diag-root {',
			'	--sfp-card-bg: #f9f9f9;',
			'	--sfp-card-border: #ccc;',
			'	--sfp-svg-bg: #fff;',
			'	--sfp-plot-bg: #fff;',
			'	--sfp-plot-border: #999;',
			'	--sfp-grid: #e0e0e0;',
			'	--sfp-axis: #666;',
			'	--sfp-tx: #0055ff;',
			'	--sfp-tx-label: #0055ff;',
			'	--sfp-rx: #22aa22;',
			'	--sfp-rx-label: #22aa22;',
			'	--sfp-temp: #000000;',
			'	--sfp-temp-label: #333333;',
			'	--sfp-area-op: 0.1;',
			'	--sfp-ok: green;',
			'	--sfp-warn: orange;',
			'	--sfp-err: red;',
			'}',
			'html[data-darkmode="true"] .sfp-diag-root {',
			'	--sfp-card-bg: rgba(var(--ae-over-rgb, 255, 255, 255), 0.03);',
			'	--sfp-card-border: var(--ae-line, rgba(148, 163, 184, 0.22));',
			'	--sfp-svg-bg: transparent;',
			'	--sfp-plot-bg: var(--ae-node, rgba(15, 23, 42, 0.55));',
			'	--sfp-plot-border: var(--ae-line, rgba(148, 163, 184, 0.28));',
			'	--sfp-grid: rgba(148, 163, 184, 0.18);',
			'	--sfp-axis: var(--ae-muted, #94a3b8);',
			'	--sfp-tx: var(--ae-cyan, #38bdf8);',
			'	--sfp-tx-label: var(--ae-cyan, #38bdf8);',
			'	--sfp-rx: var(--ae-green, #34d399);',
			'	--sfp-rx-label: var(--ae-green, #34d399);',
			'	--sfp-temp: var(--ae-amber, #f59e0b);',
			'	--sfp-temp-label: var(--ae-amber, #f59e0b);',
			'	--sfp-area-op: 0.18;',
			'	--sfp-ok: var(--ae-green, #34d399);',
			'	--sfp-warn: var(--ae-amber, #f59e0b);',
			'	--sfp-err: var(--ae-rose, #fb7185);',
			'}',
			'.sfp-diag-root .sfp-chart-card {',
			'	flex: 1;',
			'	min-width: 310px;',
			'	margin: 5px;',
			'	border: 1px solid var(--sfp-card-border);',
			'	background: var(--sfp-card-bg);',
			'	padding: 5px;',
			'	border-radius: 6px;',
			'	box-sizing: border-box;',
			'}',
			'.sfp-diag-root .sfp-chart-svg {',
			'	display: block;',
			'	background: var(--sfp-svg-bg);',
			'	font-family: var(--font-mono, monospace);',
			'}',
			'.sfp-diag-root .sfp-chart-plot {',
			'	fill: var(--sfp-plot-bg);',
			'	stroke: var(--sfp-plot-border);',
			'	stroke-width: 1;',
			'}',
			'.sfp-diag-root .sfp-chart-grid {',
			'	stroke: var(--sfp-grid);',
			'	stroke-dasharray: 2, 2;',
			'}',
			'.sfp-diag-root .sfp-chart-axis {',
			'	font-size: 9px;',
			'	fill: var(--sfp-axis);',
			'}',
			'.sfp-diag-root .sfp-chart-label {',
			'	font-size: 11px;',
			'	font-weight: bold;',
			'	fill: var(--sfp-series-label);',
			'}',
			'.sfp-diag-root .sfp-chart-last {',
			'	font-size: 11px;',
			'	font-weight: bold;',
			'	fill: var(--sfp-series);',
			'}',
			'.sfp-diag-root .sfp-chart-area {',
			'	fill: var(--sfp-series);',
			'	fill-opacity: var(--sfp-area-op);',
			'	stroke: none;',
			'}',
			'.sfp-diag-root .sfp-chart-line {',
			'	fill: none;',
			'	stroke: var(--sfp-series);',
			'	stroke-width: 1.6;',
			'	stroke-linejoin: round;',
			'	stroke-linecap: round;',
			'}',
			'.sfp-diag-root .sfp-series-tx {',
			'	--sfp-series: var(--sfp-tx);',
			'	--sfp-series-label: var(--sfp-tx-label);',
			'}',
			'.sfp-diag-root .sfp-series-rx {',
			'	--sfp-series: var(--sfp-rx);',
			'	--sfp-series-label: var(--sfp-rx-label);',
			'}',
			'.sfp-diag-root .sfp-series-temp {',
			'	--sfp-series: var(--sfp-temp);',
			'	--sfp-series-label: var(--sfp-temp-label);',
			'}',
			'.sfp-diag-root .sfp-val-tx {',
			'	color: var(--sfp-tx);',
			'	font-weight: bold;',
			'}',
			'.sfp-diag-root .sfp-val-rx {',
			'	color: var(--sfp-rx);',
			'	font-weight: bold;',
			'}',
			'.sfp-diag-root .sfp-status-ok { color: var(--sfp-ok); }',
			'.sfp-diag-root .sfp-status-warn { color: var(--sfp-warn); }',
			'.sfp-diag-root .sfp-status-err { color: var(--sfp-err); }'
		].join('\n');
		document.head.appendChild(style);
	},

	updateHistory: function(iface, tx, rx, temp) {
		let key = 'sfp_hist_' + iface;
		let history = JSON.parse(sessionStorage.getItem(key) || '[]');
		let valTX = parseFloat(String(tx).replace(/[^0-9.-]/g, ''));
		let valRX = parseFloat(String(rx).replace(/[^0-9.-]/g, ''));
		let valTemp = parseFloat(String(temp).replace(/[^0-9.-]/g, ''));

		if (!isNaN(valTX) && !isNaN(valRX) && !isNaN(valTemp)) {
			history.push({ tx: valTX, rx: valRX, temp: valTemp });
			if (history.length > 120) history.shift();
			sessionStorage.setItem(key, JSON.stringify(history));
		}
		return history;
	},

	renderChart: function(iface, history) {
		let isHidden = sessionStorage.getItem('sfp_chart_hidden') === 'true';
		let chartContainer = E('div', { 'id': 'sfp_charts_wrapper', 'style': isHidden ? 'display:none' : 'display: flex; flex-wrap: wrap; margin: 5px -5px;' });

		if (!history || history.length < 2) {
			chartContainer.appendChild(E('em', _('Zbieranie danych (potrzeba min. 2 pomiarów). Ustaw auto-odświeżanie...')));
			return chartContainer;
		}

		let width = 330, height = 160, paddingL = 42, paddingR = 10, paddingT = 20, paddingB = 40;

		let renderSingle = (data, seriesClass, label, unit, decimals) => {
			let vals = data.filter(v => !isNaN(v));
			let min = Math.min(...vals), max = Math.max(...vals);
			let range = max - min;
			if (range < 0.2) { min -= 0.5; max += 0.5; } else { min -= range * 0.1; max += range * 0.1; }

			let getX = (i) => paddingL + (i * (width - paddingL - paddingR) / 119);
			let getY = (v) => height - paddingB - ((v - min) * (height - paddingB - paddingT) / (max - min));

			let grid = "";
			for (let i = 0; i <= 4; i++) {
				let y = height - paddingB - (i * (height - paddingB - paddingT) / 4);
				grid += `<line class="sfp-chart-grid" x1="${paddingL}" y1="${y}" x2="${width - paddingR}" y2="${y}" />`;
			}
			for (let i = 0; i <= 6; i++) {
				let x = paddingL + (i * (width - paddingL - paddingR) / 6);
				grid += `<line class="sfp-chart-grid" x1="${x}" y1="${paddingT}" x2="${x}" y2="${height - paddingB}" />`;
			}

			let path = "", area = `M${paddingL},${height - paddingB}`;
			data.forEach((v, i) => {
				let x = getX(i), y = getY(v);
				path += (i === 0 ? "M" : " L") + x + "," + y;
				area += " L" + x + "," + y;
			});
			area += ` L${getX(data.length - 1)},${height - paddingB} Z`;

			return `<div class="sfp-chart-card ${seriesClass}">
				<svg class="sfp-chart-svg" width="100%" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
					<rect class="sfp-chart-plot" x="${paddingL}" y="${paddingT}" width="${width - paddingL - paddingR}" height="${height - paddingB - paddingT}" />
					${grid}
					<path class="sfp-chart-area" d="${area}" />
					<path class="sfp-chart-line" d="${path}" />
					<text class="sfp-chart-axis" x="${paddingL - 5}" y="${getY(max) + 4}" text-anchor="end">${max.toFixed(1)}</text>
					<text class="sfp-chart-axis" x="${paddingL - 5}" y="${getY(min) + 4}" text-anchor="end">${min.toFixed(1)}</text>
					<text class="sfp-chart-label" x="${paddingL}" y="${height - 10}">${label}</text>
					<text class="sfp-chart-last" x="${width - paddingR}" y="${height - 10}" text-anchor="end">Last: ${data[data.length - 1].toFixed(decimals)}${unit}</text>
				</svg></div>`;
		};

		chartContainer.innerHTML =
			renderSingle(history.map(h => h.tx), 'sfp-series-tx', 'TX Power', 'dBm', 2) +
			renderSingle(history.map(h => h.rx), 'sfp-series-rx', 'RX Power', 'dBm', 2) +
			renderSingle(history.map(h => h.temp), 'sfp-series-temp', 'Temperature', '°C', 1);
		return chartContainer;
	},

	renderSfpTable: function(iface, data) {
		if (!data || !data.ethtool) return E('div', { 'class': 'alert-message warning' }, _('Brak danych'));
		var e = data.ethtool, s = data.status || {};

		if (!e.vendor_name || e.vendor_name === "" || e.vendor_name === "N/A") {
			return E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Informacje o module') + ' ' + iface.toUpperCase()),
				E('div', { 'class': 'table cbi-section-table' }, [
					E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td', 'style': 'width:35%' }, _('Status slotu')), E('div', { 'class': 'td' }, E('strong', { 'class': 'sfp-status-err' }, _('Brak wkładki SFP'))) ]),
					E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Status połączenia (Link)')), E('div', { 'class': 'td' }, E('strong', { 'class': 'sfp-status-err' }, _('Brak linku'))) ])
				])
			]);
		}

		let history = this.updateHistory(iface, e.tx_power_dbm, e.rx_power_dbm, e.module_temp);

		let alarmContent;
		if (e.active_alarms && e.active_alarms !== '' && e.active_alarms !== 'N/A') {
			let isWarning = e.active_alarms.toLowerCase().includes('warning') && !e.active_alarms.toLowerCase().includes('alarm');
			let statusClass = isWarning ? 'sfp-status-warn' : 'sfp-status-err';
			alarmContent = E('strong', { 'class': statusClass }, e.active_alarms.replace(/,/g, ', '));
		} else {
			alarmContent = E('strong', { 'class': 'sfp-status-ok' }, _('Brak (Wszystkie parametry w normie)'));
		}

		return E('div', { 'class': 'cbi-section' }, [
			E('h3', _('Informacje o module') + ' ' + iface.toUpperCase()),
			E('div', { 'class': 'table cbi-section-table' }, [
				E('div', { 'class': 'tr' }, [
					E('div', { 'class': 'td', 'style': 'width:35%' }, _('Status połączenia')),
					E('div', { 'class': 'td' }, s.link_up ? E('strong', { 'class': 'sfp-status-ok' }, _('Połączony')) : E('strong', { 'class': 'sfp-status-err' }, _('Brak linku')))
				]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Producent')), E('div', { 'class': 'td' }, e.vendor_name) ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Model (PN)')), E('div', { 'class': 'td' }, e.vendor_pn) ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Numer seryjny (SN)')), E('div', { 'class': 'td' }, e.vendor_sn) ])
			]),

			E('h3', _('Parametry pracy w czasie rzeczywistym (DDM)')),
			E('div', { 'class': 'table cbi-section-table' }, [
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td', 'style': 'width:35%' }, _('Temperatura modułu')), E('div', { 'class': 'td', 'style': 'font-weight:bold' }, e.module_temp + ' °C') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Napięcie zasilania')), E('div', { 'class': 'td' }, e.module_voltage + ' V') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Prąd lasera (Bias Current)')), E('div', { 'class': 'td' }, e.bias_current + ' mA') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Moc nadawania (TX Power)')), E('div', { 'class': 'td sfp-val-tx' }, e.tx_power_dbm + ' dBm (' + e.tx_power + ' mW)') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Moc odbierania (RX Power)')), E('div', { 'class': 'td sfp-val-rx' }, e.rx_power_dbm + ' dBm (' + e.rx_power + ' mW)') ])
			]),

			E('div', { 'class': 'cbi-section' }, [
				E('h3', { 'style': 'display:flex; justify-content:space-between; align-items:center;' }, [
					_('Historia parametrów sygnału'),
					E('button', {
						'class': 'btn',
						'click': function(ev) {
							let wrapper = document.getElementById('sfp_charts_wrapper');
							let isHidden = wrapper.style.display === 'none';
							wrapper.style.display = isHidden ? 'flex' : 'none';
							ev.target.textContent = isHidden ? _('Ukryj') : _('Pokaż');
							sessionStorage.setItem('sfp_chart_hidden', isHidden ? 'false' : 'true');
						}
					}, sessionStorage.getItem('sfp_chart_hidden') === 'true' ? _('Pokaż') : _('Ukryj'))
				]),
				this.renderChart(iface, history)
			]),

			E('h3', _('Specyfikacja techniczna')),
			E('div', { 'class': 'table cbi-section-table' }, [
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td', 'style': 'width:35%' }, _('Typ modułu')), E('div', { 'class': 'td' }, e.identifier_description || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Typ złącza')), E('div', { 'class': 'td' }, e.connector_description || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Długość fali - TX')), E('div', { 'class': 'td' }, e.laser_wavelength || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Szybkość nominalna')), E('div', { 'class': 'td' }, e.bitrate_nominal ? e.bitrate_nominal + ' Mbps' : 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Kodowanie linii')), E('div', { 'class': 'td' }, e.encoding_description || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Zasięg (SMF)')), E('div', { 'class': 'td' }, e.smf_km || e.smf_m || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Obsługiwane standardy')), E('div', { 'class': 'td' }, e.transceiver_type || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Wersja (Rev)')), E('div', { 'class': 'td' }, e.vendor_rev || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Data produkcji')), E('div', { 'class': 'td' }, e.date_code || 'N/A') ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('OUI Producenta')), E('div', { 'class': 'td' }, e.vendor_oui || 'N/A') ])
			]),

			E('h3', _('Statusy diagnostyczne')),
			E('div', { 'class': 'table cbi-section-table' }, [
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td', 'style': 'width:35%' }, _('Aktywne alarmy')), E('div', { 'class': 'td' }, alarmContent) ]),
				E('div', { 'class': 'tr' }, [ E('div', { 'class': 'td' }, _('Zaimplementowane funkcje')), E('div', { 'class': 'td' }, e.options ? e.options.replace(/,/g, ', ') : _('Brak')) ])
			])
		]);
	},

	render: function() {
		this.ensureStyles();

		return this.callSfpStatus().then(L.bind(function(data) {
			var container = E('div', { 'class': 'sfp-diag-root' });
			var activeTab = window.location.hash ? window.location.hash.substring(1) : 'sfp1';
			var update = L.bind(function() {
				this.callSfpStatus().then(L.bind(function(newData) {
					var node = document.getElementById('sfp_content');
					if (node) { node.innerHTML = ''; node.appendChild(this.renderSfpTable(activeTab, newData[activeTab])); }
				}, this));
			}, this);

			var interval = parseInt(sessionStorage.getItem('luci-sfp-refresh-interval') || '0');
			if (interval > 0) { L.Poll.add(update, interval); }

			var tabs = E('ul', { 'class': 'cbi-tabmenu' }, [
				E('li', { 'class': activeTab === 'sfp1' ? 'cbi-tab' : 'cbi-tab-disabled' }, [ E('a', { 'href': '#sfp1', 'click': (ev) => { ev.preventDefault(); activeTab = 'sfp1'; update(); window.location.hash = 'sfp1'; document.querySelectorAll('.cbi-tabmenu li').forEach(li => li.className='cbi-tab-disabled'); ev.target.parentNode.className='cbi-tab'; } }, 'SFP1 (WAN)') ]),
				E('li', { 'class': activeTab === 'sfp2' ? 'cbi-tab' : 'cbi-tab-disabled' }, [ E('a', { 'href': '#sfp2', 'click': (ev) => { ev.preventDefault(); activeTab = 'sfp2'; update(); window.location.hash = 'sfp2'; document.querySelectorAll('.cbi-tabmenu li').forEach(li => li.className='cbi-tab-disabled'); ev.target.parentNode.className='cbi-tab'; } }, 'SFP2 (LAN)') ])
			]);

			container.appendChild(E('h2', _('Zaawansowana diagnostyka modułów SFP')));
			container.appendChild(tabs);
			container.appendChild(E('div', { 'id': 'sfp_content' }, [ this.renderSfpTable(activeTab, data[activeTab]) ]));

			var refreshSelect = E('select', { 'style': 'margin-left:10px', 'change': (ev) => { sessionStorage.setItem('luci-sfp-refresh-interval', ev.target.value); location.reload(); }}, [
				E('option', { 'value': '0' }, _('Wyłączone')), E('option', { 'value': '5' }, '5s'), E('option', { 'value': '10' }, '10s'), E('option', { 'value': '30' }, '30s')
			]);
			refreshSelect.value = interval.toString();

			container.appendChild(E('div', { 'class': 'cbi-page-actions' }, [
				E('button', { 'class': 'btn cbi-button-action important', 'click': update }, _('Odśwież dane')),
				E('span', { 'style': 'margin-left:20px; font-weight:bold' }, _('Auto-odświeżanie') + ':'),
				refreshSelect
			]));
			return container;
		}, this));
	}
});
