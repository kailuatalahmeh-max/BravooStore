// The places the store can deliver to: the 11 West Bank governorates and
// "48 Areas", each with its main cities and towns. The owner chooses the
// delivery area in Store settings (governorates, then cities); customers
// pick a governorate, then a city, from that area at checkout.
// Values are the same in the frontend (frontend/src/utils/governorates.js);
// the names shown on the site are in frontend/src/i18n (governorates.*, cities.*).
// Hebron's cities are the old customer regions (REGIONS), so old orders,
// whose region is one of them, still match.
const { REGIONS } = require("./constants");

const GOVERNORATES = [
  {
    value: "jenin",
    label: "جنين",
    cities: [
      { value: "jenin", label: "جنين" },
      { value: "qabatiya", label: "قباطية" },
      { value: "yabad", label: "يعبد" },
      { value: "arraba", label: "عرابة" },
      { value: "al-yamun", label: "اليامون" },
      { value: "silat-al-harithiya", label: "سيلة الحارثية" },
      { value: "burqin", label: "برقين" },
      { value: "meithalun", label: "ميثلون" },
      { value: "jaba", label: "جبع" },
    ],
  },
  {
    value: "tubas",
    label: "طوباس",
    cities: [
      { value: "tubas", label: "طوباس" },
      { value: "tammun", label: "طمون" },
      { value: "aqqaba", label: "عقابة" },
      { value: "tayasir", label: "تياسير" },
      { value: "al-faraa-camp", label: "مخيم الفارعة" },
    ],
  },
  {
    value: "tulkarm",
    label: "طولكرم",
    cities: [
      { value: "tulkarm", label: "طولكرم" },
      { value: "anabta", label: "عنبتا" },
      { value: "bala", label: "بلعا" },
      { value: "deir-al-ghusun", label: "دير الغصون" },
      { value: "attil", label: "عتيل" },
      { value: "qaffin", label: "قفين" },
      { value: "illar", label: "علار" },
      { value: "kafr-al-labad", label: "كفر اللبد" },
    ],
  },
  {
    value: "nablus",
    label: "نابلس",
    cities: [
      { value: "nablus", label: "نابلس" },
      { value: "huwara", label: "حوارة" },
      { value: "beita", label: "بيتا" },
      { value: "aqraba", label: "عقربا" },
      { value: "sebastia", label: "سبسطية" },
      { value: "asira-ash-shamaliya", label: "عصيرة الشمالية" },
      { value: "qusra", label: "قصرة" },
      { value: "beit-furik", label: "بيت فوريك" },
      { value: "tell", label: "تل" },
    ],
  },
  {
    value: "qalqilya",
    label: "قلقيلية",
    cities: [
      { value: "qalqilya", label: "قلقيلية" },
      { value: "azzun", label: "عزون" },
      { value: "habla", label: "حبلة" },
      { value: "kafr-thulth", label: "كفر ثلث" },
      { value: "jayyus", label: "جيوس" },
      { value: "kafr-qaddum", label: "كفر قدوم" },
    ],
  },
  {
    value: "salfit",
    label: "سلفيت",
    cities: [
      { value: "salfit", label: "سلفيت" },
      { value: "bidya", label: "بديا" },
      { value: "kifl-haris", label: "كفل حارس" },
      { value: "deir-istiya", label: "دير استيا" },
      { value: "az-zawiya", label: "الزاوية" },
      { value: "qarawat-bani-hassan", label: "قراوة بني حسان" },
    ],
  },
  {
    value: "ramallah",
    label: "رام الله والبيرة",
    cities: [
      { value: "ramallah", label: "رام الله" },
      { value: "al-bireh", label: "البيرة" },
      { value: "beitunia", label: "بيتونيا" },
      { value: "birzeit", label: "بيرزيت" },
      { value: "silwad", label: "سلواد" },
      { value: "sinjil", label: "سنجل" },
      { value: "turmus-ayya", label: "ترمسعيا" },
      { value: "deir-dibwan", label: "دير دبوان" },
      { value: "nilin", label: "نعلين" },
      { value: "beit-liqya", label: "بيت لقيا" },
      { value: "al-mazraa-ash-sharqiya", label: "المزرعة الشرقية" },
    ],
  },
  {
    value: "jericho",
    label: "أريحا والأغوار",
    cities: [
      { value: "jericho", label: "أريحا" },
      { value: "al-auja", label: "العوجا" },
      { value: "an-nuweima", label: "النويعمة" },
      { value: "fasayil", label: "فصايل" },
      { value: "al-jiftlik", label: "الجفتلك" },
      { value: "aqabat-jabr-camp", label: "مخيم عقبة جبر" },
    ],
  },
  {
    value: "jerusalem",
    label: "القدس",
    cities: [
      { value: "jerusalem", label: "القدس" },
      { value: "al-eizariya", label: "العيزرية" },
      { value: "abu-dis", label: "أبو ديس" },
      { value: "ar-ram", label: "الرام" },
      { value: "biddu", label: "بدو" },
      { value: "anata", label: "عناتا" },
      { value: "qalandiya", label: "قلنديا" },
      { value: "al-jib", label: "الجيب" },
      { value: "hizma", label: "حزما" },
    ],
  },
  {
    value: "bethlehem",
    label: "بيت لحم",
    cities: [
      { value: "bethlehem", label: "بيت لحم" },
      { value: "beit-jala", label: "بيت جالا" },
      { value: "beit-sahour", label: "بيت ساحور" },
      { value: "al-khader", label: "الخضر" },
      { value: "beit-fajjar", label: "بيت فجار" },
      { value: "tuqu", label: "تقوع" },
      { value: "al-ubeidiya", label: "العبيدية" },
      { value: "husan", label: "حوسان" },
      { value: "nahalin", label: "نحالين" },
      { value: "dheisheh-camp", label: "مخيم الدهيشة" },
    ],
  },
  {
    value: "hebron",
    label: "الخليل",
    cities: REGIONS.map(({ value, label }) => ({ value, label })),
  },
  {
    value: "areas-48",
    label: "مناطق الـ48",
    cities: [
      { value: "haifa", label: "حيفا" },
      { value: "jaffa", label: "يافا" },
      { value: "acre", label: "عكا" },
      { value: "nazareth", label: "الناصرة" },
      { value: "lydd", label: "اللد" },
      { value: "ramla", label: "الرملة" },
      { value: "umm-al-fahm", label: "أم الفحم" },
      { value: "at-tayyiba", label: "الطيبة" },
      { value: "at-tira", label: "الطيرة" },
      { value: "sakhnin", label: "سخنين" },
      { value: "rahat", label: "رهط" },
      { value: "baqa-al-gharbiyye", label: "باقة الغربية" },
      { value: "kafr-qasim", label: "كفر قاسم" },
      { value: "shefa-amr", label: "شفاعمرو" },
      { value: "tamra", label: "طمرة" },
      { value: "bir-as-saba", label: "بئر السبع" },
      { value: "qalansawe", label: "قلنسوة" },
      { value: "kafr-kanna", label: "كفر كنا" },
    ],
  },
];

// The governorate with this value, or undefined
const findGovernorate = (value) => GOVERNORATES.find((g) => g.value === value);

// true if the city is one of this governorate's cities
const isCityOf = (governorate, city) =>
  Boolean(findGovernorate(governorate)?.cities.some((c) => c.value === city));

// The delivery area before the owner saves one: all of Hebron's towns
// (the same places as before delivery areas were added)
const DEFAULT_DELIVERY_AREA = [
  { governorate: "hebron", cities: REGIONS.map((r) => r.value) },
];

// true if the store delivers to this city of this governorate
const isInDeliveryArea = (area, governorate, city) =>
  Boolean(
    area?.some((zone) => zone.governorate === governorate && zone.cities.includes(city)),
  );

module.exports = {
  GOVERNORATES,
  findGovernorate,
  isCityOf,
  DEFAULT_DELIVERY_AREA,
  isInDeliveryArea,
};
