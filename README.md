<div align="center">

<img src="./public/web-app-manifest-192x192.png" alt="Cheghad??? logo" width="84" />

# Cheghad???

**Live open-market currency, gold, coin, and crypto prices for Iran — fast, offline-ready, and built for clarity.**

[![Next.js 16](https://img.shields.io/badge/Next.js-16-0c0c0c?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![GSAP](https://img.shields.io/badge/Motion-GSAP-0ae448?style=flat-square&logo=greensock&logoColor=0c0c0c)](https://gsap.com/)
[![MIT License](https://img.shields.io/badge/License-MIT-52525b?style=flat-square)](./LICENSE)

<br />

![Cheghad??? desktop light mode](./docs/screenshots/desktop-light.png)

</div>

---

## Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/desktop-dark.png" alt="Desktop dark mode" />
      <br /><sub><b>Neutral Charcoal Dark Mode</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/desktop-fx.png" alt="Foreign exchange ledger" />
      <br /><sub><b>Foreign Exchange Cards &amp; Hairline Ledger</b></sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/mobile-light.png" alt="Mobile light mode" width="300" />
      <br /><sub><b>Mobile Bento View</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/mobile-drawer.png" alt="Swipeable historical chart drawer" width="300" />
      <br /><sub><b>Swipe-to-Dismiss Chart Drawer</b></sub>
    </td>
  </tr>
</table>

---

## Highlights

- **48 live markets** across three categories:
  - **20 currencies** (`USD`, `EUR`, `GBP`, `JPY`, `AED`, `USDT_IRT`, `CAD`, `AUD`, `CHF`, `CNY`, `TRY`, `SAR`, `QAR`, `KWD`, `OMR`, `BHD`, `RUB`, `INR`, `AZN`, `THB`)
  - **9 gold & coin benchmarks** (`18K`, `24K`, `Melted`, `Gold Ounce`, `1g`, `Quarter`, `Half`, `Emami`, `Bahar Azadi`)
  - **19 cryptocurrencies** (`BTC`, `ETH`, `USDT`, `XRP`, `BNB`, `SOL`, `USDC`, `DOGE`, `ADA`, `TRX`, `LINK`, `AVAX`, `XLM`, `SHIB`, `DOT`, `LTC`, `UNI`, `FIL`, `ATOM`)
- **Resilient market data** — powered by **TGJU** as primary live & OHLC source with automatic fallback to **Iran Market** static JSON feeds (no API keys required).
- **Two-way Quick Converter** — convert `Toman ⇄ USD / EUR / GBP / AED / USDT / 18K Gold / Emami / BTC` instantly in place.
- **Tether Gap Gauge** — live spread and percentage premium between `USDT` and street `USD` on **All** and **Currency** views.
- **Interactive historical charts** — swipe-down bottom sheet with `1D`, `1W`, `1M`, `1Y`, `5Y`, and `All` ranges, `Open / High / Low / Close` stats, hover scrubbing, and smooth GPU-composited GSAP reveals.
- **Instant search & sorting** — press `/` to search by English name, Persian name, or ticker (`Esc` to clear), and sort by *Featured*, *Top gainers*, *Biggest drops*, or *Highest price*.
- **Self-hosted icons** — all 48 flags, gold/coin marks, and crypto logos live locally in `public/icons/` for instant, offline-safe rendering with zero external hotlinks.
- **Light & neutral charcoal dark mode** — automatic system detection with crisp contrast in both themes and `prefers-reduced-motion` support.
- **Installable PWA** — service worker caching (production only), offline indicator, and standalone install support.

---

## API Endpoints

| Endpoint | Description | Cache |
| :--- | :--- | :--- |
| `GET /api/currencies` | Live quotes for all 48 symbols (`X-Data-Source: tgju \| iran-market`) | `s-maxage=30, stale-while-revalidate=60` |
| `GET /api/currencies/[symbol]/history?days=365` | Daily OHLC history (`1–3650` days) for any allowlisted symbol | `s-maxage=300, stale-while-revalidate=600` |

---

## Getting Started

```bash
git clone https://github.com/sina-sparkn/chand_shode_currency_tracking_app.git
cd chand_shode_currency_tracking_app
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

```bash
npm run dev        # Start local dev server (Turbopack)
npm run build      # Production build (ISR revalidate: 30s)
npm start          # Serve production build
npm test           # Run Node built-in unit tests for market parsers
npm run lint       # Run ESLint
npm run pwa:build  # Bump SW cache version and build
```

---

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Server Components, ISR) & React 19
- **Language**: TypeScript 5
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) with custom CSS tokens (`Bricolage Grotesque` + `Instrument Sans`)
- **Motion**: [GSAP](https://gsap.com/) (`useGSAP`, `ScrollTrigger`, swipe-to-dismiss sheet, gliding pill transitions)
- **Charts & Icons**: [Recharts](https://recharts.org/) & [Phosphor Icons](https://phosphoricons.com/)
- **PWA**: Service Worker, Web App Manifest, offline fallback

---

## Project Structure

```text
app/
  api/currencies/route.ts                    # Live market quotes endpoint
  api/currencies/[symbol]/history/route.ts   # Daily OHLC history endpoint
  page.tsx                                   # Server Component (initial live data + 30d USD trend)
  layout.tsx                                 # Fonts, SEO metadata, theme & PWA providers
components/
  currency-dashboard.tsx                     # Header, ticker, search, sort, tabs, footer
  currency-grid.tsx                          # Asymmetric Bento grid & ScrollTrigger bands
  currency-tile.tsx                          # Currency, gold & crypto Bento tiles
  crypto-board.tsx                           # Shared MarketLedger + Crypto spotlight strip
  currency-drawer.tsx                        # Swipe-to-dismiss chart sheet
  currency-chart.tsx                         # GSAP-revealed Recharts area chart
  hero-sparkline.tsx                         # Inline 30-day SVG sparkline
  quick-converter.tsx                        # Two-way Toman converter
  spread-gauge.tsx                           # USDT vs USD spread gauge
lib/
  currencies.ts                              # Symbol config, TGJU + Iran Market parsers/fetchers
public/
  icons/                                     # Self-hosted flags, gold/coin & crypto icons
  sw.js, manifest.json                       # PWA service worker & manifest
__tests__/
  currencies.test.ts                         # Unit tests for parsing, scaling & trimming
```

---

## Deploy

Deploy directly to [Vercel](https://vercel.com/) with zero environment variables required.

---

## License

MIT License — see [LICENSE](./LICENSE).

<div align="center">
  <br />
  <a href="https://github.com/sina-sparkn">
    <img src="./public/rounded-logo.svg" alt="Sina Zare logo" width="22" />
  </a>
  <br />
  <sub>Built by <a href="https://github.com/sina-sparkn"><b>Sina Zare</b></a></sub>
</div>

---

<div dir="rtl">

# چه‌قدر؟؟؟

**ردیاب لحظه‌ای قیمت ارز، طلا، سکه و رمزارز برای بازار آزاد ایران — سریع، آفلاین‌پذیر و خوانا.**

### امکانات اصلی
- **۴۸ بازار زنده**: ۲۰ ارز بازار آزاد (از جمله دلار، یورو، پوند، درهم، ین، تتر، دلار کانادا و استرالیا، فرانک، یوان، لیر، ریال عربستان و قطر، دینار کویت و بحرین، ریال عمان، روبل، روپیه، منات و بات)، ۹ نرخ طلا و سکه و ۱۹ رمزارز.
- **منبع داده پایدار بدون نیاز به کلید API**: دریافت مستقیم از **TGJU** با پشتیبان خودکار **Iran Market**.
- **مبدل سریع دوطرفه**: تبدیل لحظه‌ای تومان به ارزهای پرکاربرد، طلای ۱۸ عیار، سکه امامی و بیت‌کوین.
- **شاخص اختلاف تتر و دلار**: نمایش اختلاف تومانی و درصدی تتر نسبت به دلار آزاد در تب‌های *All* و *Currency*.
- **نمودار تاریخی تعاملی**: کشوی پایین‌صفحه با قابلیت بستن با کشیدن به پایین (Swipe-to-Dismiss)، بازه‌های `1D` تا `All` و نمایش `Open / High / Low / Close`.
- **جست‌وجو و مرتب‌سازی فوری**: جست‌وجو با کلید `/` به فارسی، انگلیسی یا نماد و مرتب‌سازی بر اساس بیشترین رشد، بیشترین افت یا بالاترین قیمت.
- **آیکون‌های محلی**: تمام پرچم‌ها، نمادهای طلا/سکه و لوگوی رمزارزها داخل `public/icons/` ذخیره شده‌اند و بدون اینترنت هم لود می‌شوند.
- **تم روشن و تاریک خنثی** + پشتیبانی کامل از **PWA**.

### اجرا روی سیستم

```bash
git clone https://github.com/sina-sparkn/chand_shode_currency_tracking_app.git
cd chand_shode_currency_tracking_app
npm install
npm run dev
```

سپس [http://localhost:3000](http://localhost:3000) را باز کنید.

### لایسنس
منتشر شده تحت لایسنس **MIT**.

</div>
