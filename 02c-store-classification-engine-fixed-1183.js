/* =========================================================
   02c-store-classification-engine-fixed-1183.js — V17.7.4-classification-engine
   محرك التصنيف الرسمي — لا يحتوي على منطق عرض
   يقرأ الخرائط من StoreData (02b - ملف الخرائط اللي لصقته) ولا يعرض ولا يبني واجهة
   ترتيب التحميل: 02 (taxonomies) → 02b (maps) → هذا الملف 02c (engine) → 03 → 04 → 06
   06 يفوض إليه عبر App.__classificationEngineGetPath
   ========================================================= */

(() => {
  "use strict";

  const G = typeof globalThis !== "undefined"
    ? globalThis
    : (typeof window !== "undefined"
      ? window
      : (typeof self !== "undefined" ? self : {}));

  G.App = G.App || {};

  const App = G.App;
  const U = App.utils || {};
  const norm = U.norm || function (v) { return String(v == null ? "" : v).toLowerCase(); };
  const label = U.label || function (v) { return String(v == null ? "" : v).trim(); };
  const firstValue = U.firstValue;
  const recordTitle = U.recordTitle;
  const stableId = U.stableId;

  const MAX_DEPTH = 5;

  /* ---------- قراءة كسولة للخرائط من 02 ---------- */

  function CMaps() {
    return StoreShared.classificationMaps || {};
  }

  function genericTaxonomies() {
    return StoreShared.genericTaxonomies || {};
  }

  function genericFallbackMap() {
    return StoreShared.genericFallback || { tests: "فحوصات أخرى" };
  }

  function drugsV2Detail() {
    return StoreShared.drugsV2Detail || {};
  }

  function diseaseDrugLinksMap() {
    return StoreShared.diseaseDrugLinks || {};
  }

  function symptomHybridMap() {
    return StoreShared.symptomHybridLinks || {};
  }

  /* ---------- توحيد أسماء الأقسام عبر StoreShared ---------- */
  const StoreShared = App.StoreShared || {};
  const normalizeStoreName = StoreShared.normalizeStoreName || function (name) { return name; };
  const isOrganStore = StoreShared.isOrganStore || function () { return false; };
  const uniquePath = StoreShared.uniquePath || function (parts) { return parts || []; };

  /* ---------- تفويض البحث لـ search.js ---------- */
  /* التصنيف يحتاج نص السجل، والنص مالكه search.js، مو هنا */

  function storeText(record) {
    if (
      App.search &&
      typeof App.search.storeRecordText === "function"
    ) {
      return App.search.storeRecordText(record);
    }
    if (typeof App.recordText === "function") {
      return App.recordText(record);
    }
    try {
      return norm(JSON.stringify(record || {}));
    } catch (e) {
      return "";
    }
  }

  /* ---------- تفويض تفاصيل الدواء لـ 07 ---------- */
  /* مسار V2 يحتاج معلومة الدواء، والمعلومة مالكها 07 */

  function getDrugV2InfoForClassification(drugName) {
    if (typeof App.getDrugV2Info === "function") {
      try {
        return App.getDrugV2Info(drugName);
      } catch (e) {}
    }
    if (!drugName) return null;
    const DETAIL = drugsV2Detail();
    var key = String(drugName).trim();
    if (DETAIL[key]) {
      return {
        name: key,
        system: DETAIL[key][0],
        organ: DETAIL[key][1],
        group: DETAIL[key][2],
        mechanism: DETAIL[key][3],
        advantage: DETAIL[key][4]
      };
    }
    for (var k in DETAIL) {
      if (key.indexOf(k) !== -1 || k.indexOf(key) !== -1) {
        var d = DETAIL[k];
        return {
          name: k,
          system: d[0],
          organ: d[1],
          group: d[2],
          mechanism: d[3],
          advantage: d[4]
        };
      }
    }
    return null;
  }

  /* ---------- أدوات التصنيف ---------- */

  /* ---------- حقول التصنيف - نسخة التصنيف من STORES ---------- */
  /* 06 عنده STORES للعرض، وهنا نسخة التصنيف لنفس الحقول */
  /* حتى لا يعتمد محرك التصنيف على ملف العرض */

  const STORE_CLASSIFICATION_FIELDS = {
    drugs: {
      primary: ["category"],
      secondary: ["mainGroup", "mainGroupAr", "subcategory", "subCategory", "subCategoryName"],
      tertiary: ["subgroup", "subgroupName", "detail", "pharmacologicalClass", "drugClass", "therapeuticClass", "chemicalClass", "mechanismClass"]
    },
    diseases: {
      primary: ["bodySystem", "system", "category", "specialty"],
      secondary: ["subcategory", "subCategory", "diseaseGroup", "classification"],
      tertiary: ["subgroup", "subClassification"]
    },
    symptoms: {
      primary: ["bodySystem", "system", "category"],
      secondary: ["subcategory", "symptomType", "type"],
      tertiary: ["subgroup"]
    },
    tests: {
      primary: ["category", "testCategory", "specimen"],
      secondary: ["subcategory", "testType", "type"],
      tertiary: ["subgroup"]
    },
    imaging: {
      primary: ["category", "modality", "bodyRegion"],
      secondary: ["subcategory", "bodyRegion", "type"],
      tertiary: ["subgroup"]
    },
    procedures: {
      primary: ["category", "procedureType", "specialty"],
      secondary: ["subcategory", "procedureGroup", "type"],
      tertiary: ["subgroup"]
    },
    drugInteractions: {
      primary: ["category", "interactionType", "severity"],
      secondary: ["subcategory", "mechanism"],
      tertiary: ["subgroup"]
    },
    redFlags: {
      primary: ["category", "urgency", "severity"],
      secondary: ["subcategory", "bodySystem", "type"],
      tertiary: ["subgroup"]
    },
    rules: {
      primary: ["category", "specialty"],
      secondary: ["subcategory", "ruleType", "type"],
      tertiary: ["subgroup"]
    },
    sources: {
      primary: ["category", "sourceType"],
      secondary: ["subcategory", "publisher", "type"],
      tertiary: ["subgroup"]
    },
    specialties: {
      primary: ["parentSpecialty", "category"],
      secondary: ["subcategory", "subSpecialty", "type"],
      tertiary: ["subgroup"]
    },
    clinicalCases: {
      primary: ["category", "specialty", "diagnosis"],
      secondary: ["subcategory", "caseType", "type"],
      tertiary: ["subgroup"]
    },
    bookmarks: {
      primary: ["category"],
      secondary: ["subcategory", "type"],
      tertiary: ["subgroup"]
    }
  };

  function storeClassificationInfo(name) {
    const n = normalizeStoreName(name);
    var configuredStores = App.StoreConfig && App.StoreConfig.STORES;
    if (configuredStores && configuredStores[n]) return configuredStores[n];
    return STORE_CLASSIFICATION_FIELDS[n] || {
      primary: ["category", "classification", "type"],
      secondary: ["subcategory", "subCategory", "subgroup"],
      tertiary: []
    };
  }

  function distributeOtherTests(record) {
    var txt = "";

    try {
      var parts = [];

      for (var k in record) {
        if (
          typeof record[k] === "string" &&
          record[k].length < 120
        ) {
          parts.push(record[k]);
        }
      }

      txt = norm(parts.join(" "));
    } catch (e) {}

    if (!txt) {
      return [
        "الكيمياء الحيوية",
        "الفيتامينات والمعادن"
      ];
    }

    if (
      txt.indexOf("دم") !== -1 ||
      txt.indexOf("هيموغلوبين") !== -1 ||
      txt.indexOf("تخثر") !== -1 ||
      txt.indexOf("حديد") !== -1 ||
      txt.indexOf("فقر") !== -1 ||
      txt.indexOf("cbc") !== -1
    ) {
      return [
        "الدم وأمراض الدم",
        "تعداد الدم الكامل"
      ];
    }

    if (
      txt.indexOf("بول") !== -1 ||
      txt.indexOf("براز") !== -1 ||
      txt.indexOf("سائل") !== -1
    ) {
      return [
        "البول والبراز وسوائل الجسم",
        "تحليل البول"
      ];
    }

    if (
      txt.indexOf("هرمون") !== -1 ||
      txt.indexOf("درقية") !== -1 ||
      txt.indexOf("كظرية") !== -1 ||
      txt.indexOf("نمو") !== -1
    ) {
      return [
        "الهرمونات والغدد",
        "الغدة الدرقية"
      ];
    }

    if (
      txt.indexOf("مناعة") !== -1 ||
      txt.indexOf("اجسام") !== -1 ||
      txt.indexOf("حساسية") !== -1 ||
      txt.indexOf("التهاب كبد") !== -1
    ) {
      return [
        "المناعة والأمصال",
        "الأجسام المضادة"
      ];
    }

    if (
      txt.indexOf("زراعة") !== -1 ||
      txt.indexOf("بكتيريا") !== -1 ||
      txt.indexOf("طفيلي") !== -1 ||
      txt.indexOf("فيروس") !== -1 ||
      txt.indexOf("ميكروب") !== -1
    ) {
      return [
        "الأحياء الدقيقة",
        "زراعة الدم"
      ];
    }

    if (
      txt.indexOf("ورم") !== -1 ||
      txt.indexOf("بروستات") !== -1 ||
      txt.indexOf("سرطان") !== -1
    ) {
      return [
        "واسمات الأورام",
        "واسمات البروستات والقولون"
      ];
    }

    if (
      txt.indexOf("جين") !== -1 ||
      txt.indexOf("وراثة") !== -1
    ) {
      return [
        "الوراثة والجينات",
        "تحاليل وراثية"
      ];
    }

    if (
      txt.indexOf("سم") !== -1 ||
      txt.indexOf("مخدر") !== -1 ||
      txt.indexOf("دواء") !== -1
    ) {
      return [
        "السموم والمخدرات ومستوى الأدوية",
        "السموم والمخدرات"
      ];
    }

    if (
      txt.indexOf("حمل") !== -1 ||
      txt.indexOf("خصوبة") !== -1 ||
      txt.indexOf("انجاب") !== -1
    ) {
      return [
        "الحمل والخصوبة",
        "هرمون الحمل HCG"
      ];
    }

    if (
      txt.indexOf("كبد") !== -1 ||
      txt.indexOf("كلى") !== -1 ||
      txt.indexOf("سكر") !== -1 ||
      txt.indexOf("دهون") !== -1 ||
      txt.indexOf("فيتامين") !== -1 ||
      txt.indexOf("كيمياء") !== -1 ||
      txt.indexOf("انزيم") !== -1 ||
      txt.indexOf("بروتين") !== -1 ||
      txt.indexOf("شامل") !== -1 ||
      txt.indexOf("بنكرياس") !== -1 ||
      txt.indexOf("قلب") !== -1
    ) {
      return [
        "الكيمياء الحيوية",
        "وظائف الكبد"
      ];
    }

    return [
      "الكيمياء الحيوية",
      "الفيتامينات والمعادن"
    ];
  }

  function organPathFor(record, storeName) {
    const maps = CMaps();

    const ORGAN_ENGLISH_MAP =
      maps.ORGAN_ENGLISH_MAP || {};

    const ARABIC_MERGE_ALL =
      maps.ARABIC_MERGE_ALL || {};

    var catRaw = "";

    try {
      catRaw = String(
        record &&
        (record.category || record.bodySystem || "") ||
        ""
      ).trim();
    } catch (e) {}

    var catLow = catRaw.toLowerCase();

    if (catLow && ORGAN_ENGLISH_MAP[catLow]) {
      return [ORGAN_ENGLISH_MAP[catLow]];
    }

    if (catRaw && ARABIC_MERGE_ALL[catRaw]) {
      return [ARABIC_MERGE_ALL[catRaw]];
    }

    if (
      catRaw &&
      ARABIC_MERGE_ALL[catRaw] === null
    ) {
      return [];
    }

    return [];
  }

  function testsPathFor(record) {
    const maps = CMaps();

    const TESTS_PACKAGE_MAP =
      maps.TESTS_PACKAGE_MAP || [];

    const TESTS_ENGLISH_MAP =
      maps.TESTS_ENGLISH_MAP || {};

    const TESTS_ARABIC_MERGE =
      maps.TESTS_ARABIC_MERGE || {};

    var pkg = "";

    try {
      pkg = String(
        record &&
        (record._packagePath || record._packageId || "") ||
        ""
      ).toLowerCase();
    } catch (e) {}

    for (var i = 0; i < TESTS_PACKAGE_MAP.length; i++) {
      if (pkg.indexOf(TESTS_PACKAGE_MAP[i][0]) !== -1) {
        return [
          TESTS_PACKAGE_MAP[i][1],
          TESTS_PACKAGE_MAP[i][2]
        ];
      }
    }

    var cat = "";

    try {
      cat = String(
        record &&
        (
          record.category ||
          record.testCategory ||
          record.bodySystem ||
          ""
        ) ||
        ""
      ).toLowerCase().trim();
    } catch (e) {}

    if (cat && TESTS_ENGLISH_MAP[cat]) {
      return TESTS_ENGLISH_MAP[cat];
    }

    var catAr = "";

    try {
      catAr = String(
        record && (record.category || "") || ""
      ).trim();
    } catch (e) {}

    if (catAr && TESTS_ARABIC_MERGE[catAr]) {
      return TESTS_ARABIC_MERGE[catAr];
    }

    if (
      catAr &&
      TESTS_ARABIC_MERGE[catAr] === null
    ) {
      return distributeOtherTests(record);
    }

    return [];
  }

  function genericTaxonomyPathFor(record, storeName) {
    var tax =
      genericTaxonomies()[normalizeStoreName(storeName)];

    if (!tax) return [];

    var text = "";

    try {
      var parts = [];

      var fields = [
        "name",
        "title",
        "nameAr",
        "arabicName",
        "category",
        "bodySystem",
        "system",
        "specimen",
        "testCategory",
        "modality",
        "symptomType",
        "procedureType",
        "description",
        "summary"
      ];

      for (var i = 0; i < fields.length; i++) {
        var v = record && record[fields[i]];

        if (typeof v === "string" && v) {
          parts.push(v);
        }
      }

      for (var k in record) {
        if (
          typeof record[k] === "string" &&
          record[k].length < 120
        ) {
          parts.push(record[k]);
        }
      }

      text = norm(parts.join(" "));
    } catch (e) {
      text = "";
    }

    if (!text) return [];

    for (var s = 0; s < tax.length; s++) {
      var sys = tax[s];
      var subs = sys.subcategories || [];

      for (var j = 0; j < subs.length; j++) {
        var subName = subs[j].name_ar || "";
        var subNorm = norm(subName);

        if (!subNorm) continue;

        var words = subNorm
          .split(" ")
          .filter(function (w) {
            return w.length > 2;
          });

        var hits = 0;

        for (var w = 0; w < words.length; w++) {
          if (text.indexOf(words[w]) !== -1) {
            hits++;
          }
        }

        if (
          words.length &&
          hits >= Math.min(2, words.length)
        ) {
          return [sys.name_ar, subName];
        }

        if (
          subNorm.length > 4 &&
          text.indexOf(subNorm) !== -1
        ) {
          return [sys.name_ar, subName];
        }
      }
    }

    for (var s2 = 0; s2 < tax.length; s2++) {
      var sys2 = tax[s2];
      var sysNorm = norm(sys2.name_ar || "");

      var sysWords = sysNorm
        .split(" ")
        .filter(function (w) {
          return w.length > 2;
        });

      for (var w2 = 0; w2 < sysWords.length; w2++) {
        if (text.indexOf(sysWords[w2]) !== -1) {
          var firstSub =
            sys2.subcategories &&
            sys2.subcategories[0]
              ? sys2.subcategories[0].name_ar
              : "عامة";

          return [sys2.name_ar, firstSub];
        }
      }
    }

    return [];
  }

  function genericFallbackFor(storeName) {
    var fb =
      genericFallbackMap()[normalizeStoreName(storeName)] ||
      "أخرى";

    return [fb, fb + " العامة"];
  }

  function getDrugsTaxonomyEntry(record) {
    if (!record || typeof record !== "object") {
      return null;
    }

    var id = stableId(record);

    if (!id) return null;

    try {
      if (
        G._drugsTaxonomyMap &&
        G._drugsTaxonomyMap[id]
      ) {
        return G._drugsTaxonomyMap[id];
      }
    } catch (e) {}

    return null;
  }

  function normalizeDrugSystemName(name) {
    const maps = CMaps();

    const DRUG_SYSTEM_NORMALIZE =
      maps.DRUG_SYSTEM_NORMALIZE || {};

    var n = label(name);

    if (!n) return "";

    if (DRUG_SYSTEM_NORMALIZE[n]) {
      return DRUG_SYSTEM_NORMALIZE[n];
    }

    return n;
  }

  function taxonomyPathForDrugs(record) {
    var t = getDrugsTaxonomyEntry(record);

    if (!t) return [];

    var sysRaw =
      record.category || record.system || record.bodySystem ||
      (t && typeof t === "string" ? t.split("/")[0] : (
        t.system_ar || t.systemAr || t.system || t.category || ""
      ));

    // v3.36 يميز بين subcategory القديمة وmainGroup الموحد.
    // العرض يجب أن يتبع mainGroup ثم subgroup حتى لا تُجمع أدوية
    // الصداع والتصلب المتعدد والمناعة داخل المجموعة العصبية العامة.
    var subRaw = record.mainGroup || record.mainGroupAr ||
      (t && typeof t === "string" && t.indexOf("/") !== -1
        ? t.split("/")[1]
        : (t.mainGroup || t.mainGroupAr || t.subcategory_ar ||
          t.subcategoryAr || t.subcategory || t.subCategory || ""));

    var detailRaw =
      (t && typeof t === "object")
        ? (t.detail || t.detail_ar || t.detailAr || t.pharmacologicalClass || "")
        : "";

    var sys = label(sysRaw);
    var sub = label(subRaw);
    var detail = label(detailRaw);

    // تصحيح تعارض موثق في v3.36: 25 سجلًا تنفسيًا/أذنيًا تحمل جهازًا عصبيًا
    // رغم أن المجموعة الفرعية نفسها تصرح بأنها أدوية تنفسية/أنف/حلق.
    if (/عصبي|نفسي/.test(sys) && /تنفسي|أنف|حلق|رئة/.test(sub)) {
      sys = "الجهاز التنفسي والأنف والأذن";
    }

    // «أدوية أخرى» حاوية احتياطية وليست تصنيفًا نهائيًا إذا توفرت خريطة V2 أدق.
    if (norm(sys) === norm("أدوية أخرى")) {
      var specificPath = getDrugV2PathFor(record);
      if (specificPath && specificPath.length) return uniquePath(specificPath);
    }

    var parts = [];

    if (sys) {
      parts.push(normalizeDrugSystemName(sys));
    }

    if (sub && norm(sub) !== norm(sys)) {
      parts.push(sub);
    }

    if (detail && norm(detail) !== norm(sub) && norm(detail) !== norm(sys)) {
      parts.push(detail);
    }

    return uniquePath(parts);
  }

  function getDrugV2PathFor(record) {
    try {
      var title = recordTitle(record);
      var info = getDrugV2InfoForClassification(title);

      if (info) {
        return uniquePath([
          info.system,
          info.organ,
          info.group
        ]);
      }

      var txt2 = storeText(record);
      const DETAIL = drugsV2Detail();

      for (var k in DETAIL) {
        var kw2 = norm(k);

        if (kw2 && txt2.indexOf(kw2) !== -1) {
          var d2 = DETAIL[k];

          return uniquePath([
            d2[0],
            d2[1],
            d2[2]
          ]);
        }
      }
    } catch (e) {}

    return [];
  }

  function drugPathFromRecordFields(record) {
    if (!record) return [];
    var sysRaw = record.system || record.system_ar || record.category || record.bodySystem || record.drugCategory || "";
    var grpRaw = record.group || record.subcategory || record.subcategory_ar || record.drugGroup || "";
    var sys = label(sysRaw);
    var grp = label(grpRaw);
    if (!sys) return [];
    try {
      var normMap = CMaps().DRUG_SYSTEM_NORMALIZE || (G.App.StoreData && G.App.StoreData.DRUG_SYSTEM_NORMALIZE) || {};
      if (normMap[sys]) sys = normMap[sys];
    } catch (e) {}
    if (grp) return uniquePath([sys, grp]);
    return uniquePath([sys, sys + " عامة"]);
  }

  function keywordPathForDrug(record) {
    try {
      var v2p = getDrugV2PathFor(record);
      if (v2p && v2p.length) return v2p;
    } catch (e) {}
    try {
      var catPath = drugPathFromRecordFields(record);
      if (catPath && catPath.length) return catPath;
    } catch (e) {}
    var titleTxt = "";
    try { titleTxt = norm(recordTitle(record) || ""); } catch (e) {}
    if (!titleTxt) return [];
    const DRUGS_KEYWORDS = CMaps().DRUGS_KEYWORDS || [];
    for (var i = 0; i < DRUGS_KEYWORDS.length; i++) {
      var g = DRUGS_KEYWORDS[i];
      for (var j = 0; j < g.subs.length; j++) {
        var sub = g.subs[j];
        for (var k = 0; k < sub.keys.length; k++) {
          var kw = norm(sub.keys[k]);
          if (kw && kw.length > 2 && titleTxt.indexOf(kw) !== -1) {
            return uniquePath([g.system, sub.name]);
          }
        }
      }
    }
    return uniquePath(["أدوية أخرى", "أدوية أخرى عامة"]);
  }

  function getTaxonomyEntry(record) {
    if (!record || typeof record !== "object") {
      return null;
    }

    var id = stableId(record);

    if (!id) return null;

    try {
      if (G._taxonomyMap && G._taxonomyMap[id]) {
        return G._taxonomyMap[id];
      }

      if (G._taxonomyById && G._taxonomyById[id]) {
        return G._taxonomyById[id];
      }
    } catch (e) {}

    try {
      var cl = null;

      if (
        G.MedicalClassifiers &&
        typeof G.MedicalClassifiers.get === "function"
      ) {
        cl = G.MedicalClassifiers.get("diseases");
      } else if (
        G.MedicalClassifiers &&
        G.MedicalClassifiers.diseases
      ) {
        cl = G.MedicalClassifiers.diseases;
      }

      if (cl) {
        if (cl.byId && cl.byId[id]) {
          return cl.byId[id];
        }

        if (cl.map && cl.map[id]) {
          return cl.map[id];
        }

        if (typeof cl.get === "function") {
          var v = null;

          try {
            v = cl.get(id);
          } catch (e) {}

          if (v) return v;
        }

        if (cl[id]) return cl[id];
      }
    } catch (e) {}

    return null;
  }

  function taxonomyPathFor(record) {
    var t = getTaxonomyEntry(record);

    if (!t) return [];

    var parts = [];

    var sysRaw =
      (t && typeof t === "string")
        ? t.split("/")[0]
        : (
            t.system_ar ||
            t.systemAr ||
            t.system ||
            t.bodySystem ||
            t.category ||
            t.system_en ||
            t.systemEn ||
            ""
          );

    var sys = label(sysRaw);

    var subRaw =
      (
        t &&
        typeof t === "string" &&
        t.indexOf("/") !== -1
      )
        ? t.split("/")[1]
        : (
            t.subcategory_ar ||
            t.subcategoryAr ||
            t.subcategory ||
            t.subCategory ||
            t.subgroup ||
            t.subcategory_en ||
            t.subcategoryEn ||
            ""
          );

    var sub = label(subRaw);

    if (sys) {
      parts.push(normalizeSystemName(sys));
    }

    if (sub && norm(sub) !== norm(sys)) {
      parts.push(sub);
    }

    return uniquePath(parts);
  }

  function explicitPath(record, storeName) {
    const info = storeClassificationInfo(storeName);

    const commonPrimary = [
      "system_ar",
      "systemAr",
      "systemNameAr",
      "bodySystemAr",
      "bodySystem",
      "system",
      "system_code",
      "systemCode",
      "categoryAr",
      "categoryNameAr",
      "categoryName",
      "classificationAr",
      "classification",
      "groupAr",
      "groupName",
      "group",
      "parentCategoryName",
      "parentCategory"
    ];

    const parts = [];

    const primary = firstValue(
      record,
      [...info.primary, ...commonPrimary]
    );

    if (primary) parts.push(primary);

    const secondary = firstValue(
      record,
      [
        ...(info.secondary || []),
        "subcategory_ar",
        "subcategoryAr",
        "subCategoryAr",
        "subcategory_en",
        "subcategoryEn",
        "subcategory",
        "subCategory",
        "subCategoryName",
        "subgroup",
        "subgroupName"
      ]
    );

    if (secondary) parts.push(secondary);

    const tertiary = firstValue(
      record,
      info.tertiary || []
    );

    if (tertiary) parts.push(tertiary);

    const explicitArray =
      record &&
      (
        record.categoryPath ||
        record.classificationPath ||
        record.hierarchyPath ||
        record.taxonomyPath
      );

    const pathFromArray = Array.isArray(explicitArray)
      ? explicitArray.map(label).filter(Boolean)
      : [];

    return uniquePath(
      pathFromArray.length ? pathFromArray : parts
    );
  }

  function normalizeSystemName(name) {
    const SYSTEM_NORMALIZE =
      CMaps().SYSTEM_NORMALIZE || {};

    var n = label(name);

    if (!n) return "";

    if (SYSTEM_NORMALIZE[n]) {
      return SYSTEM_NORMALIZE[n];
    }

    return n;
  }

  function normalizePathParts(parts) {
    return (
      Array.isArray(parts) ? parts : []
    )
      .map(function (p, idx) {
        if (idx === 0) {
          return normalizeSystemName(p);
        }

        return label(p);
      })
      .filter(Boolean);
  }

  function keywordPathFor(record) {
    var txt = "";

    try {
      txt = storeText(record);
    } catch (e) {
      txt = "";
    }

    if (!txt) return [];

    const DISEASE_KEYWORDS =
      CMaps().DISEASE_KEYWORDS || [];

    for (var i = 0; i < DISEASE_KEYWORDS.length; i++) {
      var group = DISEASE_KEYWORDS[i];

      for (var j = 0; j < group.subs.length; j++) {
        var sub = group.subs[j];

        for (var k = 0; k < sub.keys.length; k++) {
          var kw = norm(sub.keys[k]);

          if (kw && txt.indexOf(kw) !== -1) {
            return uniquePath([
              group.system,
              sub.name
            ]);
          }
        }
      }
    }

    return [];
  }

  function normalizeDrugClassifierPrimary(primary) {
    var p = label(primary);

    if (!p) return primary;

    const DRUG_SYSTEM_NORMALIZE =
      CMaps().DRUG_SYSTEM_NORMALIZE || {};

    if (DRUG_SYSTEM_NORMALIZE[p]) {
      return DRUG_SYSTEM_NORMALIZE[p];
    }

    if (p.indexOf("المرارة") !== -1) {
      return "الجهاز الهضمي والكبد";
    }

    if (
      p.indexOf("اضطراب النظم") !== -1 ||
      p.toLowerCase().indexOf("antiarrhythmic") !== -1 ||
      p.toLowerCase().indexOf("arrhythm") !== -1
    ) {
      return "القلب والأوعية";
    }

    if (p.indexOf("هرمونات") !== -1) {
      return "الغدد الصماء";
    }

    var viaDrug = "";

    try {
      viaDrug = normalizeDrugSystemName(p);
    } catch (e) {}

    if (viaDrug) return viaDrug;

    return p;
  }

  function getClassificationPath(record, storeName) {
    const store = normalizeStoreName(storeName);

    if (store === "diseases") {
      var taxPath = normalizePathParts(
        taxonomyPathFor(record)
      );

      if (taxPath.length) return taxPath;
    }

    if (store === "drugs") {
      var drugTaxPath = normalizePathParts(
        taxonomyPathForDrugs(record)
      );

      if (drugTaxPath.length) return drugTaxPath;

      var drugClassifier =
        (G.App && G.App.MedicalClassifiers) ||
        G.MedicalClassifiers ||
        null;

      if (
        drugClassifier &&
        typeof drugClassifier.classifyDrug === "function"
      ) {
        try {
          var drugClass =
            drugClassifier.classifyDrug(record);

          var drugClassPath = uniquePath([
            drugClass &&
              normalizeDrugClassifierPrimary(drugClass.primary),
            drugClass && drugClass.secondary,
            drugClass && drugClass.tertiary,
            drugClass && drugClass.fourth
          ]);

          if (
            drugClassPath.length &&
            norm(drugClassPath[0]) !== norm("غير مصنف")
          ) {
            return drugClassPath;
          }
        } catch (drugClassificationError) {
          console.warn(
            "تعذر تصنيف الدواء:",
            drugClassificationError
          );
        }
      }
    }

    if (store === "tests") {
      var tPath = testsPathFor(record);

      if (tPath && tPath.length) {
        return normalizePathParts(tPath);
      }
    }

    if (isOrganStore(store)) {
      var oPath = organPathFor(record, store);

      if (oPath && oPath.length) {
        return normalizePathParts(oPath);
      }
    }

    if (genericTaxonomies()[store]) {
      var genericPath = normalizePathParts(
        genericTaxonomyPathFor(record, store)
      );

      if (genericPath.length) return genericPath;
    }

    var explicit = normalizePathParts(
      explicitPath(record, store)
    );

    if (explicit.length) {
      if (isOrganStore(store)) {
        var hasLatin2 =
          /[a-zA-Z]/.test(explicit.join(" "));

        if (hasLatin2) {
          var eng2 = explicit[0]
            ? String(explicit[0]).toLowerCase().trim()
            : "";

          const ORGAN_ENGLISH_MAP =
            CMaps().ORGAN_ENGLISH_MAP || {};

          if (ORGAN_ENGLISH_MAP[eng2]) {
            return normalizePathParts([
              ORGAN_ENGLISH_MAP[eng2]
            ]);
          }
        } else {
          const ARABIC_MERGE_ALL =
            CMaps().ARABIC_MERGE_ALL || {};

          if (
            ARABIC_MERGE_ALL[explicit[0]] &&
            ARABIC_MERGE_ALL[explicit[0]] !== null
          ) {
            return normalizePathParts([
              ARABIC_MERGE_ALL[explicit[0]]
            ]);
          }

          if (
            ARABIC_MERGE_ALL[explicit[0]] === null
          ) {
            // يتيم: يترك للمسارات اللاحقة
          } else {
            return explicit;
          }
        }
      } else if (store === "tests") {
        var hasLatin =
          /[a-zA-Z]/.test(explicit.join(" "));

        if (hasLatin) {
          var eng = explicit[0]
            ? String(explicit[0]).toLowerCase().trim()
            : "";

          const TESTS_ENGLISH_MAP =
            CMaps().TESTS_ENGLISH_MAP || {};

          if (TESTS_ENGLISH_MAP[eng]) {
            return normalizePathParts(
              TESTS_ENGLISH_MAP[eng]
            );
          }
        } else {
          const TESTS_ARABIC_MERGE =
            CMaps().TESTS_ARABIC_MERGE || {};

          if (
            TESTS_ARABIC_MERGE[explicit[0]] &&
            TESTS_ARABIC_MERGE[explicit[0]] !== null
          ) {
            return normalizePathParts(
              TESTS_ARABIC_MERGE[explicit[0]]
            );
          }

          if (
            TESTS_ARABIC_MERGE[explicit[0]] === null
          ) {
            return normalizePathParts(
              distributeOtherTests(record)
            );
          } else {
            return explicit;
          }
        }
      } else {
        return explicit;
      }
    }

    if (store === "diseases") {
      var kwPath = normalizePathParts(
        keywordPathFor(record)
      );

      if (kwPath.length) return kwPath;

      var pkgPath = "";

      try {
        pkgPath = String(
          record &&
          (record._packagePath || record._packageId || "") ||
          ""
        );
      } catch (e) {}

      if (
        pkgPath.indexOf("tests") !== -1 ||
        pkgPath.indexOf("core_medical") !== -1
      ) {
        return [
          "الفحوصات",
          "فحوصات عامة"
        ];
      }

      try {
        var pp = norm(pkgPath);

        var pkgMap = [
          ["cardio", "القلب والأوعية"],
          ["القلب", "القلب والأوعية"],
          ["respiratory", "الجهاز التنفسي"],
          ["الصدر", "الجهاز التنفسي"],
          ["gastro", "الجهاز الهضمي والكبد"],
          ["gi", "الجهاز الهضمي والكبد"],
          ["neuro", "الأعصاب"],
          ["الأعصاب", "الأعصاب"],
          ["endo", "الغدد الصماء"],
          ["endocrine", "الغدد الصماء"],
          ["renal", "الكلى والمسالك البولية"],
          ["الكلى", "الكلى والمسالك البولية"],
          ["msk", "العظام والمفاصل والعضلات"],
          ["musculo", "العظام والمفاصل والعضلات"],
          ["derm", "الجلد"],
          ["الجلد", "الجلد"],
          ["psych", "الطب النفسي"],
          ["النفسي", "الطب النفسي"],
          ["heme", "الدم"],
          ["hematology", "الدم"],
          ["الدم", "الدم"],
          ["infectious", "العدوى"],
          ["العدوى", "العدوى"],
          ["ophthal", "العيون"],
          ["العيون", "العيون"],
          ["eye", "العيون"],
          ["ent", "الأنف والأذن والحنجرة"],
          ["الحنجرة", "الأنف والأذن والحنجرة"],
          ["oncology", "الأورام الصلبة"],
          ["tumor", "الأورام الصلبة"],
          ["الأورام", "الأورام الصلبة"],
          ["obgyn", "النساء والتوليد"],
          ["peds", "طب الأطفال"],
          ["الأطفال", "طب الأطفال"],
          ["emergency", "طب الطوارئ"],
          ["الطوارئ", "طب الطوارئ"]
        ];

        for (var pi = 0; pi < pkgMap.length; pi++) {
          if (pp.indexOf(pkgMap[pi][0]) !== -1) {
            return normalizePathParts([
              pkgMap[pi][1],
              "أمراض عامة"
            ]);
          }
        }
      } catch (e) {}

      return [
        "أمراض أخرى",
        "أمراض أخرى العامة"
      ];
    }

    if (store === "drugs") {
      var drugKw = normalizePathParts(
        keywordPathForDrug(record)
      );

      if (drugKw.length) return drugKw;

      try {
        var dpkg = norm(
          String(
            record &&
            (record._packagePath || record._packageId || "") ||
            ""
          )
        );

        if (
          dpkg.indexOf("antibiotic") !== -1 ||
          dpkg.indexOf("anti") !== -1
        ) {
          return [
            "مضادات العدوى",
            "مضادات بكتيرية"
          ];
        }

        if (dpkg.indexOf("cardio") !== -1) {
          return [
            "القلب والأوعية",
            "أدوية القلب"
          ];
        }

        if (
          dpkg.indexOf("diabetes") !== -1 ||
          dpkg.indexOf("endo") !== -1
        ) {
          return [
            "الغدد الصماء",
            "أدوية السكري"
          ];
        }
      } catch (e) {}

      return [
        "أدوية أخرى",
        "أدوية أخرى عامة"
      ];
    }

    var classifier =
      (G.App && G.App.MedicalClassifiers) ||
      G.MedicalClassifiers ||
      null;

    if (classifier) {
      try {
        var classified = null;

        if (
          typeof classifier.classifyRecord === "function"
        ) {
          classified = classifier.classifyRecord(
            record,
            store
          );
        }

        if (
          classified &&
          typeof classified === "object"
        ) {
          var classifiedPath = uniquePath([
            normalizeDrugClassifierPrimary(classified.primary),
            classified.secondary,
            classified.tertiary,
            classified.fourth
          ]);

          if (
            classifiedPath.length &&
            norm(classifiedPath[0]) !== norm("غير مصنف")
          ) {
            return classifiedPath;
          }
        }
      } catch (classificationError) {
        console.warn(
          "تعذر تطبيق المصنف للقسم:",
          store,
          classificationError
        );
      }
    }

    if (genericTaxonomies()[store]) {
      if (store === "tests") {
        return normalizePathParts(
          distributeOtherTests(record)
        );
      }

      return genericFallbackFor(store);
    }

    return [];
  }

  function isUnclassified(record, storeName) {
    return getClassificationPath(record, storeName).length === 0;
  }

  /* =========================================================
     PUBLIC API - التصنيف فقط
  ========================================================= */

  // نقطة الربط الرسمية: renderer لا يستبدل هذا المحرك، بل يستهلكه.
  App.__classificationEngineGetPath = getClassificationPath;
  App.getStoreClassificationPath = getClassificationPath;
  App.isStoreRecordUnclassified = isUnclassified;
  App.getDrugV2PathFor = getDrugV2PathFor;
  App.getClassificationPathForStore = getClassificationPath;

  if (
    typeof module !== "undefined" &&
    module &&
    module.exports
  ) {
    module.exports = App;
  }

})();
