[↩ العودة إلى README](../../README.ar.md) · [English](../models.md) | **العربية**

# 🗄️ نماذج البيانات (Models)

## 🛍️ المنتج (Item)

يمكن لكل منتج أن يحتوي على **حتى 6 صور** (أكثر ← `ValidationError` `400`)، حيث يتم تخزين الصور كمصفوفة من الكائنات بدلاً من الاعتماد على رابط صورة واحد. الرابط يمكن أن يكون أي صورة `https`، أو رابط Cloudinary من زر الرفع.

| الحقل          | النوع            | الملاحظات                                                         |
| -------------- | ---------------- | ----------------------------------------------------------------- |
| `images`       | `[{ imageURL }]` | مصفوفة صور، افتراضياً فارغة، وكل صورة يجب أن تحتوي على `imageURL` |
| `itemName`     | `String`         | مطلوب                                                             |
| `itemPrice`    | `Number`         | مطلوب، ولا يمكن أن يكون أقل من `0`                                |
| `itemQuantity` | `Number`         | الافتراضي `0`، ولا يمكن أن يكون أقل من `0`                        |
| `unitsPerPackage` | `Number`      | الافتراضي `1`. عدد صحيح من `1` إلى `100`: كم قطعة بتنحط بطرد شحن واحد. المنتجات القديمة بدونه: تُحسب `1` |
| `soldCount`    | `Number`         | **خاص** (`select: false`، لا يظهر في ردود JSON). القطع المباعة منذ إضافته؛ يتحرك مع المخزون |
| `views`        | `Number`         | **خاص** (`select: false`، لا يظهر في ردود JSON). مشاهدات الصفحة، مرة لكل `guestId` في اليوم |

### مثال

```json
{
  "images": [
    {
      "imageURL": "https://example.com/img1.jpg"
    },
    {
      "imageURL": "https://example.com/img2.jpg"
    }
  ],
  "itemName": "اسم المنتج",
  "itemPrice": 50,
  "itemQuantity": 10
}
```

---

## 👤 الأدمن (Admin)

| الحقل            | النوع     | الملاحظات                                                          |
| ---------------- | --------- | ------------------------------------------------------------------ |
| `fullName`       | `String`  | مطلوب                                                              |
| `firstName`      | `String`  | يُحسب تلقائياً من أول كلمة في `fullName` عند الحفظ                 |
| `email`          | `String`  | مطلوب، فريد، يُحفظ بأحرف صغيرة                                     |
| `password`       | `String`  | مطلوب، مشفّر، ولا يُرجَع في الاستعلامات افتراضياً (`select: false`) |
| `role`           | `String`  | `admin` / `moderator` / `super_admin`، والافتراضي `admin`          |
| `isActive`       | `Boolean` | الافتراضي `true`، والحساب المعطّل لا يستطيع تنفيذ العمليات         |
| `lastActivityAt` | `Date`    | آخر نشاط للحساب، الافتراضي `null`                                   |

---

## 🛒 السلة (Cart)

| الحقل     | النوع                      | الملاحظات                                               |
| --------- | -------------------------- | ------------------------------------------------------- |
| `guestId` | `String`                   | مطلوب وفريد                                             |
| `items`   | `[{ itemId, quantity }]`   | `quantity` لا يقل عن `1`                                |

تُحذف السلة تلقائياً بعد **7 أيام** من آخر تحديث لها (TTL Index على `updatedAt`).

---

## 📦 الطلب (Order)

