/* ============================================
   ValutenKalkulator.bg - Main Application v1
   Currency converter with Frankfurter API
   Light & Dark theme, animations, rating
   ============================================ */

(function () {
    'use strict';

    const API_BASE = '/api/proxy.php';
    const RATING_API = '/api/rating.php';

    // Client-side cache TTLs (ms)
    const CACHE_TTL_RATES = 60 * 1000;       // 60s
    const CACHE_TTL_HISTORY = 5 * 60 * 1000;  // 5min

    // Currency metadata: symbol, Bulgarian name, flag emoji
    const CURRENCIES = {
        EUR: { name: 'Евро', flag: '\u{1F1EA}\u{1F1FA}', sign: '\u20AC' },
        USD: { name: 'Щатски долар', flag: '\u{1F1FA}\u{1F1F8}', sign: '$' },
        GBP: { name: 'Британска лира', flag: '\u{1F1EC}\u{1F1E7}', sign: '\u00A3' },
        CHF: { name: 'Швейцарски франк', flag: '\u{1F1E8}\u{1F1ED}', sign: 'Fr' },
        JPY: { name: 'Японска йена', flag: '\u{1F1EF}\u{1F1F5}', sign: '\u00A5' },
        CAD: { name: 'Канадски долар', flag: '\u{1F1E8}\u{1F1E6}', sign: 'C$' },
        AUD: { name: 'Австралийски долар', flag: '\u{1F1E6}\u{1F1FA}', sign: 'A$' },
        TRY: { name: 'Турска лира', flag: '\u{1F1F9}\u{1F1F7}', sign: '\u20BA' },
        RON: { name: 'Румънска лея', flag: '\u{1F1F7}\u{1F1F4}', sign: 'lei' },
        PLN: { name: 'Полска злота', flag: '\u{1F1F5}\u{1F1F1}', sign: 'z\u0142' },
        CZK: { name: 'Чешка крона', flag: '\u{1F1E8}\u{1F1FF}', sign: 'K\u010D' },
        SEK: { name: 'Шведска крона', flag: '\u{1F1F8}\u{1F1EA}', sign: 'kr' },
        NOK: { name: 'Норвежка крона', flag: '\u{1F1F3}\u{1F1F4}', sign: 'kr' },
        DKK: { name: 'Датска крона', flag: '\u{1F1E9}\u{1F1F0}', sign: 'kr' },
        HUF: { name: 'Унгарски форинт', flag: '\u{1F1ED}\u{1F1FA}', sign: 'Ft' },
        HRK: { name: 'Хърватска куна', flag: '\u{1F1ED}\u{1F1F7}', sign: 'kn' },
        CNY: { name: 'Китайски юан', flag: '\u{1F1E8}\u{1F1F3}', sign: '\u00A5' },
        INR: { name: 'Индийска рупия', flag: '\u{1F1EE}\u{1F1F3}', sign: '\u20B9' },
        KRW: { name: 'Южнокорейски вон', flag: '\u{1F1F0}\u{1F1F7}', sign: '\u20A9' },
        BRL: { name: 'Бразилски реал', flag: '\u{1F1E7}\u{1F1F7}', sign: 'R$' },
        MXN: { name: 'Мексиканско песо', flag: '\u{1F1F2}\u{1F1FD}', sign: 'Mex$' },
        ZAR: { name: 'Южноафрикански ранд', flag: '\u{1F1FF}\u{1F1E6}', sign: 'R' },
        SGD: { name: 'Сингапурски долар', flag: '\u{1F1F8}\u{1F1EC}', sign: 'S$' },
        HKD: { name: 'Хонконгски долар', flag: '\u{1F1ED}\u{1F1F0}', sign: 'HK$' },
        NZD: { name: 'Новозеландски долар', flag: '\u{1F1F3}\u{1F1FF}', sign: 'NZ$' },
        THB: { name: 'Тайландски бат', flag: '\u{1F1F9}\u{1F1ED}', sign: '\u0E3F' },
        MYR: { name: 'Малайзийски рингит', flag: '\u{1F1F2}\u{1F1FE}', sign: 'RM' },
        PHP: { name: 'Филипинско песо', flag: '\u{1F1F5}\u{1F1ED}', sign: '\u20B1' },
        IDR: { name: 'Индонезийска рупия', flag: '\u{1F1EE}\u{1F1E9}', sign: 'Rp' },
        ISK: { name: 'Исландска крона', flag: '\u{1F1EE}\u{1F1F8}', sign: 'kr' },
        ILS: { name: 'Израелски шекел', flag: '\u{1F1EE}\u{1F1F1}', sign: '\u20AA' },
    };

    // Priority order for display
    const PRIORITY_CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'TRY', 'RON', 'PLN', 'CZK', 'HUF', 'SEK', 'NOK', 'DKK', 'JPY', 'CAD', 'AUD', 'CNY', 'INR', 'KRW', 'BRL', 'MXN', 'ZAR', 'SGD', 'HKD', 'NZD', 'THB', 'MYR', 'PHP', 'IDR', 'ISK', 'ILS'];

    // State
    let rates = {};
    let ratesDate = '';
    let fromCurrency = 'EUR';
    let toCurrency = 'USD';
    let amount = 1;
    let lastResult = null;
    let convChartInstance = null;
    let convChartVersion = 0;
    let userInteracted = false;

    // DOM elements
    const $amountInput = document.getElementById('amount');
    const $fromSearch = document.getElementById('fromSearch');
    const $toSearch = document.getElementById('toSearch');
    const $fromDropdown = document.getElementById('fromDropdown');
    const $toDropdown = document.getElementById('toDropdown');
    const $resultValue = document.getElementById('resultValue');
    const $resultRate = document.getElementById('resultRate');
    const $resultSection = document.getElementById('resultSection');
    const $swapBtn = document.getElementById('swapBtn');
    const $loading = document.getElementById('loading');
    const $error = document.getElementById('errorMsg');
    const $updatedTime = document.getElementById('updatedTime');
    const $shareBtn = document.getElementById('shareBtn');
    const $pdfBtn = document.getElementById('pdfBtn');
    const $ratingInfo = document.getElementById('ratingInfo');
    const $ratingThanks = document.getElementById('ratingThanks');

    // ============================================
    // Theme
    // ============================================

    function isDark() { return document.documentElement.classList.contains('dark'); }

    function getEffectiveTheme() {
        const stored = localStorage.getItem('vk_theme');
        return stored || 'dark';
    }

    function applyTheme(theme) {
        document.documentElement.classList.add('theme-transition');
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('vk_theme', theme);
        updateFloatingIconColors();
        if (convChartInstance) renderConversionChart();
        setTimeout(function () {
            document.documentElement.classList.remove('theme-transition');
        }, 350);
    }

    function initTheme() {
        var toggle = document.getElementById('themeToggle');
        if (!toggle) return;
        toggle.addEventListener('click', function () {
            applyTheme(isDark() ? 'light' : 'dark');
        });
    }

    // ============================================
    // Client-side caching (sessionStorage)
    // ============================================

    function cacheGet(key) {
        try {
            var raw = sessionStorage.getItem('vk_' + key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    function cacheSet(key, data) {
        try {
            sessionStorage.setItem('vk_' + key, JSON.stringify({ data: data, ts: Date.now() }));
        } catch (e) { /* quota exceeded */ }
    }

    function cachedFetch(url, cacheKey, ttl) {
        var cached = cacheGet(cacheKey);
        if (cached && Date.now() - cached.ts < ttl) {
            return Promise.resolve(cached.data);
        }
        return fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (json) {
                cacheSet(cacheKey, json);
                return json;
            });
    }

    // ============================================
    // Fetch rates
    // ============================================

    function fetchRates() {
        showLoading(true);
        return cachedFetch(API_BASE + '?action=rates&base=EUR', 'rates', CACHE_TTL_RATES)
            .then(function (data) {
                if (data.error) throw new Error(data.error);
                rates = data.rates || {};
                ratesDate = data.date || '';
                showLoading(false);
            })
            .catch(function (err) {
                showLoading(false);
                showError('Неуспешно зареждане на курсове. Моля, опитайте по-късно.');
                console.error('Rates fetch error:', err);
            });
    }

    // ============================================
    // Calculator
    // ============================================

    function calculate() {
        if (!fromCurrency || !toCurrency || !rates[fromCurrency] || !rates[toCurrency]) return;

        var amt = parseFloat($amountInput.value) || 0;
        amount = amt;
        if (amt <= 0) {
            $resultSection.style.display = 'none';
            return;
        }

        // EUR-based cross rate
        var fromInEur = 1 / rates[fromCurrency];  // how many EUR per 1 unit of fromCurrency
        var toPerEur = rates[toCurrency];          // how many toCurrency per 1 EUR
        var rate = fromInEur * toPerEur;
        lastResult = amt * rate;

        $resultValue.textContent = formatNumber(lastResult) + ' ' + toCurrency;
        $resultRate.textContent = '1 ' + fromCurrency + ' = ' + formatNumber(rate) + ' ' + toCurrency;
        $resultSection.style.display = '';

        // Pulse animation
        $resultValue.classList.remove('result-pulse');
        void $resultValue.offsetWidth;
        $resultValue.classList.add('result-pulse');

        if (ratesDate) {
            $updatedTime.textContent = 'Курс от ' + ratesDate + ' (ЕЦБ)';
        }

        updateUrl();
        updateSeo();
        debouncedRenderChart();
    }

    function formatNumber(val) {
        if (val === 0) return '0';
        if (Math.abs(val) < 0.0001) return val.toFixed(6);
        if (Math.abs(val) < 1) return val.toFixed(4);
        if (Math.abs(val) < 1000) return val.toFixed(4);
        return val.toLocaleString('bg-BG', { maximumFractionDigits: 2 });
    }

    // ============================================
    // Dropdowns
    // ============================================

    function getAvailableCurrencies() {
        var available = [];
        PRIORITY_CURRENCIES.forEach(function (code) {
            if (rates[code] !== undefined && CURRENCIES[code]) {
                available.push(code);
            }
        });
        // Add any remaining from rates
        Object.keys(rates).forEach(function (code) {
            if (available.indexOf(code) === -1 && CURRENCIES[code]) {
                available.push(code);
            }
        });
        return available;
    }

    function filterCurrencies(query) {
        var all = getAvailableCurrencies();
        if (!query) return all;
        var q = query.toUpperCase();
        return all.filter(function (code) {
            var meta = CURRENCIES[code];
            return code.indexOf(q) !== -1 ||
                (meta && meta.name.toUpperCase().indexOf(q) !== -1);
        });
    }

    function renderDropdownItems(container, currencies, onSelect) {
        container.innerHTML = '';
        if (currencies.length === 0) {
            container.innerHTML = '<div style="padding:12px;text-align:center;font-size:12px;color:#94a3b8;">Няма намерени валути</div>';
            return;
        }
        currencies.forEach(function (code) {
            var meta = CURRENCIES[code] || {};
            var item = document.createElement('div');
            item.className = 'calc__dropdown-item';
            item.innerHTML = '<span class="flag">' + (meta.flag || '') + '</span>' +
                '<span class="symbol">' + code + '</span>' +
                '<span class="name">' + (meta.name || code) + '</span>';
            item.addEventListener('mousedown', function (e) {
                e.preventDefault();
                onSelect(code);
            });
            container.appendChild(item);
        });
    }

    function setupDropdown($input, $dropdown, getCurrent, setCurrent) {
        var highlightIndex = -1;

        function open() {
            var q = $input.value.split(' \u2014 ')[0] || '';
            var filtered = filterCurrencies(q.trim());
            renderDropdownItems($dropdown, filtered, function (code) {
                userInteracted = true;
                setCurrent(code);
                $input.value = code + ' \u2014 ' + (CURRENCIES[code] ? CURRENCIES[code].name : code);
                close();
                calculate();
            });
            $dropdown.classList.add('open');
            highlightIndex = -1;
        }

        function close() {
            $dropdown.classList.remove('open');
        }

        $input.addEventListener('focus', function () { $input.select(); open(); });
        $input.addEventListener('input', function () { open(); });
        $input.addEventListener('blur', function () { setTimeout(close, 200); });

        $input.addEventListener('keydown', function (e) {
            var items = $dropdown.querySelectorAll('.calc__dropdown-item');
            if (e.key === 'Escape') { close(); return; }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                highlightIndex = Math.min(highlightIndex + 1, items.length - 1);
                updateHighlight(items);
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                highlightIndex = Math.max(highlightIndex - 1, 0);
                updateHighlight(items);
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                var highlighted = $dropdown.querySelector('.calc__dropdown-item.highlighted');
                if (highlighted) highlighted.dispatchEvent(new MouseEvent('mousedown'));
                else if (items.length > 0) items[0].dispatchEvent(new MouseEvent('mousedown'));
            }
        });

        function updateHighlight(items) {
            items.forEach(function (it, i) {
                it.classList.toggle('highlighted', i === highlightIndex);
                if (i === highlightIndex) it.scrollIntoView({ block: 'nearest' });
            });
        }
    }

    function setFromCurrency(code) {
        fromCurrency = code;
        $fromSearch.value = code + ' \u2014 ' + (CURRENCIES[code] ? CURRENCIES[code].name : code);
    }

    function setToCurrency(code) {
        toCurrency = code;
        $toSearch.value = code + ' \u2014 ' + (CURRENCIES[code] ? CURRENCIES[code].name : code);
    }

    // ============================================
    // URL state & SEO
    // ============================================

    function updateUrl() {
        if (!fromCurrency || !toCurrency || !userInteracted) return;
        var params = new URLSearchParams();
        params.set('amount', amount);
        params.set('from', fromCurrency);
        params.set('to', toCurrency);
        window.history.replaceState(null, '', window.location.pathname + '?' + params);
    }

    function loadFromUrl() {
        var params = new URLSearchParams(window.location.search);
        var f = (params.get('from') || '').toUpperCase();
        var t = (params.get('to') || '').toUpperCase();
        var a = parseFloat(params.get('amount'));

        if (f && rates[f]) { setFromCurrency(f); userInteracted = true; }
        else setFromCurrency('EUR');

        if (t && rates[t]) { setToCurrency(t); userInteracted = true; }
        else setToCurrency('USD');

        if (a > 0) {
            amount = a;
            $amountInput.value = a;
            userInteracted = true;
        }
    }

    function updateSeo() {
        if (!fromCurrency || !toCurrency || !userInteracted) return;
        var fromName = CURRENCIES[fromCurrency] ? CURRENCIES[fromCurrency].name : fromCurrency;
        var toName = CURRENCIES[toCurrency] ? CURRENCIES[toCurrency].name : toCurrency;
        var amtStr = amount > 0 ? amount : 1;

        var title = amtStr + ' ' + fromCurrency + ' в ' + toCurrency + ' | ' + fromName + ' в ' + toName + ' | ValutenKalkulator.bg';
        var description = 'Конвертирай ' + amtStr + ' ' + fromName + ' (' + fromCurrency + ') в ' + toName + ' (' + toCurrency + ') с актуални курсове от ЕЦБ.';

        document.title = title;
        updateMeta('description', description);
        updateMeta('og:title', title, 'property');
        updateMeta('og:description', description, 'property');
        updateMeta('twitter:title', title);
        updateMeta('twitter:description', description);

        // Update h1
        var h1 = document.getElementById('heroTitle');
        if (h1) {
            h1.innerHTML = 'Конвертирай <span>' + fromCurrency + '</span> в <span>' + toCurrency + '</span>';
        }
    }

    function updateMeta(name, content, attr) {
        attr = attr || 'name';
        var el = document.querySelector('meta[' + attr + '="' + name + '"]');
        if (el) el.setAttribute('content', content);
    }

    // ============================================
    // 30-Day Conversion Chart
    // ============================================

    var chartDebounce = null;
    function debouncedRenderChart() {
        clearTimeout(chartDebounce);
        chartDebounce = setTimeout(renderConversionChart, 300);
    }

    function renderConversionChart() {
        if (!fromCurrency || !toCurrency || fromCurrency === toCurrency) {
            var wrap = document.getElementById('conversionChartWrap');
            if (wrap) wrap.style.display = 'none';
            return;
        }

        var myVersion = ++convChartVersion;
        var wrap = document.getElementById('conversionChartWrap');
        if (!wrap) return;

        var cacheKey = 'history_' + fromCurrency + '_' + toCurrency + '_30';
        cachedFetch(
            API_BASE + '?action=history&from=' + fromCurrency + '&to=' + toCurrency + '&days=30',
            cacheKey,
            CACHE_TTL_HISTORY
        ).then(function (data) {
            if (myVersion !== convChartVersion) return; // stale
            if (data.error || !data.rates) {
                wrap.style.display = 'none';
                return;
            }

            wrap.style.display = '';
            var dates = Object.keys(data.rates).sort();
            var prices = dates.map(function (d) { return data.rates[d][toCurrency]; });

            if (prices.length < 2) { wrap.style.display = 'none'; return; }

            // Labels
            var labels = dates.map(function (d) {
                var parts = d.split('-');
                return parts[2] + '.' + parts[1];
            });

            // Trend
            var isUp = prices[prices.length - 1] >= prices[0];
            var lineColor = isUp ? '#10b981' : '#f43f5e';

            // Update label
            var labelEl = document.getElementById('convChartLabel');
            if (labelEl) labelEl.textContent = '30-дневна графика: ' + fromCurrency + '/' + toCurrency;
            var rangeEl = document.getElementById('convChartRange');
            if (rangeEl) rangeEl.textContent = dates[0] + ' \u2014 ' + dates[dates.length - 1];

            var canvas = document.getElementById('conversionChart');
            var ctx = canvas.getContext('2d');

            // Gradient
            var gradient = ctx.createLinearGradient(0, 0, 0, canvas.parentElement.clientHeight || 200);
            gradient.addColorStop(0, isUp ? 'rgba(16, 185, 129, 0.25)' : 'rgba(244, 63, 94, 0.25)');
            gradient.addColorStop(1, isUp ? 'rgba(16, 185, 129, 0.02)' : 'rgba(244, 63, 94, 0.02)');

            if (convChartInstance) {
                convChartInstance.destroy();
            }

            var dark = isDark();
            convChartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        data: prices,
                        borderColor: lineColor,
                        backgroundColor: gradient,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.35,
                        pointRadius: 0,
                        pointHoverRadius: 4,
                        pointHoverBackgroundColor: lineColor,
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: dark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(30, 41, 59, 0.9)',
                            titleColor: '#f1f5f9',
                            bodyColor: '#e2e8f0',
                            borderColor: dark ? '#334155' : '#475569',
                            borderWidth: 1,
                            cornerRadius: 8,
                            padding: 10,
                            displayColors: false,
                            callbacks: {
                                label: function (ctx) {
                                    return '1 ' + fromCurrency + ' = ' + formatNumber(ctx.parsed.y) + ' ' + toCurrency;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: dark ? 'rgba(71, 85, 105, 0.3)' : 'rgba(226, 232, 240, 0.5)' },
                            ticks: { color: dark ? '#64748b' : '#94a3b8', font: { size: 10 }, maxTicksLimit: 7 },
                        },
                        y: {
                            grid: { color: dark ? 'rgba(71, 85, 105, 0.3)' : 'rgba(226, 232, 240, 0.5)' },
                            ticks: { color: dark ? '#64748b' : '#94a3b8', font: { size: 10 }, maxTicksLimit: 5 },
                        }
                    },
                    animation: { duration: 400, easing: 'easeOutQuart' },
                    interaction: { intersect: false, mode: 'index' },
                }
            });
        }).catch(function () {
            if (wrap) wrap.style.display = 'none';
        });
    }

    // ============================================
    // Hero Ticker
    // ============================================

    function renderTicker() {
        var ticker = document.getElementById('heroTicker');
        if (!ticker) return;

        var pairs = [
            { from: 'EUR', to: 'USD' },
            { from: 'GBP', to: 'EUR' },
            { from: 'USD', to: 'GBP' },
            { from: 'EUR', to: 'CHF' },
            { from: 'USD', to: 'JPY' },
            { from: 'EUR', to: 'GBP' },
        ];

        var html = '';
        pairs.forEach(function (pair) {
            var fromRate = rates[pair.from];
            var toRate = rates[pair.to];
            if (!fromRate || !toRate) return;

            var rate = toRate / fromRate;
            var flag = CURRENCIES[pair.from] ? CURRENCIES[pair.from].flag : '';
            html += '<a href="/?from=' + pair.from + '&to=' + pair.to + '" class="ticker-pill" data-from="' + pair.from + '" data-to="' + pair.to + '">' +
                '<span class="ticker-pill__flag">' + flag + '</span>' +
                '<span>' + pair.from + '/' + pair.to + '</span>' +
                '<span style="font-weight:700">' + formatNumber(rate) + '</span>' +
                '</a>';
        });

        ticker.innerHTML = html;

        // Click handler
        ticker.querySelectorAll('.ticker-pill').forEach(function (pill) {
            pill.addEventListener('click', function (e) {
                e.preventDefault();
                userInteracted = true;
                var f = pill.dataset.from;
                var t = pill.dataset.to;
                setFromCurrency(f);
                setToCurrency(t);
                $amountInput.value = 1;
                calculate();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
    }

    // ============================================
    // Rate Cards
    // ============================================

    function renderRateCards() {
        var grid = document.getElementById('rateCardsGrid');
        if (!grid) return;

        var displayCurrencies = ['USD', 'GBP', 'CHF', 'TRY', 'RON', 'PLN', 'CZK', 'JPY'];
        var html = '';

        displayCurrencies.forEach(function (code, index) {
            var meta = CURRENCIES[code];
            if (!meta || !rates[code]) return;

            // Rate to EUR
            var eurRate = rates[code] / rates['EUR'];

            html += '<div class="glass-card-outer rate-card reveal-on-scroll" style="--delay: ' + (index * 0.05) + 's">' +
                '<div class="flex items-center gap-2.5 mb-2">' +
                '<span class="text-2xl">' + meta.flag + '</span>' +
                '<div>' +
                '<div class="text-sm font-bold text-slate-800 dark:text-slate-100">' + meta.name + '</div>' +
                '<div class="text-[11px] text-slate-500 dark:text-slate-400 font-medium">' + code + '</div>' +
                '</div>' +
                '</div>' +
                '<div class="glass-card-inner">' +
                '<div class="relative z-[1]">' +
                '<div class="text-lg font-extrabold text-slate-800 dark:text-slate-100">' + formatNumber(eurRate) + ' <span class="text-xs font-medium text-slate-400">' + code + '</span></div>' +
                '<div class="text-[10px] text-slate-400 dark:text-slate-500 mt-1">1 EUR = ' + formatNumber(eurRate) + ' ' + code + '</div>' +
                '</div>' +
                '</div>' +
                '</div>';
        });

        grid.innerHTML = html;
        initEntryAnimations(); // Re-observe new elements
    }

    // ============================================
    // Popular Conversions
    // ============================================

    function renderPopular() {
        var grid = document.getElementById('popularGridItems');
        if (!grid) return;

        var pairs = [
            ['EUR', 'USD'], ['GBP', 'EUR'], ['USD', 'EUR'], ['EUR', 'GBP'],
            ['EUR', 'CHF'], ['USD', 'GBP'], ['USD', 'JPY'], ['EUR', 'JPY'],
            ['GBP', 'USD'], ['EUR', 'TRY'], ['EUR', 'RON'], ['EUR', 'PLN'],
            ['EUR', 'CZK'], ['EUR', 'SEK'], ['EUR', 'NOK'], ['EUR', 'DKK'],
            ['EUR', 'HUF'], ['USD', 'CAD'], ['USD', 'AUD'], ['USD', 'CHF'],
            ['EUR', 'CNY'], ['USD', 'INR'], ['USD', 'KRW'], ['EUR', 'BRL'],
        ];

        var html = '';
        pairs.forEach(function (pair) {
            var fromMeta = CURRENCIES[pair[0]];
            var toMeta = CURRENCIES[pair[1]];
            var flag = fromMeta ? fromMeta.flag : '';
            var label = pair[0] + ' \u2192 ' + pair[1];

            html += '<a href="/?from=' + pair[0] + '&to=' + pair[1] + '" class="popular__link" data-from="' + pair[0] + '" data-to="' + pair[1] + '">' +
                '<span class="popular__link-flag">' + flag + '</span>' +
                '<span>' + label + '</span>' +
                '</a>';
        });

        grid.innerHTML = html;

        // Click handler
        grid.querySelectorAll('.popular__link').forEach(function (link) {
            link.addEventListener('click', function (e) {
                e.preventDefault();
                userInteracted = true;
                var f = link.dataset.from;
                var t = link.dataset.to;
                setFromCurrency(f);
                setToCurrency(t);
                $amountInput.value = 1;
                calculate();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
    }

    // ============================================
    // Floating Currency Icons (Canvas)
    // ============================================

    var floatingElements = [];
    var mouseX = 0.5, mouseY = 0.5;

    function initFloatingIcons() {
        var canvas = document.getElementById('particlesCanvas');
        if (!canvas) return;
        var ctx = canvas.getContext('2d');
        var dpr = window.devicePixelRatio || 1;

        var currencySymbols = ['$', '\u20AC', '\u00A3', '\u00A5', 'Fr', '\u20BA', 'z\u0142', 'K\u010D', 'kr', 'R$', '\u20B9', '\u20A9', '\u20B1', 'Ft', 'lei', 'S$'];

        function resize() {
            var rect = canvas.getBoundingClientRect();
            canvas.width = rect.width * dpr;
            canvas.height = rect.height * dpr;
            ctx.scale(dpr, dpr);
        }
        resize();
        window.addEventListener('resize', resize);

        // Create elements
        for (var i = 0; i < 14; i++) {
            floatingElements.push({
                icon: currencySymbols[i % currencySymbols.length],
                baseX: 0.05 + Math.random() * 0.9,
                baseY: 0.05 + Math.random() * 0.9,
                size: 16 + Math.random() * 24,
                opacity: 0.05 + Math.random() * 0.08,
                parallaxFactor: 0.02 + Math.random() * 0.04,
                floatPhaseX: Math.random() * Math.PI * 2,
                floatPhaseY: Math.random() * Math.PI * 2,
                floatSpeedX: 0.002 + Math.random() * 0.005,
                floatSpeedY: 0.003 + Math.random() * 0.004,
                floatAmpX: 4 + Math.random() * 12,
                floatAmpY: 3 + Math.random() * 10,
                rotation: (Math.random() - 0.5) * 0.4,
                rotationSpeed: (Math.random() - 0.5) * 0.001,
            });
        }

        updateFloatingIconColors();

        // Mouse tracking
        var targetMX = 0.5, targetMY = 0.5;
        document.addEventListener('mousemove', function (e) {
            targetMX = e.clientX / window.innerWidth;
            targetMY = e.clientY / window.innerHeight;
        });

        var time = 0;
        function animate() {
            var rect = canvas.getBoundingClientRect();
            var w = rect.width;
            var h = rect.height;

            ctx.clearRect(0, 0, w, h);
            time++;

            mouseX += (targetMX - mouseX) * 0.05;
            mouseY += (targetMY - mouseY) * 0.05;

            floatingElements.forEach(function (el) {
                var floatX = Math.sin(time * el.floatSpeedX + el.floatPhaseX) * el.floatAmpX;
                var floatY = Math.cos(time * el.floatSpeedY + el.floatPhaseY) * el.floatAmpY;
                var dx = (mouseX - 0.5) * el.parallaxFactor * w;
                var dy = (mouseY - 0.5) * el.parallaxFactor * h;

                var x = el.baseX * w + floatX + dx;
                var y = el.baseY * h + floatY + dy;

                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(el.rotation + time * el.rotationSpeed);
                ctx.font = el.size + 'px Onest, system-ui, sans-serif';
                ctx.fillStyle = el.color || '#94a3b8';
                ctx.globalAlpha = el.opacity;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(el.icon, 0, 0);
                ctx.restore();
            });

            requestAnimationFrame(animate);
        }
        animate();
    }

    function updateFloatingIconColors() {
        var dark = isDark();
        var colors = dark
            ? ['#334155', '#475569', '#1e3a5f', '#312e81', '#1e293b']
            : ['#94a3b8', '#64748b', '#93c5fd', '#a5b4fc', '#cbd5e1'];
        floatingElements.forEach(function (el) {
            el.color = colors[Math.floor(Math.random() * colors.length)];
        });
    }

    // ============================================
    // Entry Animations (IntersectionObserver)
    // ============================================

    function initEntryAnimations() {
        if (!('IntersectionObserver' in window)) {
            document.querySelectorAll('.reveal-on-scroll').forEach(function (el) {
                el.classList.add('revealed');
            });
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        document.querySelectorAll('.reveal-on-scroll:not(.revealed)').forEach(function (el) {
            observer.observe(el);
        });
    }

    // ============================================
    // FAQ Accordion
    // ============================================

    function initFAQ() {
        document.querySelectorAll('.faq-toggle').forEach(function (toggle) {
            toggle.addEventListener('click', function () {
                var item = toggle.closest('.faq-item');
                var isOpen = item.classList.contains('open');

                // Close all
                document.querySelectorAll('.faq-item.open').forEach(function (openItem) {
                    openItem.classList.remove('open');
                    openItem.querySelector('.faq-toggle').setAttribute('aria-expanded', 'false');
                });

                // Toggle current
                if (!isOpen) {
                    item.classList.add('open');
                    toggle.setAttribute('aria-expanded', 'true');
                }
            });
        });
    }

    // ============================================
    // Rating System
    // ============================================

    function initRating() {
        var stars = document.querySelectorAll('.stars__star');
        var hasVoted = false;

        // Fetch current average and check vote status from server
        fetch(RATING_API)
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (data.average > 0) {
                    $ratingInfo.innerHTML = '<strong>' + data.average + '</strong>/5 (' + data.totalVotes + ' ' + (data.totalVotes === 1 ? 'глас' : 'гласа') + ')';
                    highlightStars(Math.round(data.average));
                    updateRatingSchema(data.average, data.totalVotes);
                }
            })
            .catch(function () {});

        // Hover effects
        stars.forEach(function (star, i) {
            star.addEventListener('mouseenter', function () {
                if (hasVoted) return;
                stars.forEach(function (s, j) {
                    s.classList.toggle('hovered', j <= i);
                });
            });
            star.addEventListener('mouseleave', function () {
                stars.forEach(function (s) { s.classList.remove('hovered'); });
            });
            star.addEventListener('click', function () {
                if (hasVoted) return;
                submitRating(i + 1);
            });
        });

        function submitRating(score) {
            // Disable stars immediately to prevent double-clicks
            hasVoted = true;
            highlightStars(score);

            fetch(RATING_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ score: score }),
            })
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    $ratingInfo.innerHTML = '<strong>' + data.average + '</strong>/5 (' + data.totalVotes + ' ' + (data.totalVotes === 1 ? 'глас' : 'гласа') + ')';
                    updateRatingSchema(data.average, data.totalVotes);

                    if (data.message === 'already_voted') {
                        $ratingThanks.textContent = 'Вече сте гласували днес. Благодарим!';
                    } else {
                        $ratingThanks.textContent = 'Благодарим за вашата оценка!';
                    }
                    $ratingThanks.classList.add('active');
                })
                .catch(function () {
                    // On network error, allow retry
                    hasVoted = false;
                    $ratingThanks.textContent = 'Грешка при изпращане. Опитайте отново.';
                    $ratingThanks.classList.add('active');
                });
        }
    }

    function highlightStars(n) {
        document.querySelectorAll('.stars__star').forEach(function (s, i) {
            s.classList.toggle('active', i < n);
        });
    }

    function updateRatingSchema(average, count) {
        var schemaEl = document.getElementById('schemaRating');
        if (!schemaEl) return;
        try {
            var schema = JSON.parse(schemaEl.textContent);
            schema.aggregateRating.ratingValue = String(average);
            schema.aggregateRating.ratingCount = String(count);
            schemaEl.textContent = JSON.stringify(schema);
        } catch (e) {}
    }

    // ============================================
    // Share & PDF
    // ============================================

    function initShare() {
        if ($shareBtn) {
            $shareBtn.addEventListener('click', function () {
                var url = window.location.href;
                if (navigator.clipboard) {
                    navigator.clipboard.writeText(url).then(function () {
                        $shareBtn.classList.add('copied');
                        var origHTML = $shareBtn.innerHTML;
                        $shareBtn.innerHTML = '<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> Копирано!';
                        setTimeout(function () {
                            $shareBtn.classList.remove('copied');
                            $shareBtn.innerHTML = origHTML;
                        }, 2000);
                    });
                }
            });
        }

        if ($pdfBtn) {
            $pdfBtn.addEventListener('click', generatePDF);
        }
    }

    function generatePDF() {
        if (!lastResult || !fromCurrency || !toCurrency) return;

        // Load jsPDF
        var script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js';
        script.onload = function () {
            var jsPDF = window.jspdf.jsPDF;
            var doc = new jsPDF({ orientation: 'landscape', format: 'a4' });
            var pw = doc.internal.pageSize.getWidth();
            var ph = doc.internal.pageSize.getHeight();

            // Background
            doc.setFillColor(15, 23, 42);
            doc.rect(0, 0, pw, ph, 'F');

            // Title
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(16);
            doc.setTextColor(241, 245, 249);
            doc.text('ValutenKalkulator.bg', 20, 20);

            doc.setFontSize(10);
            doc.setTextColor(148, 163, 184);
            doc.text('Valuten kalkulator s aktualni kursove ot ECB', 20, 28);

            // Result
            doc.setFontSize(28);
            doc.setTextColor(241, 245, 249);
            doc.text(formatNumber(amount) + ' ' + fromCurrency + ' = ' + formatNumber(lastResult) + ' ' + toCurrency, 20, 55);

            // Rate
            var rate = lastResult / amount;
            doc.setFontSize(14);
            doc.setTextColor(148, 163, 184);
            doc.text('1 ' + fromCurrency + ' = ' + formatNumber(rate) + ' ' + toCurrency, 20, 68);

            // Date
            doc.setFontSize(10);
            doc.text('Kurs ot ' + (ratesDate || 'N/A') + ' (ECB)', 20, 80);

            // Chart
            var canvas = document.getElementById('conversionChart');
            if (canvas && convChartInstance) {
                try {
                    var chartImg = canvas.toDataURL('image/png');
                    doc.addImage(chartImg, 'PNG', pw / 2 + 10, 20, pw / 2 - 30, 80);
                } catch (e) {}
            }

            // Footer
            doc.setFontSize(8);
            doc.setTextColor(100, 116, 139);
            doc.text('Generirano ot valutenkalkulator.bg | ' + new Date().toLocaleDateString('bg-BG'), 20, ph - 14);
            doc.text('Kursovete sa spravochni i se predostavyat ot Evropeiskata centralna banka.', 20, ph - 8);

            doc.save(amount + '_' + fromCurrency + '_to_' + toCurrency + '.pdf');
        };
        document.head.appendChild(script);
    }

    // ============================================
    // Swap Button
    // ============================================

    function initSwap() {
        if ($swapBtn) {
            $swapBtn.addEventListener('click', function () {
                userInteracted = true;
                var temp = fromCurrency;
                setFromCurrency(toCurrency);
                setToCurrency(temp);

                // Animation
                $swapBtn.classList.add('swap-spin');
                setTimeout(function () { $swapBtn.classList.remove('swap-spin'); }, 300);

                calculate();
            });
        }
    }

    // ============================================
    // Utility
    // ============================================

    function showLoading(show) {
        if ($loading) {
            $loading.style.display = show ? 'block' : 'none';
            $loading.classList.toggle('active', show);
        }
    }

    function showError(msg) {
        if ($error) {
            $error.textContent = msg;
            $error.style.display = msg ? 'block' : 'none';
        }
    }

    // ============================================
    // Init
    // ============================================

    initTheme();
    initFloatingIcons();
    initFAQ();

    fetchRates().then(function () {
        loadFromUrl();
        setupDropdown($fromSearch, $fromDropdown, function () { return fromCurrency; }, function (c) { fromCurrency = c; });
        setupDropdown($toSearch, $toDropdown, function () { return toCurrency; }, function (c) { toCurrency = c; });
        calculate();
        renderTicker();
        renderRateCards();
        renderPopular();
        initRating();
        initShare();
        initSwap();
        initEntryAnimations();
    });

    // Amount input handler
    $amountInput.addEventListener('input', function () {
        userInteracted = true;
        calculate();
    });

})();
