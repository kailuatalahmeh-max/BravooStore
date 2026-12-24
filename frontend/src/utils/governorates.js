// The places the store can deliver to (11 West Bank governorates and
// "48 Areas") and their cities. Same values as the backend
// (backend/src/utils/governorates.js); the names are in src/i18n
// (governorates.*, cities.*). No imports: the tests load this file directly.

export const GOVERNORATES = [
  {
    value: "jenin",
    cities: [
      "jenin",
      "qabatiya",
      "yabad",
      "arraba",
      "al-yamun",
      "silat-al-harithiya",
      "burqin",
      "meithalun",
      "jaba",
    ],
  },
  {
    value: "tubas",
    cities: ["tubas", "tammun", "aqqaba", "tayasir", "al-faraa-camp"],
  },
  {
    value: "tulkarm",
    cities: [
      "tulkarm",
      "anabta",
      "bala",
      "deir-al-ghusun",
      "attil",
      "qaffin",
      "illar",
      "kafr-al-labad",
    ],
  },
  {
    value: "nablus",
    cities: [
      "nablus",
      "huwara",
      "beita",
      "aqraba",
      "sebastia",
      "asira-ash-shamaliya",
      "qusra",
      "beit-furik",
      "tell",
    ],
  },
  {
    value: "qalqilya",
    cities: ["qalqilya", "azzun", "habla", "kafr-thulth", "jayyus", "kafr-qaddum"],
  },
  {
    value: "salfit",
    cities: ["salfit", "bidya", "kifl-haris", "deir-istiya", "az-zawiya", "qarawat-bani-hassan"],
  },
  {
    value: "ramallah",
    cities: [
      "ramallah",
      "al-bireh",
      "beitunia",
      "birzeit",
      "silwad",
      "sinjil",
      "turmus-ayya",
      "deir-dibwan",
      "nilin",
      "beit-liqya",
      "al-mazraa-ash-sharqiya",
    ],
  },
  {
    value: "jericho",
    cities: ["jericho", "al-auja", "an-nuweima", "fasayil", "al-jiftlik", "aqabat-jabr-camp"],
  },
  {
    value: "jerusalem",
    cities: [
      "jerusalem",
      "al-eizariya",
      "abu-dis",
      "ar-ram",
      "biddu",
      "anata",
      "qalandiya",
      "al-jib",
      "hizma",
    ],
  },
  {
    value: "bethlehem",
    cities: [
      "bethlehem",
      "beit-jala",
      "beit-sahour",
      "al-khader",
      "beit-fajjar",
      "tuqu",
      "al-ubeidiya",
      "husan",
      "nahalin",
      "dheisheh-camp",
    ],
  },
  {
    value: "hebron",
    cities: [
      "hebron",
      "dura",
      "al-fawwar",
      "bani-naim",
      "yatta",
      "halhul",
      "beit-ummur",
      "al-dhaheriyeh",
      "as-samu",
      "sa-ir",
      "surif",
      "tarqumiyah",
      "idhna",
      "beit-kahil",
      "beit-awwa",
      "al-arrub",
      "kharas",
      "nuba",
      "ash-shuyukh",
      "taffuh",
      "deir-sammit",
    ],
  },
  {
    value: "areas-48",
    cities: [
      "haifa",
      "jaffa",
      "acre",
      "nazareth",
      "lydd",
      "ramla",
      "umm-al-fahm",
      "at-tayyiba",
      "at-tira",
      "sakhnin",
      "rahat",
      "baqa-al-gharbiyye",
      "kafr-qasim",
      "shefa-amr",
      "tamra",
      "bir-as-saba",
      "qalansawe",
      "kafr-kanna",
    ],
  },
];

// The city values of a governorate ([] for none or an unknown one)
export function citiesOf(governorate) {
  return GOVERNORATES.find((g) => g.value === governorate)?.cities || [];
}

// Before the owner saves an area, the store delivers to all of Hebron's towns
export const DEFAULT_DELIVERY_AREA = [
  { governorate: "hebron", cities: citiesOf("hebron") },
];

// The cities of a governorate that are in the delivery area ([] if none)
export function deliveryCities(area, governorate) {
  return area?.find((zone) => zone.governorate === governorate)?.cities || [];
}

// The area as the owner ticked it: governorates and cities in list order,
// governorates with no city left out
export function cleanDeliveryArea(area) {
  return GOVERNORATES.map((g) => ({
    governorate: g.value,
    cities: g.cities.filter((c) => deliveryCities(area, g.value).includes(c)),
  })).filter((zone) => zone.cities.length > 0);
}

// What is wrong with an area before saving, or null when it is good:
// "empty" (no city at all). The server checks the same.
export function checkDeliveryArea(area) {
  return cleanDeliveryArea(area).length === 0 ? "empty" : null;
}

// true if two areas have the same cities
export function sameDeliveryArea(a, b) {
  return JSON.stringify(cleanDeliveryArea(a)) === JSON.stringify(cleanDeliveryArea(b));
}

// "Hebron – Dura" (names from i18n). Old orders have no governorate: their
// region is a Hebron town, so only the city is shown.
// t is i18next's t (passed in, so this file needs no imports).
export function formatPlace(governorate, city, t) {
  const cityName = t(`cities.${city}`, city);
  return governorate ? `${t(`governorates.${governorate}`)} – ${cityName}` : cityName;
}
