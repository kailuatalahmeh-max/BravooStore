# 🛒 متجر إلكتروني — Frontend

[![CI](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/kailuatalahmeh-max/BravooStore/actions/workflows/frontend-ci.yml)

[English](README.md) | **العربية**

واجهة المتجر الإلكتروني، مبنية باستخدام **React** و **Vite**، وتتواصل مع [الـ Backend API](../backend/README.ar.md).

أهم المميزات:

- صفحة عرض المنتجات وصفحة تفاصيل المنتج. المنتجات ذات الأنواع تعرض أزرار اختيار (مثل اللون والمقاس)، و"يبدأ من ₪…" في الصفحة الرئيسية.
- تحميل الصفحة الرئيسية: بطاقات رمادية (skeleton) في أول تحميل، وسطر "التحميل يأخذ وقتاً أطول من المعتاد" بعد 5 ثوانٍ، ورسالة خطأ مع زر **إعادة المحاولة** إذا تعذّر تحميل المنتجات (وليس "لا توجد نتائج" أبداً).
- سلة مشتريات بدون تسجيل دخول (باستخدام `guestId` محفوظ في المتصفح).
- شراء مباشر وشراء من السلة، مع تأكيد الطلب عبر واتساب. السلة وصفحة إتمام الطلب تعرضان عدد الطرود ورسوم الشحن.
- صفحة "طلباتي": الطلبات المحفوظة على هذا الجهاز، دائماً ببيانات جديدة (برمز التأكيد + رقم الهاتف، بدون تسجيل دخول).
- صفحة سياسات المتجر (`/policies`): النص في `pages/policies/policiesContent.js` (عربي وإنجليزي)؛ واسم المتجر وساعات التواصل ورقم واتساب والعملة والرسوم من إعدادات المتجر. يوجد رابط لها في الصفحة الرئيسية وإتمام الطلب و"طلباتي".
- SEO: كل صفحة تحدد عنوانها ووصفها ورابط canonical، وفي صفحات المنتجات بيانات المنتج لـ Google (`hooks/useSeo.js`، `utils/seo.js`). "طلباتي" وصفحة 404 والمنتجات غير الموجودة `noindex`. ملف `public/robots.txt` يخفي `/admin` و`/my-orders`؛ و`vercel.json` يرسل `/sitemap.xml` إلى الباك إند.
- لوحة تحكم للأدمن: المنتجات (مع الخيارات والأنواع وصور الأنواع وعدد القطع في الطرد)، الطلبات، حسابات الأدمن، الإحصائيات (مع المشاهدات والطلبات والقطع المباعة ونسبة الشراء لكل منتج)، وإعدادات المتجر (اسم المتجر، العملة، رقم واتساب، ساعات التواصل، منطقة التوصيل، رسوم الشحن). عند إتمام الطلب يختار الزبون المحافظة ثم المدينة، فقط من منطقة التوصيل. اسم المتجر المحفوظ يظهر في عنوان الصفحة الرئيسية وتبويب المتصفح، ورمز العملة بجانب كل سعر (`formatPrice`). كل طلب يعرض عملته، ومجاميع عدة طلبات ("طلباتي"، إيرادات لوحة التحكم) تعرض كل عملة وحدها (`formatTotals`).
- صور المنتجات: رفع من الجهاز إلى **Cloudinary** (📤)، أو لصق رابط. كل صورة تظهر تحت رابطها.
- صفحات محمية حسب الصلاحية (`admin`، `moderator`، `super_admin`).
- لغتان: **العربية** (الافتراضية، من اليمين لليسار) و **الإنجليزية** (من اليسار لليمين)، مع زر للتبديل في كل الصفحات.

---

## 📸 صور من الموقع

![الصفحة الرئيسية](docs/images/home.png)

| صفحة المنتج | السلة |
| :---: | :---: |
| <img src="docs/images/product.png" alt="صفحة المنتج" width="100%"> | <img src="docs/images/cart.png" alt="السلة" width="100%"> |
| **إتمام الطلب (ملخص الطلب)** | **تأكيد واتساب** |
| <img src="docs/images/checkout.png" alt="إتمام الطلب مع ملخص الطلب" width="100%"> | <img src="docs/images/whatsapp-confirm.png" alt="رمز تأكيد واتساب" width="100%"> |
| **طلباتي** | **إضافة منتج (رفع إلى Cloudinary)** |
| <img src="docs/images/my-orders.png" alt="طلباتي" width="100%"> | <img src="docs/images/add-product-upload.png" alt="إضافة منتج مع رفع صورة" width="100%"> |

**الأدمن: المنتجات**

![لوحة منتجات الأدمن](docs/images/admin-products.png)

**الأدمن: إدارة الطلبات**

![إدارة الطلبات](docs/images/admin-orders.png)

---

## 🧰 التقنيات المستخدمة

| التقنية              | الاستخدام                                  |
| -------------------- | ------------------------------------------ |
| **React 19**         | بناء الواجهة                               |
| **Vite**             | سيرفر التطوير والـ build                   |
| **React Router**     | الصفحات والتنقل                            |
| **Zustand**          | إدارة الحالة (stores)                      |
| **Axios**            | إرسال الطلبات إلى الـ API                  |
| **jwt-decode**       | قراءة الصلاحية من توكن الأدمن              |
| **uuid**             | إنشاء معرّف الضيف للسلة                    |
| **react-hot-toast**  | الإشعارات                                  |
| **i18next** + **react-i18next** | الترجمة (عربي / إنجليزي)        |
| **CSS Modules**      | تنسيق كل مكوّن بشكل منفصل                  |

---

## 📁 هيكل المشروع

```text
frontend/
├── .env.example              # مثال لمتغيرات البيئة (انسخه إلى .env.development)
├── docs/                     # التوثيق المفصّل (إنجليزي)، docs/ar/ (عربي)، docs/images/ (صور الموقع)
├── public/                   # ملفات ثابتة (الأيقونة، صفحة الصيانة، placeholder-image.svg، وog-image.jpg لمعاينة الرابط، وrobots.txt لمحركات البحث)
├── src/
│   ├── App.jsx               # تعريف جميع الصفحات
│   ├── main.jsx              # نقطة التشغيل
│   ├── components/           # مكوّنات قابلة لإعادة الاستخدام (السلة، portal، قائمة المنتجات، تتبّع الطلب، زر الرجوع، نافذة التأكيد، زر اللغة، تأكيد واتساب، زر رفع الصورة، عرض الصورة، بطاقات التحميل...)
│   ├── context/              # React context (ItemContext.jsx)
│   ├── hooks/                # Hooks خاصة (useItemImages.js: حقول الصور في فورم الإضافة والتعديل؛ useShippingFee.js: رسوم الشحن للمتجر؛ useStoreName.js: اسم المتجر؛ useRecordItemView.js: يحسب مشاهدة صفحة المنتج؛ useSeo.js: عنوان الصفحة ووصفها ورابط canonical وبيانات المنتج لمحركات البحث)
│   ├── i18n/                 # الترجمة: index.js (الإعداد)، ar.json، en.json
│   ├── pages/                # مجلد لكل صفحة (adminDashboard: صفحة منتجات الأدمن والقائمة)
│   ├── routes/
│   │   └── ProtectedRoute.jsx  # يمنع فتح الصفحة إذا الصلاحية غير مسموحة
│   ├── store/                # Zustand stores
│   ├── utils/                # دوال مساعدة (axiosAdmin، الثوابت، formatPrice، savedOrders، روابط، uploadImage، variants، variantForm، shipping، productStats، storeName، contactHours، itemsView، governorates، policies، seo)
│   └── validation/           # itemValidation.js: فحص فورم المنتج (الاسم، السعر، الكمية، الصور، عدد القطع في الطرد)
└── vercel.json               # يرسل /sitemap.xml إلى الباك إند، وباقي المسارات إلى index.html (من أجل React Router)
```

### الـ Context والـ Stores

| الملف              | المحتوى                                                   |
| ------------------ | --------------------------------------------------------- |
| `context/ItemContext.jsx` | React context: جلب قائمة المنتجات، مع `itemsLoading` و`itemsError` و`loadItems()` (يستخدمها زر إعادة المحاولة) |
| **`store/`** (Zustand) |                                                       |
| `useCartStore.js`  | السلة: إنشاء `guestId`، إضافة، حذف، تعديل الكمية          |
| `useOrderStore.js` | عمليات الشراء، تتبّع طلب واحد (`trackOrder`)، الطلبات المحفوظة (`fetchSavedOrders`، الحذف، حذف الكل)، الإلغاء (`cancelOrder`) |
| `useAuthStore.js`  | حالة تسجيل دخول الأدمن (التوكن، الصلاحية، معرّف الأدمن)    |
| `useAdminStore.js` | عمليات الأدمن: المنتجات، الطلبات (والتأكيد اليدوي)، الأدمنز، الإحصائيات (`getAnalyticsData`، `getProductStats`)، إعدادات المتجر (`getStoreSettings`، `saveStoreName`، `saveCurrency`، `saveStoreWhatsApp`، `saveContactHours`، `saveDeliveryArea`، `saveShippingFee`) |
| `usePublicSettingsStore.js` | إعدادات المتجر العامة (`GET /api/store-settings/public`)، تُحمّل مرة واحدة في الزيارة: اسم المتجر والعملة ورسوم الشحن ورقم واتساب وساعات التواصل ومنطقة التوصيل |
| `useConfirmStore.js` | `confirmDialog()`: نافذة التأكيد الخاصة بالموقع (بدل `window.confirm`) |
| `useUploadStore.js` | `getSignature()`: يجلب توقيع رفع Cloudinary من الـ backend (بتوكن الأدمن) |

---

## ⚙️ الإعداد والتشغيل

جميع الأوامر تُنفَّذ من داخل مجلد `frontend/`.

### 1. تثبيت الحزم

```bash
cd frontend
npm install
```

### 2. إعداد متغيرات البيئة

انسخ ملف المثال (للتطوير المحلي) داخل `frontend/`:

```bash
cp .env.example .env.development
```

ملف `.env.example` موجود في git ولا يحتوي أسراراً. قيم `VITE_` تظهر في المتصفح، لذلك لا تضع فيها أي سر. للإنتاج، ضع نفس المتغير في Vercel ← **Environment Variables**. الملف:

```env
VITE_API_URL=http://localhost:5000
```

`VITE_API_URL` هو عنوان الـ Backend **بدون** `/api` في النهاية. في الإنتاج (Vercel) أضف نفس المتغير من إعدادات المشروع.

### 3. التشغيل

```bash
npm run dev
```

يعمل التطبيق على `http://localhost:5173` (الافتراضي في Vite).

### أوامر أخرى

| الأمر             | الوظيفة                               |
| ----------------- | ------------------------------------- |
| `npm run build`   | بناء نسخة الإنتاج (`dist/`)           |
| `npm run preview` | معاينة نسخة الإنتاج                   |
| `npm run lint`    | فحص الكود باستخدام ESLint             |
| `npm test`        | تشغيل الاختبارات (التحقق، الأنواع، الشحن، ساعات التواصل، حالات تحميل الصفحة الرئيسية، منطقة التوصيل، السياسات، SEO) |

> يجب تشغيل الـ Backend أيضاً. راجع [ملف الـ Backend](../backend/README.ar.md).
>
> ⚠️ الـ Backend يسمح بـ CORS origin واحد فقط وهو `FRONTEND_URL`. للتطوير المحلي ضع `FRONTEND_URL=http://localhost:5173` في `backend/.env`، وإلا سيمنع المتصفح الطلبات.
>
> ⚠️ الشراء لا يعمل حتى يتم حفظ رقم واتساب المتجر مرة واحدة: من صفحة الأدمن **⚙️ إعدادات المتجر** (`super_admin`)، أو `node scripts/seed/storeSettingsSeed.js +970599123456` (من `backend/`). بدونه يرجع الـ API الكود `503`.

### التجربة على الهاتف (نفس شبكة الـ Wi-Fi)

1. اعرف IP الكمبيوتر (`ipconfig`)، مثلاً `192.168.1.16`.
2. ضع `VITE_API_URL=http://192.168.1.16:5000` في `frontend/.env.development` و`FRONTEND_URL=http://192.168.1.16:5173` في `backend/.env`.
3. **أعد تشغيل السيرفرين** (السيرفر الشغّال لا يقرأ `.env` من جديد). شغّل الـ Frontend بـ `npm run dev -- --host`.
4. افتح `http://192.168.1.16:5173` على الهاتف. استخدم الـ IP على الكمبيوتر أيضاً وليس `localhost`، وإلا سيمنعه CORS.

> على `http` (وليس `https`) الهاتف يمنع النسخ، لذلك زر **نسخ** رمز التأكيد يُظهر خطأ. على Vercel يعمل.

---

## 🗺️ الصفحات

| المسار                       | الصفحة                   | من يستطيع فتحها                     |
| ---------------------------- | ------------------------ | ----------------------------------- |
| `/`                          | الرئيسية (المنتجات)      | الجميع                              |
| `/itemDetails/:id`           | تفاصيل المنتج            | الجميع                              |
| `/my-orders`                 | طلباتي                   | الجميع                              |
| `/policies`                  | سياسات المتجر            | الجميع                              |
| `/admin/logIn`               | تسجيل دخول الأدمن        | الجميع                              |
| `/admin/control-items`       | لوحة المنتجات            | `admin`، `moderator`، `super_admin` |
| `/admin/control-items/add`   | إضافة منتج               | `admin`، `moderator`، `super_admin` |
| `/admin/orders-management`   | إدارة الطلبات            | `moderator`، `super_admin`          |
| `/admin/management`          | إدارة الأدمن             | `super_admin`                       |
| `/admin/admins-management`   | حسابات الأدمن            | `super_admin`                       |
| `/admin/analytics`           | الإحصائيات (وإحصائيات المنتجات) | `super_admin`                |
| `/admin/store-settings`      | إعدادات المتجر (اسم المتجر، العملة، رقم واتساب، ساعات التواصل، منطقة التوصيل، رسوم الشحن) | `super_admin`        |
| `*`                          | صفحة غير موجودة (404)    | الجميع                              |

---

## 🔌 الـ API المستخدمة

| القسم            | الـ Endpoints                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------- |
| تسجيل الدخول     | `POST /api/auth/login`                                                                        |
| الأدمنز          | `GET /api/admins`، `POST /api/admins`، `PATCH /api/admins/:id/disable`، `PATCH /api/admins/:id/enable` |
| الإحصائيات       | `GET /api/dashboard/analytics`، `GET /api/dashboard/product-stats`                            |
| إعدادات المتجر   | `GET /api/store-settings`، `PUT /api/store-settings`، `GET /api/store-settings/public`        |
| الطلبات (الأدمن) | `GET /api/orders`، `PATCH /api/orders/:orderId`، `POST /api/orders/confirm`                   |
| تتبّع الطلب      | `POST /api/orders/track`، `POST /api/orders/track-many`، `POST /api/orders/cancel`            |
| المنتجات         | `GET /api/items`، `POST /api/items`، `PUT /api/items/:id`، `DELETE /api/items/:id`، `POST /api/items/:id/views` |
| السلة            | `/api/carts/:guestId/...` (راجع ملف الـ Backend)                                              |
| الشراء           | `POST /api/orders`، `POST /api/carts/:guestId/checkout`                                       |
| حالة السيرفر     | `GET /health`                                                                                 |

التفاصيل الكاملة موجودة في [توثيق الـ API في الـ Backend](../backend/docs/ar/api.md#-توثيق-الـ-api-endpoints).

---

## 📖 التوثيق

| الموضوع | المحتوى |
| ------- | ------- |
| [🔄 كيف تعمل الأجزاء](docs/ar/flows.md) | دخول الأدمن، سلة الضيف، تأكيد واتساب، تتبّع الطلب، "طلباتي"، الإلغاء، صفحة إعدادات المتجر، صور المنتجات (الرفع) |
| [🌐 اللغات والأسعار](docs/ar/i18n.md) | العربية / الإنجليزية (i18n) وشكل السعر |

---

## 🌐 الاستضافة

الـ Frontend مستضاف على **Vercel**. ملف `vercel.json` يوجّه جميع المسارات إلى `index.html` حتى يعمل React Router عند تحديث الصفحة.
