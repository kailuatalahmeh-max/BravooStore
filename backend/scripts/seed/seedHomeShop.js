/*
  بيانات متجر "Bravoo Home": أثاث ومفروشات للبيت (32 منتج).
  قاعدة البيانات: MONGO_URI (أو غيرها من ملف .env مع --db=)

  التشغيل (من داخل مجلد backend):
    node scripts/seed/seedHomeShop.js --dry-run    ← يعرض فقط (لا يكتب ولا يحذف شيئاً)
    node scripts/seed/seedHomeShop.js              ← يضيف المنتجات غير الموجودة فقط (حسب الاسم)
    node scripts/seed/seedHomeShop.js --replace    ← نسخة احتياطية للمنتجات، ثم حذف كل المنتجات، ثم إضافة الجديدة
    node scripts/seed/seedHomeShop.js --db=MONGO_URI4   ← قاعدة بيانات أخرى من ملف .env

  - --replace يحذف مجموعة items فقط (الطلبات، السلات، الأدمن لا تتأثر).
    استخدمه لحذف منتجات الهواتف القديمة ووضع منتجات الأثاث مكانها.
  - النسخة الاحتياطية تُحفظ في backend/backups/ (ملف JSON، غير موجود في git).
  - الصور من Unsplash (تم التأكد أنها تعمل وأنها تطابق المنتج).
  - منتج جديد؟ أضفه إلى قائمة ITEMS بنفس الشكل، ثم شغّل السكربت بدون --replace.
*/
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });

const mongoose = require("mongoose");
const Item = require("../../src/models/Item");
const { ITEM_LIMITS } = require("../../src/utils/constants");

const DRY_RUN = process.argv.includes("--dry-run");
const REPLACE = process.argv.includes("--replace");
const DB_ARG = process.argv.find((a) => a.startsWith("--db"));
const URI_NAME = DB_ARG ? DB_ARG.slice("--db=".length) : "MONGO_URI";
const BACKUP_DIR = path.join(__dirname, "..", "..", "backups");

const img = (id) => ({
  imageURL: `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`,
});

// منتج له خيار واحد (لون أو مقاس) وسعر وكمية لكل قيمة.
// سعر المنتج = أقل سعر، وكميته = مجموع الكميات (نفس حساب Item.js)
const withVariants = ({ option, variants, ...item }) => ({
  ...item,
  itemPrice: Math.min(...variants.map((v) => v.price)),
  itemQuantity: variants.reduce((sum, v) => sum + v.quantity, 0),
  options: [{ name: option, values: variants.map((v) => v.value) }],
  variants: variants.map(({ value, ...v }) => ({ ...v, attributes: { [option]: value } })),
});