| الحقل          | النوع    | الملاحظات                                                                  |
| -------------- | -------- | -------------------------------------------------------------------------- |
| `customerName` | `String` | مطلوب                                                                      |
| `phoneNumber`  | `String` | مطلوب. يُحفظ كرمز الدولة + الرقم، مثل `+970599123456`                       |
| `governorate`  | `String` | محافظة الزبون (`src/utils/governorates.js`). الطلبات القديمة قبل مناطق التوصيل بدونها (منطقتها بلدة في الخليل) |
| `region`       | `String` | مطلوب. مدينة الزبون، من مدن المحافظة |
| `items`        | `Array`  | عنصر واحد على الأقل. كل عنصر يحتوي على `itemId` و`itemName` و`itemPrice` و`quantity` (`1` على الأقل) و`unitsPerPackage` |
| `itemsTotal`   | `Number` | مطلوب. المنتجات بدون الشحن                                                 |
| `packages`     | `Number` | مطلوب، `1` على الأقل (انظر [الشحن](api.md#الشحن))                           |
| `shippingFee`  | `Number` | مطلوب. `packages × رسوم المتجر لكل طرد`                                     |
| `totalPrice`   | `Number` | مطلوب. `itemsTotal + shippingFee`                                          |
| `currency`     | `String` | عملة المتجر عند إنشاء الطلب (`ILS`، `JOD`، `USD`، `EUR`). الطلبات الأقدم بدونها: كانت بـ `ILS` |
| `status`       | `String` | `Pending` (الافتراضي) / `Accepted` / `Delivered` / `Cancelled`             |
| `confirmation` | `Object` | تأكيد واتساب (انظر بالأسفل). الطلبات القديمة لا تحتوي عليه                 |
| `cancelledAt`  | `Date`   | وقت إلغاء الطلب (اختياري)                                                  |
| `cancelledBy`  | `String` | `customer` أو `admin` أو `system` (انتهى التأكيد): من ألغى الطلب (اختياري) |
| `salesCounted` | `Boolean` | `true` عندما قطعه محسوبة في `soldCount` للمنتجات (كل طلب منذ إضافة soldCount، أو طلب قديم أُعيد فتحه). الإلغاء ينقص `soldCount` فقط عندما `true` |

حقول `confirmation`:

| الحقل         | النوع    | ملاحظات                                                                    |
| ------------- | -------- | -------------------------------------------------------------------------- |
| `code`        | `String` | 6 خانات من `A–Z` و`2–9` بدون `0 O 1 I L` (سهلة القراءة). فريد              |
| `status`      | `String` | `pending` (الافتراضي) / `confirmed` / `expired`                            |
| `expiresAt`   | `Date`   | بعد **24 ساعة** من الطلب (`CONFIRM_TTL_MINUTES` في الـ service)            |
| `confirmedAt` | `Date`   | وقت التأكيد                                                                |
| `method`      | `String` | من أكّد: `whatsapp_bot` أو `manual` في قائمة الـ schema. مسار الأدمن يحفظ `admin` |

الـ Indexes: (`phoneNumber`, `createdAt`) لتسريع جلب طلبات المستخدم، و`confirmation.code` (فريد)، و(`confirmation.status`, `confirmation.expiresAt`).

---

## 👁️ ItemView

سطر لكل منتج وضيف ويوم: دليل أن مشاهدة هذا الضيف حُسبت اليوم (انظر [مشاهدات المنتج](api.md#مشاهدات-المنتج-خاصة)).

| الحقل       | النوع      | ملاحظات |
| ----------- | ---------- | ------- |
| `itemId`    | `ObjectId` | مطلوب |
| `guestId`   | `String`   | مطلوب. معرّف الضيف في المتصفح (UUID v4) |
| `day`       | `String`   | مطلوب. تاريخ المتجر، مثل `2026-12-17` (`Asia/Hebron`) |
| `createdAt` | `Date`     | MongoDB يحذف السطر بعد **3 أيام** من هذا الوقت (TTL index) |

الـ Indexes: (`itemId`، `guestId`، `day`) فريد، و`createdAt` (TTL).

---

## ⚙️ إعدادات المتجر (StoreSettings)

مستند واحد للمتجر كله (`key: "main"`).

| الحقل            | النوع      | ملاحظات                                                              |
| ---------------- | ---------- | -------------------------------------------------------------------- |
| `key`            | `String`   | دائماً `"main"`. فريد ولا يمكن تغييره                                |
| `deliveryArea`   | `Array`    | أين يوصل المتجر: `[{ governorate, cities }]`، كل مدينة من محافظتها. غير محفوظة = كل بلدات الخليل |
| `contactHours`   | `Object`   | `{ from, to }`، الاثنان `"HH:MM"` (24 ساعة)، أو `null` (الافتراضي: غير محددة) |
| `currency`       | `String`   | `ILS` (الافتراضية)، `JOD`، `USD` أو `EUR`. فقط الرمز بجانب الأسعار |
| `storeName`      | `String`   | من 2 إلى 50 حرفاً، سطر واحد. غير محفوظ ← `"Bravoo Home"` |
| `whatsappNumber` | `String`   | رقم واتساب المتجر. يُنظَّف بـ `normalizePhone`، مثل `+970599123456`   |
| `shippingFeePerPackage` | `Number` | الافتراضي `0` (شحن مجاني)، من `0` إلى `1,000,000`. كل طلب يدفعه عن كل طرد |
| `updatedBy`      | `ObjectId` | الأدمن الذي غيّره (اختياري)                                          |

> ⚠️ إذا لم يوجد `whatsappNumber`، **يتم منع كل عمليات الشراء** بـ `503` ("الشراء غير متاح حالياً"). احفظه من صفحة الأدمن **⚙️ إعدادات المتجر** (`super_admin`، انظر [إعدادات المتجر](api.md#-إعدادات-المتجر-store-settings))، أو باستخدام [`storeSettingsSeed.js`](scripts.md#-رقم-واتساب-المتجر-storesettingsseedjs).
