# 🛋️ Bravoo Home

[![Backend tests](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/backend-tests.yml)
[![Frontend CI](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml)

[English](README.md) | **العربية**

متجر إلكتروني للأثاث والمفروشات المنزلية: كنب، كراسي، أطقم سفرة، أسرّة، تخزين، إضاءة وديكور. الزبون يطلب بدون حساب ويدفع عند الاستلام، وكل طلب يُؤكَّد عبر واتساب برمز يُستخدم مرة واحدة.

هذا المستودع يحتوي المشروع كاملاً:

| المجلد | ما هو | مبني باستخدام |
| ------ | ----- | ------------- |
| [`backend/`](backend/README.ar.md) | الـ API: المنتجات، السلة، الطلبات، الأدمن، إعدادات المتجر | Node.js، Express، MongoDB (Mongoose) |
| [`frontend/`](frontend/README.ar.md) | الموقع: صفحات المتجر ولوحة التحكم | React 19، Vite، Zustand |

لكل مجلد ملف README خاص فيه كل التفاصيل.

---

## ✨ المميزات

- **المتجر:** قائمة المنتجات وصفحة لكل منتج (حتى 6 صور، وصف، شارات المخزون)، بالعربية (من اليمين لليسار) والإنجليزية. أثناء تحميل المنتجات تعرض الصفحة الرئيسية بطاقات رمادية (skeleton)، وإذا فشل التحميل زر إعادة المحاولة.
- **الخيارات والأنواع:** المنتج يمكن أن يملك حتى 3 خيارات (مثل اللون × المقاس). كل نوع له سعره ومخزونه وصوره؛ الزبون يختاره في صفحة المنتج، والصفحة الرئيسية تعرض "يبدأ من ₪…" عندما تختلف الأسعار.
- **الشحن:** رسوم لكل طرد يحددها المدير العام. كل منتج يحدد كم قطعة بتنحط بالطرد؛ السلة وصفحة إتمام الطلب تعرضان عدد الطرود والشحن والمجموع.
- **منطقة التوصيل:** المدير العام يختار المحافظات (11 في الضفة، و"مناطق الـ48" غير المفعّلة افتراضياً)، ثم مدنها. عند إتمام الطلب يختار الزبون المحافظة ثم المدينة، فقط من هذه المنطقة، وكل طلب يحفظ الاثنين. قبل حفظ منطقة: كل بلدات الخليل.
- **سلة بدون تسجيل دخول:** السلة مرتبطة برقم ضيف محفوظ في المتصفح.
- **الطلبات:** شراء منتج واحد أو كل السلة، ثم التأكيد عبر واتساب برمز. الزبون يتابع طلباته أو يلغيها بالرمز ورقم الهاتف.
- **سياسات المتجر:** صفحة `/policies` (التواصل، الطلب والدفع، التوصيل، الإلغاء، الإرجاع، الاسترداد، الخصوصية) بالعربية والإنجليزية. اسم المتجر وساعات التواصل ورقم واتساب والعملة ورسوم الشحن تُملأ من إعدادات المتجر. يوجد رابط لها في الصفحة الرئيسية وإتمام الطلب و"طلباتي".
- **مخزون آمن:** المخزون لا ينزل تحت الصفر حتى لو اشترى عدة أشخاص في نفس اللحظة، ونفس السلة لا تُطلب مرتين.
- **لوحة التحكم:** المنتجات (الصور تُرفع إلى Cloudinary أو تُضاف برابط)، الطلبات، حسابات الأدمن بصلاحيات (`admin`، `moderator`، `super_admin`)، الإحصائيات، وإعدادات المتجر (اسم المتجر، العملة، رقم واتساب، ساعات التواصل، منطقة التوصيل، رسوم الشحن).
- **اسم المتجر والعملة:** المدير العام يحدد اسم المتجر (عنوان الصفحة الرئيسية، تبويب المتصفح، رسالة واتساب) والعملة: ₪ شيكل افتراضياً، أو JD أو $ أو €. يتغير الرمز فقط، الأسعار لا تُحوَّل. كل طلب يبقى بالعملة التي أُنشئ بها، ومجاميع عدة طلبات تعرض كل عملة وحدها (مثل `500.00 ₪ + 20.00 $`).
- **إحصائيات المنتجات (خاصة):** المشاهدات (مرة لكل زائر في اليوم)، الطلبات، القطع المباعة، ونسبة الشراء (الطلبات ÷ المشاهدات) لكل منتج. يراها المدير العام فقط.
- **الحماية:** تحديد عدد الطلبات، التحقق من المدخلات، ترويسات الحماية، والتحقق من الصلاحيات في كل مسارات الأدمن.
- **تحسين الظهور في البحث (SEO):** عنوان ووصف لكل صفحة (الرئيسية، كل منتج، السياسات)، روابط canonical، بيانات المنتج لـ Google (JSON-LD: الاسم، الصور، السعر، العملة، المخزون)، ملف `robots.txt` (بدون `/admin` و`/my-orders`) وخريطة موقع لكل المنتجات (`/sitemap.xml`، يصنعها الباك إند).

---

## 📁 الهيكل

```text
Bravoo-Store/
├── backend/          # الـ API (Express + MongoDB)، الاختبارات، السكربتات، التوثيق
├── frontend/         # الموقع (React + Vite)، التوثيق، صور الشاشات
└── structure.txt     # شجرة الملفات كاملة
```

---

## 🚀 التشغيل على جهازك

تحتاج **Node.js 24** و **MongoDB** (محلي، أو قاعدة مجانية على MongoDB Atlas).

### 1. الـ Backend

```bash
cd backend
npm install
cp .env.example .env     # ثم عبّئ MONGO_URI و JWT_SECRET
npm run dev              # http://localhost:5000
```

للعمل المحلي، اترك `FRONTEND_URL=http://localhost:5173` في `backend/.env`. هذا هو العنوان الوحيد الذي يقبل الـ API طلباته (CORS).

### 2. الـ Frontend

في نافذة أوامر ثانية:

```bash
cd frontend
npm install
cp .env.example .env.development   # VITE_API_URL=http://localhost:5000
npm run dev                        # http://localhost:5173
```

### 3. الإعداد لأول مرة

شغّل هذه مرة واحدة من داخل `backend/`:

```bash
# 1. إنشاء أول أدمن (ضع ADMIN_EMAIL و ADMIN_PASSWORD في backend/.env أولاً)
node scripts/admin/addAdmin.js

# 2. حفظ رقم واتساب المتجر (الطلبات لا تعمل بدونه)
node scripts/seed/storeSettingsSeed.js +970599123456

# 3. إضافة منتجات Bravoo Home الـ 32 (تحقق أولاً بـ --dry-run)
node scripts/seed/seedHomeShop.js --dry-run
node scripts/seed/seedHomeShop.js
```

بعدها سجّل الدخول من `http://localhost:5173/admin/logIn`. احذف `ADMIN_PASSWORD` من `.env` بعد نجاح الخطوة 1.

الشحن مجاني حتى تحدد **رسوم الشحن لكل طرد** من صفحة الأدمن **⚙️ إعدادات المتجر**.

> `seedHomeShop.js --replace` يحذف **كل** المنتجات قبل إضافة الجديدة (ويحفظ نسخة احتياطية في `backend/backups/` أولاً). راجع [السكربتات](backend/docs/ar/scripts.md).

---

## 🧪 الاختبارات

| المجلد | الأمر | ماذا يفحص |
| ------ | ----- | --------- |
| `backend/` | `npm test` | اختبارات الـ API باستخدام Jest و Supertest، على MongoDB في الذاكرة (قاعدة بياناتك لا تُلمس) |
| `frontend/` | `npm test` | اختبارات التحقق من الفورم، الأنواع، والشحن (مشغّل الاختبارات المدمج في Node) |
| `frontend/` | `npm run lint` | تنسيق الكود (ESLint) |

---

## 🌐 الاستضافة

| الجزء | الخدمة | الإعداد لهذا المستودع |
| ----- | ------ | --------------------- |
| الـ Frontend | Vercel | **Root Directory:** `frontend` |
| الـ Backend | Render | **Root Directory:** `backend` |
| قاعدة البيانات | MongoDB Atlas | |

الجزءان الآن في مستودع واحد، لذلك يجب أن تحدد لكل استضافة أي مجلد تبنيه. ضع نفس متغيرات البيئة الموجودة في ملفات `.env.example` في كل استضافة.

> GitHub Actions يشغّل الفحوصات مع كل push و pull request على `main` (الملفات في [`.github/workflows/`](.github/workflows)): **Backend tests** عند تغيّر `backend/`، و **Frontend CI** (فحص الكود، الاختبارات، البناء) عند تغيّر `frontend/`.

---

## 📖 التوثيق

| الموضوع | الرابط |
| ------- | ------ |
| مسارات الـ API والصلاحيات | [backend/docs/ar/api.md](backend/docs/ar/api.md) |
| الطلبات، تأكيد واتساب، المخزون | [backend/docs/ar/orders.md](backend/docs/ar/orders.md) |
| نماذج البيانات | [backend/docs/ar/models.md](backend/docs/ar/models.md) |
| الحماية | [backend/docs/ar/security.md](backend/docs/ar/security.md) |
| السكربتات (الأدمن، المنتجات، الصيانة) | [backend/docs/ar/scripts.md](backend/docs/ar/scripts.md) |
| اختبارات الـ Backend | [backend/docs/ar/testing.md](backend/docs/ar/testing.md) |
| كيف يعمل الموقع | [frontend/docs/ar/flows.md](frontend/docs/ar/flows.md) |
| اللغات والأسعار | [frontend/docs/ar/i18n.md](frontend/docs/ar/i18n.md) |