// الأسعار بالشيكل
const ITEMS = [
  // ===== كنب =====
  {
    itemName: "كنبة مخمل 3 مقاعد - أخضر زمردي",
    itemDescription: "كنبة 3 مقاعد بقماش مخمل ناعم وأرجل خشب.\nالمقاس: 210 × 90 × 85 سم.\nإسفنج عالي الكثافة لا يهبط مع الاستخدام.",
    itemPrice: 2890,
    itemQuantity: 4,
    images: [img("1555041469-a586c61ea9bc")],
  },
  {
    itemName: "كنبة جلد طبيعي 3 مقاعد - بني فاتح",
    itemDescription: "كنبة 3 مقاعد من الجلد الطبيعي بلون بني فاتح، بأرجل خشب.\nالمقاس: 220 × 95 × 85 سم.\nتُمسح بقطعة قماش رطبة.",
    itemPrice: 4950,
    itemQuantity: 3,
    images: [img("1540574163026-643ea20ade25")],
  },
  {
    itemName: "كنبة كابتونيه رمادي مع وسائد",
    itemDescription: "كنبة بظهر كابتونيه وقماش رمادي، مع وسائد ملوّنة.\nالمقاس: 230 × 90 × 80 سم.",
    itemPrice: 3290,
    itemQuantity: 5,
    images: [img("1493663284031-b7e3aefcae8e")],
  },
  {
    itemName: "كنبة مقعدين - أزرق فاتح",
    itemDescription: "كنبة مقعدين صغيرة، مناسبة للشقق والغرف الصغيرة.\nقماش أزرق فاتح وأرجل معدن.\nالمقاس: 160 × 85 × 80 سم.",
    itemPrice: 1890,
    itemQuantity: 6,
    images: [img("1484101403633-562f891dc89a")],
  },
  {
    itemName: "كنبة قماش 3 مقاعد - أصفر",
    itemDescription: "كنبة 3 مقاعد بقماش أصفر مشرق تضيف لوناً للصالون.\nالمقاس: 200 × 88 × 75 سم.",
    itemPrice: 2290,
    itemQuantity: 0, // نفذت الكمية
    images: [img("1558211583-d26f610c1eb1")],
  },
  {
    itemName: "كنبة قماش 3 مقاعد - برتقالي محروق",
    itemDescription: "كنبة 3 مقاعد بقماش برتقالي محروق وأرجل خشب.\nالمقاس: 205 × 90 × 80 سم.",
    itemPrice: 2490,
    itemQuantity: 2,
    images: [img("1567016432779-094069958ea5")],
  },

  // ===== كراسي وكراسي استرخاء =====
  {
    itemName: "كرسي استرخاء - أصفر خردلي",
    itemDescription: "كرسي استرخاء بظهر عالٍ وقماش أصفر خردلي، بأرجل خشب.\nالمقاس: 75 × 80 × 100 سم.",
    itemPrice: 890,
    itemQuantity: 7,
    images: [img("1586023492125-27b2c045efd7")],
  },
  {
    itemName: "كرسي استرخاء مع مسند قدمين - أصفر",
    itemDescription: "كرسي استرخاء مع مسند قدمين بنفس القماش الأصفر.\nمناسب لزاوية القراءة.",
    itemPrice: 1150,
    itemQuantity: 4,
    images: [img("1550226891-ef816aed4a98")],
  },
  {
    itemName: "كرسي كابتونيه أبيض بأرجل خشب",
    itemDescription: "كرسي كابتونيه بقماش أبيض وأرجل خشب مخروطة.\nمناسب لغرفة النوم أو التسريحة.",
    itemPrice: 690,
    itemQuantity: 5,
    images: [img("1567538096630-e0c55bd6374c")],
  },
  {
    itemName: "كرسي سفرة منجّد - رمادي",
    itemDescription: "كرسي سفرة منجّد بقماش رمادي وأرجل خشب طبيعي.\nارتفاع المقعد: 46 سم.\nالسعر للكرسي الواحد.",
    itemPrice: 320,
    unitsPerPackage: 2,
    itemQuantity: 24,
    images: [img("1598300042247-d088f8ab3a91")],
  },
  {
    itemName: "كرسي قماش مريح - بيج",
    itemDescription: "كرسي قماش بيج بتصميم عصري ومقعد عريض.\nمناسب للمكتب أو الصالون.",
    itemPrice: 450,
    itemQuantity: 10,
    images: [img("1580480055273-228ff5388ef8")],
  },
  withVariants({
    itemName: "كرسي عصري بأرجل خشب",
    itemDescription: "كرسي بمقعد بلاستيك متين وأرجل خشب زان.\nارتفاع المقعد: 45 سم.\nاللون الأسود مع وسادة جلد.\nالسعر للكرسي الواحد.",
    unitsPerPackage: 4,
    images: [img("1592078615290-033ee584e267"), img("1517705008128-361805f42e86")],
    option: "اللون",
    variants: [
      { value: "أسود", price: 189, quantity: 30, images: [img("1592078615290-033ee584e267")] },
      { value: "أبيض", price: 169, quantity: 26, images: [img("1517705008128-361805f42e86")] },
    ],
  }),
  {
    itemName: "كرسي بار عالي - أسود",
    itemDescription: "كرسي بار بمقعد أسود وأرجل خشب مع مسند قدمين معدني.\nارتفاع المقعد: 75 سم، مناسب لطاولات المطبخ العالية.",
    itemPrice: 290,
    unitsPerPackage: 2,
    itemQuantity: 12,
    images: [img("1581539250439-c96689b516dd")],
  },
  {
    itemName: "كرسي بار خشب طبيعي",
    itemDescription: "كرسي بار من الخشب الطبيعي مع مسند قدمين.\nارتفاع المقعد: 74 سم.",
    itemPrice: 220,
    unitsPerPackage: 2,
    itemQuantity: 15,
    images: [img("1503602642458-232111445657")],
  },

  // ===== سفرة وطاولات =====
  {
    itemName: "طقم سفرة 6 كراسي - مخمل أخضر",
    itemDescription: "طاولة سفرة بيضاوية مع 6 كراسي مخمل أخضر وأرجل ذهبية.\nمقاس الطاولة: 180 × 100 سم.",
    itemPrice: 5490,
    itemQuantity: 2,
    images: [img("1617806118233-18e1de247200")],
  },
  {
    itemName: "طقم سفرة 4 كراسي - رمادي",
    itemDescription: "طاولة سفرة دائرية مع 4 كراسي بلون رمادي.\nقطر الطاولة: 110 سم.",
    itemPrice: 2990,
    itemQuantity: 3,
    images: [img("1544457070-4cd773b4d71e")],
  },
  {
    itemName: "طاولة جانبية خشب مع رف كتب",
    itemDescription: "طاولة جانبية من الخشب مع رف مفتوح للكتب والمجلات.\nالمقاس: 45 × 35 × 60 سم.",
    itemPrice: 260,
    itemQuantity: 14,
    images: [img("1611486212557-88be5ff6f941")],
  },
  {
    itemName: "كومودينو خشب مع رف مفتوح",
    itemDescription: "كومودينو من الخشب برف مفتوح.\nالمقاس: 50 × 40 × 55 سم.",
    itemPrice: 350,
    itemQuantity: 9,
    images: [img("1532372320572-cda25653a26d")],
  },

  // ===== غرف نوم =====
  withVariants({
    itemName: "سرير مزدوج كابتونيه - بيج",
    itemDescription: "سرير مزدوج بلوح رأس كابتونيه بقماش بيج.\nالمقاس هو مقاس الفرشة بالسنتيمتر (الفرشة غير مشمولة).",
    images: [img("1582582621959-48d27397dc69")],
    option: "المقاس",
    variants: [
      { value: "160 × 200", price: 2890, quantity: 3 },
      { value: "180 × 200", price: 3190, quantity: 2 },
    ],
  }),
  withVariants({
    itemName: "سرير مزدوج مع لوح رأس منجّد - رمادي",
    itemDescription: "سرير مزدوج بلوح رأس عالٍ منجّد بقماش رمادي.\nالمقاس هو مقاس الفرشة بالسنتيمتر (الفرشة غير مشمولة).",
    images: [img("1631049307264-da0ec9d70304")],
    option: "المقاس",
    variants: [
      { value: "160 × 200", price: 3290, quantity: 2 },
      { value: "180 × 200", price: 3590, quantity: 4 },
    ],
  }),
  {
    itemName: "سرير كابتونيه كلاسيكي مع مقعد",
    itemDescription: "سرير كلاسيكي بلوح رأس كابتونيه، مع مقعد منجّد عند طرف السرير.\nمقاس الفرشة: 180 × 200 سم (الفرشة غير مشمولة).",
    itemPrice: 4490,
    itemQuantity: 1,
    images: [img("1505693416388-ac5ce068fe85")],
  },

  // ===== تخزين ورفوف =====
  {
    itemName: "خزانة رفوف خشب طويلة",
    itemDescription: "خزانة طويلة من الخشب برفوف مفتوحة للكتب والديكور.\nالمقاس: 80 × 35 × 190 سم.",
    itemPrice: 990,
    itemQuantity: 5,
    images: [img("1595428774223-ef52624120d2")],
  },
  {
    itemName: "بوفيه أبيض بسطح خشب",
    itemDescription: "بوفيه أبيض بأدراج وأبواب، وسطح من الخشب.\nالمقاس: 160 × 45 × 75 سم.",
    itemPrice: 1590,
    itemQuantity: 4,
    images: [img("1556020685-ae41abfc9365")],
  },
  {
    itemName: "طقم رفوف حائط عائمة",
    itemDescription: "طقم رفوف حائط عائمة بأطوال مختلفة، مع براغي التركيب.",
    itemPrice: 180,
    unitsPerPackage: 4,
    itemQuantity: 11,
    images: [img("1594026112284-02bb6f3352fe")],
  },

  // ===== إضاءة =====
  {
    itemName: "أباجورة مكتب معدن - رمادي",
    itemDescription: "أباجورة مكتب من المعدن بلون رمادي ورأس قابل للتحريك.\nاللمبة غير مشمولة (قاعدة E27).",
    itemPrice: 129,
    unitsPerPackage: 4,
    itemQuantity: 20,
    images: [img("1507473885765-e6ed057f782c")],
  },
  {
    itemName: "إضاءة معلّقة - أبيض",
    itemDescription: "إضاءة سقف معلّقة بلون أبيض.\nطول السلك قابل للتعديل حتى 120 سم.\nاللمبة غير مشمولة (قاعدة E27).",
    itemPrice: 119,
    unitsPerPackage: 4,
    itemQuantity: 25,
    images: [img("1513506003901-1e6a229e2d15")],
  },
  {
    itemName: "طقم إضاءة معلّقة نحاسي (3 قطع)",
    itemDescription: "3 إضاءات معلّقة بلون نحاسي بأحجام مختلفة، مناسبة فوق طاولة السفرة.\nاللمبات غير مشمولة (قاعدة E27).",
    itemPrice: 490,
    unitsPerPackage: 2,
    itemQuantity: 6,
    images: [img("1540932239986-30128078f3c5")],
  },
  {
    itemName: "أباجورة أرضية بثلاث أرجل خشب",
    itemDescription: "أباجورة أرضية بثلاث أرجل خشب وغطاء قماش أبيض.\nالارتفاع: 150 سم.\nاللمبة غير مشمولة (قاعدة E27).",
    itemPrice: 340,
    itemQuantity: 8,
    images: [img("1544207240-8b1025eb7aeb")],
  },

  // ===== ديكور ومفروشات =====
  withVariants({
    itemName: "سجادة منقوشة كلاسيكية",
    itemDescription: "سجادة بنقشة كلاسيكية وألوان هادئة.\nالمقاسات بالسنتيمتر.",
    images: [img("1600166898405-da9535204843")],
    option: "المقاس",
    variants: [
      { value: "120 × 170", price: 390, quantity: 8 },
      { value: "160 × 230", price: 690, quantity: 7 },
      { value: "200 × 300", price: 1090, quantity: 3 },
    ],
  }),
  withVariants({
    itemName: "مخدة نوم قطن - أبيض",
    itemDescription: "مخدة نوم بغطاء قطن 100% وحشوة ألياف ناعمة.\nالمقاسات بالسنتيمتر.",
    unitsPerPackage: 4,
    images: [img("1584100936595-c0654b55a2e2")],
    option: "المقاس",
    variants: [
      { value: "50 × 70", price: 59, quantity: 60 },
      { value: "50 × 90", price: 79, quantity: 35 },
    ],
  }),
  {
    itemName: "طقم فازات سيراميك (3 قطع)",
    itemDescription: "3 فازات سيراميك بأحجام مختلفة، بلون مطفي.\nالورد غير مشمول.",
    itemPrice: 135,
    unitsPerPackage: 4,
    itemQuantity: 18,
    images: [img("1565193566173-7a0ee3dbe261")],
  },
  {
    itemName: "نبتة صبّار صناعية مع أصيص",
    itemDescription: "نبتة صبّار صناعية لا تحتاج سقاية، مع أصيص سيراميك.\nالارتفاع: 20 سم.",
    itemPrice: 39,
    unitsPerPackage: 12,
    itemQuantity: 40,
    images: [img("1485955900006-10f4d324d411")],
  },
];

