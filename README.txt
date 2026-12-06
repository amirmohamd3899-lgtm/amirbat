# Amir iOS — GitHub Pages + Cloudflare Worker

این بسته شامل سایت ساده با پس‌زمینه آبی/دریایی و سرویس انتشار امن فایل در GitHub است.

## فایل‌ها
- `index.html`: صفحه عمومی و پنل مدیریت
- `worker.js`: واسط امن Cloudflare Worker برای GitHub API

## 1) آماده‌سازی GitHub
1. در مخزن `amirbat` یک Personal Access Token (Fine-grained) بساز.
2. فقط دسترسی مخزن `amirbat` را بده و Repository permissions → Contents را روی Read and write قرار بده.
3. توکن را در سایت یا فایل `index.html` قرار نده.

## 2) ساخت Worker در Cloudflare
1. در Cloudflare وارد Workers & Pages شو و یک Worker جدید بساز.
2. محتوای `worker.js` را در آن قرار بده و Deploy کن.
3. در Worker → Settings → Variables and Secrets این دو Secret را اضافه کن:
   - `GITHUB_TOKEN` = توکن GitHub
   - `ADMIN_PASSWORD` = رمز مدیریت دلخواه خودت
4. دوباره Deploy کن.

## 3) اتصال سایت به Worker
در `index.html` مقدار `API_BASE` را با آدرس Worker خودت جایگزین کن، مثلاً:
`https://amir-ios-api.account-name.workers.dev`

سپس `index.html` را در ریشه شاخه `main` مخزن `amirbat` قرار بده و GitHub Pages را روی `main / root` فعال کن.

## 4) استفاده
- همه بازدیدکنندگان آخرین نسخه را می‌بینند و می‌توانند دانلود کنند.
- برای انتشار، روی «ورود مدیریت» بزن، رمز، شماره نسخه و فایل `.mcaddon` را وارد کن.
- نام فایل در Release همیشه `Amir-iOS.mcaddon` خواهد بود.
- برای هر شماره نسخه جدید، یک GitHub Release با تگ `v...` ساخته می‌شود. اگر همان شماره نسخه را دوباره منتشر کنی، فایل قبلی همان Release جایگزین می‌شود.

## نکات مهم امنیتی
- رمز مدیریت و توکن GitHub فقط در Cloudflare Worker Secrets باشند.
- توکن را در چت، فایل سایت، مخزن عمومی یا اسکرین‌شات منتشر نکن.
- این نمونه برای فایل‌های کمتر از 90MB محدود شده است.
- در تنظیمات مخزن، برای توکن فقط دسترسی لازم به همان مخزن را بده.
