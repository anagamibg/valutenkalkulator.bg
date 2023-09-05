<?php
/**
 * Server-side pre-rendering for SEO meta tags.
 * When URL has ?from=&to= params, inject proper meta tags for search engines.
 */

$amount = isset($_GET['amount']) ? max(0, floatval($_GET['amount'])) : 0;
$from = isset($_GET['from']) ? strtoupper(preg_replace('/[^a-zA-Z]/', '', $_GET['from'])) : '';
$to = isset($_GET['to']) ? strtoupper(preg_replace('/[^a-zA-Z]/', '', $_GET['to'])) : '';

$currencyNames = [
    'EUR' => 'Евро', 'USD' => 'Щатски долар',
    'GBP' => 'Британска лира',
    'CHF' => 'Швейцарски франк', 'JPY' => 'Японска йена',
    'CAD' => 'Канадски долар', 'AUD' => 'Австралийски долар',
    'TRY' => 'Турска лира', 'RON' => 'Румънска лея',
    'PLN' => 'Полска злота', 'CZK' => 'Чешка крона',
    'SEK' => 'Шведска крона', 'NOK' => 'Норвежка крона',
    'DKK' => 'Датска крона', 'HUF' => 'Унгарски форинт',
    'CNY' => 'Китайски юан', 'INR' => 'Индийска рупия',
    'KRW' => 'Южнокорейски вон', 'BRL' => 'Бразилски реал',
    'MXN' => 'Мексиканско песо', 'ZAR' => 'Южноафрикански ранд',
    'SGD' => 'Сингапурски долар', 'HKD' => 'Хонконгски долар',
    'NZD' => 'Новозеландски долар', 'THB' => 'Тайландски бат',
    'MYR' => 'Малайзийски рингит', 'PHP' => 'Филипинско песо',
    'IDR' => 'Индонезийска рупия', 'ISK' => 'Исландска крона',
    'ILS' => 'Израелски шекел',
];

// Default meta
$title = 'Валутен Калкулатор | Конвертирай валути онлайн | ValutenKalkulator.bg';
$description = 'Безплатен валутен калкулатор на български. Конвертирай EUR, USD, GBP, CHF и 30+ валути с актуални курсове от Европейската централна банка.';
$h1 = 'Валутен <span class="text-slate-900 dark:text-slate-50">Калкулатор</span>';
$subtitle = 'Конвертирай валути с актуални курсове от Европейската централна банка';
$canonical = 'https://valutenkalkulator.bg/';

if ($from && $to) {
    $fromName = $currencyNames[$from] ?? $from;
    $toName = $currencyNames[$to] ?? $to;
    $amountStr = $amount > 0 ? $amount : 1;

    $title = "{$amountStr} {$from} в {$to} | Конвертирай {$fromName} в {$toName} | ValutenKalkulator.bg";
    $description = "Преобразувай {$amountStr} {$fromName} ({$from}) в {$toName} ({$to}) с актуални курсове от Европейската централна банка. Безплатен валутен калкулатор на български.";
    $h1 = "Конвертирай <span>{$from}</span> в <span>{$to}</span>";
    $subtitle = "{$fromName} към {$toName} — актуален курс от ЕЦБ";
    $canonical = "https://valutenkalkulator.bg/?amount={$amountStr}&from={$from}&to={$to}";
}

// Read the HTML template and replace meta tags
$html = file_get_contents(__DIR__ . '/_template.html');

// Replace title
$html = preg_replace(
    '/<title>.*?<\/title>/',
    '<title>' . htmlspecialchars($title) . '</title>',
    $html
);

// Replace meta description
$html = preg_replace(
    '/<meta name="description" content=".*?">/',
    '<meta name="description" content="' . htmlspecialchars($description) . '">',
    $html
);

// Replace canonical
$html = preg_replace(
    '/<link rel="canonical" href=".*?">/',
    '<link rel="canonical" href="' . htmlspecialchars($canonical) . '">',
    $html
);

// Replace OG tags
$html = preg_replace(
    '/<meta property="og:title" content=".*?">/',
    '<meta property="og:title" content="' . htmlspecialchars($title) . '">',
    $html
);
$html = preg_replace(
    '/<meta property="og:description" content=".*?">/',
    '<meta property="og:description" content="' . htmlspecialchars($description) . '">',
    $html
);
$html = preg_replace(
    '/<meta property="og:url" content=".*?">/',
    '<meta property="og:url" content="' . htmlspecialchars($canonical) . '">',
    $html
);

// Replace Twitter tags
$html = preg_replace(
    '/<meta name="twitter:title" content=".*?">/',
    '<meta name="twitter:title" content="' . htmlspecialchars($title) . '">',
    $html
);
$html = preg_replace(
    '/<meta name="twitter:description" content=".*?">/',
    '<meta name="twitter:description" content="' . htmlspecialchars($description) . '">',
    $html
);

// Replace H1
$html = preg_replace(
    '/<h1 id="heroTitle"[^>]*>.*?<\/h1>/s',
    '<h1 id="heroTitle" class="text-3xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 dark:text-slate-50 mb-3 sm:mb-4 leading-[1.1] tracking-tight animate-fade-in-up max-w-3xl mx-auto">' . $h1 . '</h1>',
    $html
);

// Replace subtitle
$html = preg_replace(
    '/<p class="hero__subtitle[^"]*" id="heroSubtitle"[^>]*>.*?<\/p>/s',
    '<p class="hero__subtitle text-sm sm:text-lg text-slate-400 dark:text-slate-300 max-w-md mx-auto mb-5 sm:mb-8 leading-relaxed animate-fade-in-up" id="heroSubtitle" style="animation-delay:.1s">' . htmlspecialchars($subtitle) . '</p>',
    $html
);

echo $html;