// نفس حدود الـ API
function checkLimits(item) {
  const errors = [];
  if (item.itemName.length > ITEM_LIMITS.MAX_NAME_LENGTH) errors.push("name too long");
  if ((item.itemDescription || "").length > ITEM_LIMITS.MAX_DESCRIPTION_LENGTH) errors.push("description too long");
  if (item.itemPrice < 0 || item.itemPrice > ITEM_LIMITS.MAX_PRICE) errors.push("bad price");
  if (item.itemQuantity < 0 || item.itemQuantity > ITEM_LIMITS.MAX_QUANTITY) errors.push("bad quantity");
  if (item.images.length < 1 || item.images.length > ITEM_LIMITS.MAX_IMAGES_PER_ITEM) errors.push("bad images count");
  return errors;
}

// نسخة احتياطية لكل المنتجات الحالية (EJSON يحفظ ObjectId والتواريخ بشكل صحيح)
async function backupItems(dbName) {
  const items = await Item.collection.find({}).toArray();
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = path.join(BACKUP_DIR, `items-${dbName}-${stamp}.json`);
  fs.writeFileSync(file, mongoose.mongo.BSON.EJSON.stringify(items, null, 2, { relaxed: false }));

  // نتأكد أن الملف مكتوب وعدد المنتجات صحيح قبل الحذف
  const check = mongoose.mongo.BSON.EJSON.parse(fs.readFileSync(file, "utf8"));
  if (check.length !== items.length) {
    throw new Error("Backup check failed: count does not match");
  }
  return { file, count: items.length };
}

async function seedHomeShop() {
  if (!/^MONGO_URI\d*$/.test(URI_NAME)) {
    console.error("❌ اكتب اسم المتغيّر، مثل: --db=MONGO_URI4");
    process.exit(1);
  }
  const uri = process.env[URI_NAME];
  if (!uri) {
    console.error(`❌ ${URI_NAME} غير موجود في ملف .env`);
    process.exit(1);
  }

  for (const item of ITEMS) {
    const errors = checkLimits(item);
    if (errors.length > 0) {
      console.error(`❌ "${item.itemName}": ${errors.join(", ")}`);
      process.exit(1);
    }
  }

  const names = ITEMS.map((i) => i.itemName);
  const duplicate = names.find((n, i) => names.indexOf(n) !== i);
  if (duplicate) {
    console.error(`❌ اسم مكرر في القائمة: "${duplicate}"`);
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    const { name, host } = mongoose.connection;
    console.log(`📦 ${URI_NAME}: ${name} @ ${host}`);
    const currentCount = await Item.countDocuments();
    console.log(`   المنتجات الحالية: ${currentCount}`);
    console.log(
      `   الوضع: ${DRY_RUN ? "dry run (لا تغيير)" : REPLACE ? "replace (نسخ + حذف + إضافة)" : "add (إضافة فقط)"}\n`,
    );

    if (DRY_RUN) {
      if (REPLACE) console.log(`سيتم حذف ${currentCount} منتج بعد أخذ نسخة احتياطية.`);
      ITEMS.forEach((i) => console.log(`➕ ${i.itemName} — ₪${i.itemPrice} × ${i.itemQuantity}`));
      console.log(`\nسيتم إضافة: ${ITEMS.length}`);
      return;
    }

    if (REPLACE) {
      const backup = await backupItems(name);
      console.log(`💾 نسخة احتياطية: ${backup.count} منتج ← ${backup.file}`);
      const deleted = await Item.deleteMany({});
      console.log(`🗑️  تم حذف ${deleted.deletedCount} منتج`);
    }

    const existing = await Item.find({ itemName: { $in: names } })
      .select("itemName")
      .lean();
    const existingNames = new Set(existing.map((i) => i.itemName));
    const toAdd = ITEMS.filter((i) => !existingNames.has(i.itemName));

    if (toAdd.length > 0) {
      const result = await Item.insertMany(toAdd);
      console.log(`✅ تمت إضافة ${result.length} منتج`);
    }
    if (existingNames.size > 0) {
      console.log(`⏭️  موجود مسبقاً (لم يُضف): ${existingNames.size}`);
    }
    console.log(`📊 عدد المنتجات الآن: ${await Item.countDocuments()}`);
  } catch (error) {
    console.error("❌ خطأ:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedHomeShop();
