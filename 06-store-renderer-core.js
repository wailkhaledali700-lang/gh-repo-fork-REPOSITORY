/* =========================================================
   06-store-renderer-core.js — V17.7.5-stable (منطق العرض فقط)
   بدون بيانات وبدون CSS وبدون محسّن التفاصيل
   البيانات في: 02-store-data-classification-maps.js + 02 + 03 + 04
   محسّن التفاصيل في: 07-store-detail-enhancer.js
   يجب تحميل الملفات قبله بالترتيب:
   store-styles.css → 01 → 02b → 02c → 03 → 04 → هذا الملف
   ========================================================= */

var G = typeof globalThis !== "undefined"
  ? globalThis
  : (typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : {}));

G.App = G.App || {};

(() => {
  "use strict";

  const App = G.App;
  const U = App.utils;
  // state.js يحافظ على هوية هذا الكائن؛ ننشئه فقط إذا لم يُنشأ بعد.
  const S = App.state || (App.state = {});

  const esc = U.esc;
  const norm = U.norm;
  const label = U.label;
  const firstValue = U.firstValue;
  const recordTitle = U.recordTitle;
  const recordSubtitle = U.recordSubtitle;
  const stableId = U.stableId;

  const _doc = typeof document !== "undefined" ? document : null;
  const _hist = typeof history !== "undefined" ? history : null;

  const VERSION = "17.7.5-stable";
  const PAGE_SIZE = 30;
  const MAX_DEPTH = 5;
  const MAX_SEARCH_DEPTH = 5;
  const StoreShared = App.StoreShared || {};

  /* ---------- قراءة كسولة للبيانات: لا تُلتقط وقت التحميل ---------- */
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
  const normalizeStoreName = StoreShared.normalizeStoreName || function (name) { return name; };
  const isOrganStore = StoreShared.isOrganStore || function () { return false; };

  const STORES = {
    drugs: { title: "الأدوية والمستحضرات", icon: "💊", primary: ["category"], secondary: ["mainGroup", "mainGroupAr", "subcategory", "subCategory", "subCategoryName"], tertiary: ["subgroup", "subgroupName", "detail", "pharmacologicalClass", "drugClass", "therapeuticClass", "chemicalClass", "mechanismClass"] },
    diseases: { title: "الأمراض والتشخيصات", icon: "🧬", primary: ["bodySystem", "system", "category", "specialty"], secondary: ["subcategory", "subCategory", "diseaseGroup", "classification"], tertiary: ["subgroup", "subClassification"] },
    symptoms: { title: "الأعراض والعلامات", icon: "🩺", primary: ["bodySystem", "system", "category"], secondary: ["subcategory", "symptomType", "type"], tertiary: ["subgroup"] },
    tests: { title: "الفحوصات المخبرية", icon: "🧪", primary: ["category", "testCategory", "specimen"], secondary: ["subcategory", "testType", "type"], tertiary: ["subgroup"] },
    imaging: { title: "الأشعة والتصوير الطبي", icon: "🩻", primary: ["category", "modality", "bodyRegion"], secondary: ["subcategory", "bodyRegion", "type"], tertiary: ["subgroup"] },
    procedures: { title: "الإجراءات الطبية", icon: "🛠️", primary: ["category", "procedureType", "specialty"], secondary: ["subcategory", "procedureGroup", "type"], tertiary: ["subgroup"] },
    drugInteractions: { title: "التداخلات الدوائية", icon: "⚠️", primary: ["category", "interactionType", "severity"], secondary: ["subcategory", "mechanism"], tertiary: ["subgroup"] },
    redFlags: { title: "العلامات الخطرة", icon: "🚨", primary: ["category", "urgency", "severity"], secondary: ["subcategory", "bodySystem", "type"], tertiary: ["subgroup"] },
    rules: { title: "القواعد الإرشادية", icon: "📋", primary: ["category", "specialty"], secondary: ["subcategory", "ruleType", "type"], tertiary: ["subgroup"] },
    sources: { title: "المراجع والمصادر", icon: "📚", primary: ["category", "sourceType"], secondary: ["subcategory", "publisher", "type"], tertiary: ["subgroup"] },
    specialties: { title: "التخصصات الطبية", icon: "🏥", primary: ["parentSpecialty", "category"], secondary: ["subcategory", "subSpecialty", "type"], tertiary: ["subgroup"] },
    clinicalCases: { title: "الحالات السريرية", icon: "📁", primary: ["category", "specialty", "diagnosis"], secondary: ["subcategory", "caseType", "type"], tertiary: ["subgroup"] },
    bookmarks: { title: "المفضلة", icon: "🔖", primary: ["category"], secondary: ["subcategory", "type"], tertiary: ["subgroup"] }
  };

  /* =========================================================
     1. CORE UTILITIES
  ========================================================= */
  function storeInfo(name) {
    const n = normalizeStoreName(name);
    var configuredStores = App.StoreConfig && App.StoreConfig.STORES;
    if (configuredStores && configuredStores[n]) return configuredStores[n];
    return STORES[n] || { title: name || "القسم", icon: "📁", primary: ["category", "classification", "type"], secondary: ["subcategory", "subCategory", "subgroup"], tertiary: [] };
  }

  const uniquePath = StoreShared.uniquePath || function (parts) { return parts || []; };

  /* =========================================================
     2. PACKAGE INTEGRATION
  ========================================================= */
  function getPackageRecords(storeName) {
    const store = normalizeStoreName(storeName);
    const catalog = G.MedicalPackageCatalog;
    if (catalog && typeof catalog === "object") {
      // package-loader يطبّع packageType إلى lowercase، بينما واجهة المتجر
      // تستخدم أسماء camelCase لبعض الأقسام (redFlags / drugInteractions).
      // جرّب الاسم القياسي والاسم الأصلي والنسخة الصغيرة قبل اعتبار القسم فارغاً.
      const candidates = [store, storeName, String(store || "").toLowerCase()];
      if (store === "redFlags") candidates.push("redflags", "red_flags");
      if (store === "drugInteractions") candidates.push("druginteractions", "drug_interactions");
      let entry = null;
      for (const key of candidates) {
        if (catalog[key] !== undefined) {
          entry = catalog[key];
          if (Array.isArray(entry) && entry.length) return entry;
          if (entry && Array.isArray(entry.records) && entry.records.length) return entry.records;
        }
      }
    }
    try {
      var taxMap = null;
      if (store === "diseases") taxMap = G._taxonomyMap || G.DISEASE_TAXONOMY;
      if (store === "drugs") taxMap = G._drugsTaxonomyMap || G.DRUGS_TAXONOMY;
      if (taxMap && typeof taxMap === "object") {
        var out = [];
        Object.keys(taxMap).forEach(function (id) {
          var t = taxMap[id];
          if (!t) return;
          if (typeof t === "string") out.push({ id: id, nameAr: t, name: t });
          else out.push(Object.assign({ id: id }, t));
        });
        if (out.length) return out;
      }
    } catch (e) {}
    return [];
  }

  function mergeRecords(databaseRecords, packageRecords) {
    const database = Array.isArray(databaseRecords) ? databaseRecords : [];
    const packages = Array.isArray(packageRecords) ? packageRecords : [];
    const result = [];
    const seenIds = new Set();
    const seenObjects = new WeakSet();
    function mergeDuplicate(target, source) {
      if (!target || !source || target === source) return;
      Object.keys(source).forEach(key => {
        if (key === "_sourceVariants" || key === "_mergeConflicts") return;
        const incoming = source[key];
        const current = target[key];
        if (current == null || current === "" || (Array.isArray(current) && !current.length)) {
          target[key] = incoming;
          return;
        }
        if (incoming == null || incoming === "" || (Array.isArray(incoming) && !incoming.length)) return;
        const same = (() => {
          try { return JSON.stringify(current) === JSON.stringify(incoming); } catch (e) { return current === incoming; }
        })();
        if (same) return;
        target._mergeConflicts = target._mergeConflicts || {};
        target._mergeConflicts[key] = target._mergeConflicts[key] || [];
        const values = target._mergeConflicts[key];
        [current, incoming].forEach(value => {
          const exists = values.some(item => {
            try { return JSON.stringify(item) === JSON.stringify(value); } catch (e) { return item === value; }
          });
          if (!exists) values.push(value);
        });
      });
      target._sourceVariants = (target._sourceVariants || 1) + 1;
    }
    function add(record) {
      if (!record || typeof record !== "object" || Array.isArray(record)) return;
      if (seenObjects.has(record)) return;
      const id = stableId(record);
      seenObjects.add(record);
      if (id && seenIds.has(id)) {
        const existing = result.find(item => stableId(item) === id);
        mergeDuplicate(existing, record);
        return;
      }
      if (id) seenIds.add(id);
      result.push(record);
    }
    packages.forEach(add);
    database.forEach(add);
    return result;
  }

  /* =========================================================
     3. SEARCH INDEX
  ========================================================= */
  const SEARCH_SKIP = /^(image|imageurl|photo|blob|binary|filedata|base64|password|token|_id|createdat|updatedat)$/i;

  function extractText(value, depth = 0, seen = new WeakSet()) {
    if (depth > MAX_SEARCH_DEPTH || value == null) return [];
    if (["string", "number", "boolean"].includes(typeof value)) return [String(value)];
    if (typeof value !== "object" || seen.has(value)) return [];
    seen.add(value);
    const output = [];
    if (Array.isArray(value)) {
      value.forEach(item => { output.push(...extractText(item, depth + 1, seen)); });
    } else {
      Object.entries(value).forEach(([key, item]) => {
        if (!SEARCH_SKIP.test(key)) output.push(...extractText(item, depth + 1, seen));
      });
    }
    return output;
  }

  function recordText(record) {
    if (record && typeof record === "object" && searchCache.has(record)) return searchCache.get(record);
    const text = norm(extractText(record).join(" "));
    if (record && typeof record === "object") searchCache.set(record, text);
    return text;
  }

  let renderToken = 0;
  const searchCache = new WeakMap();

  /* =========================================================
     4. CLASSIFICATION — يستخدم الخرائط من ملف البيانات فقط
  ========================================================= */
  function organPathFor(record, storeName) {
    const maps = CMaps();
    const ORGAN_ENGLISH_MAP = maps.ORGAN_ENGLISH_MAP || {};
    const ARABIC_MERGE_ALL = maps.ARABIC_MERGE_ALL || {};
    var catRaw = "";
    try { catRaw = String(record && (record.category || record.bodySystem || "") || "").trim(); } catch (e) {}
    var catLow = catRaw.toLowerCase();
    if (catLow && ORGAN_ENGLISH_MAP[catLow]) return [ORGAN_ENGLISH_MAP[catLow]];
    if (catRaw && ARABIC_MERGE_ALL[catRaw]) return [ARABIC_MERGE_ALL[catRaw]];
    if (catRaw && ARABIC_MERGE_ALL[catRaw] === null) return [];
    return [];
  }

  function testsPathFor(record) {
    const maps = CMaps();
    const TESTS_PACKAGE_MAP = maps.TESTS_PACKAGE_MAP || [];
    const TESTS_ENGLISH_MAP = maps.TESTS_ENGLISH_MAP || {};
    const TESTS_ARABIC_MERGE = maps.TESTS_ARABIC_MERGE || {};
    var pkg = "";
    try { pkg = String(record && (record._packagePath || record._packageId || "") || "").toLowerCase(); } catch (e) {}
    for (var i = 0; i < TESTS_PACKAGE_MAP.length; i++) {
      if (pkg.indexOf(TESTS_PACKAGE_MAP[i][0]) !== -1) return [TESTS_PACKAGE_MAP[i][1], TESTS_PACKAGE_MAP[i][2]];
    }
    var cat = "";
    try { cat = String(record && (record.category || record.testCategory || record.bodySystem || "") || "").toLowerCase().trim(); } catch (e) {}
    if (cat && TESTS_ENGLISH_MAP[cat]) return TESTS_ENGLISH_MAP[cat];
    var catAr = "";
    try { catAr = String(record && (record.category || "") || "").trim(); } catch (e) {}
    if (catAr && TESTS_ARABIC_MERGE[catAr]) return TESTS_ARABIC_MERGE[catAr];
    if (catAr && Object.prototype.hasOwnProperty.call(TESTS_ARABIC_MERGE, catAr) && TESTS_ARABIC_MERGE[catAr] === null) return [];
    return [];
  }

  function genericTaxonomyPathFor(record, storeName) {
    var tax = genericTaxonomies()[normalizeStoreName(storeName)];
    if (!tax) return [];
    var text = "";
    try {
      var parts = [];
      var fields = ["name", "title", "nameAr", "arabicName", "category", "bodySystem", "system", "specimen", "testCategory", "modality", "symptomType", "procedureType", "description", "summary"];
      for (var i = 0; i < fields.length; i++) {
        var v = record && record[fields[i]];
        if (typeof v === "string" && v) parts.push(v);
      }
      for (var k in record) {
        if (typeof record[k] === "string" && record[k].length < 120) parts.push(record[k]);
      }
      text = norm(parts.join(" "));
    } catch (e) { text = ""; }
    if (!text) return [];
    for (var s = 0; s < tax.length; s++) {
      var sys = tax[s];
      var subs = sys.subcategories || [];
      for (var j = 0; j < subs.length; j++) {
        var subName = subs[j].name_ar || "";
        var subNorm = norm(subName);
        if (!subNorm) continue;
        var words = subNorm.split(" ").filter(function(w){ return w.length > 2; });
        var hits = 0;
        for (var w = 0; w < words.length; w++) { if (text.indexOf(words[w]) !== -1) hits++; }
        if (words.length && hits >= Math.min(2, words.length)) return [sys.name_ar, subName];
        if (subNorm.length > 4 && text.indexOf(subNorm) !== -1) return [sys.name_ar, subName];
      }
    }
    for (var s2 = 0; s2 < tax.length; s2++) {
      var sys2 = tax[s2];
      var sysNorm = norm(sys2.name_ar || "");
      var sysWords = sysNorm.split(" ").filter(function(w){ return w.length > 2; });
      for (var w2 = 0; w2 < sysWords.length; w2++) {
        if (text.indexOf(sysWords[w2]) !== -1) {
          var firstSub = (sys2.subcategories && sys2.subcategories[0]) ? sys2.subcategories[0].name_ar : "عامة";
          return [sys2.name_ar, firstSub];
        }
      }
    }
    return [];
  }

  function getDrugsTaxonomyEntry(record) {
    if (!record || typeof record !== "object") return null;
    var id = stableId(record);
    if (!id) return null;
    try { if (G._drugsTaxonomyMap && G._drugsTaxonomyMap[id]) return G._drugsTaxonomyMap[id]; } catch (e) {}
    return null;
  }

  function normalizeDrugSystemName(name) {
    const maps = CMaps();
    const DRUG_SYSTEM_NORMALIZE = maps.DRUG_SYSTEM_NORMALIZE || {};
    var n = label(name);
    if (!n) return "";
    if (DRUG_SYSTEM_NORMALIZE[n]) return DRUG_SYSTEM_NORMALIZE[n];
    // عناوين ملفات التصنيف الدوائي تأتي بصيغ كثيرة؛ نوحّد المستوى
    // الرئيسي فقط، ونبقي التصنيف الفرعي وبيانات السجل كما هي.
    var low = n.toLowerCase();
    if (/قلب|أوعية|ضغط|cardio|vascular|arrhythm/.test(low)) return "القلب والأوعية";
    // يجب فحص «التنفسي» قبل «النفسي»؛ كلمة «نفس» جزء من «تنفسي».
    if (/تنفس|رئة|أنف|أذن|حنجرة|ربو|قصب|respirat|pulmon|ent/.test(low)) return "الجهاز التنفسي والأنف والأذن";
    if (/عصبي|أعصاب|نفسي|زهايمر|صرع|صداع|migraine|neurolog|psychiatr/.test(low)) return "الجهاز العصبي والنفسي";
    if (/هضم|كبد|معدة|أمعاء|بنكرياس|gastro|liver/.test(low)) return "الجهاز الهضمي والكبد";
    if (/كل[ىي]|مسالك|بروستاتا|مثانة|بول|renal|urolog/.test(low)) return "الكلى والمسالك البولية";
    if (/غدد|هرمون|سكري|تمثيل غذائي|انسولين|diabet|endocr|hormon/.test(low)) return "الغدد والهرمونات";
    if (/دم|تخثر|نزيف|هيموفيليا|صفائح|coag|hemat/.test(low)) return "الدم والتخثر";
    if (/جلد|جلدية|حب الشباب|قشرة|تعرق|dermat/.test(low)) return "الجلد";
    if (/عين|عيون|قزحية|ophthalm/.test(low)) return "العيون";
    if (/عدوى|مضاد حيوي|بنسلين|فطريات|فيروس|طفيليات|سل|ملاريا|مطهر|infection|antibiotic|antiviral/.test(low)) return "العدوى ومضادات الميكروبات";
    if (/أورام|سرطان|oncolog/.test(low)) return "الأورام";
    if (/مناعة|بيولوج|تصلب.*متعدد|وذمة.*وعائية|immun|biologic/.test(low)) return "المناعة والأمراض النادرة";
    if (/نادرة|وهن.*عضلي|انثناء.*قضيب|rare disease|myasthen/.test(low)) return "المناعة والأمراض النادرة";
    if (/نساء|توليد|حمل|ولادة|رحم|مهبل|menopause|obstetric|gynec/.test(low)) return "النساء والتوليد";
    if (/ضعف.*جنسي|سن اليأس|كبت.*حليب|جفاف.*(مهبل|فم)|sexual dysfunction/.test(low)) return "الصحة الجنسية والهرمونية";
    if (/ألم|مسكن|التهاب|مفاصل|عضلات|روماتيزم|analges|pain|inflamm/.test(low)) return "الألم والالتهاب";
    if (/تخدير|طوارئ|عناية مركزة|سموم|ترياق|anesth|emergency|critical/.test(low)) return "التخدير والطوارئ";
    if (/حاميات الغشاء المخاطي|محاليل العناية المركزة|gastroprotect/.test(low)) return "الجهاز الهضمي والكبد";
    if (/فيتامين|مكمل|معادن|تغذية|بروبيوتيك|vitamin|supplement/.test(low)) return "الفيتامينات والمكملات";
    if (/أطفال|حديثي الولادة|pediatric|neonat/.test(low)) return "طب الأطفال";
    if (/لقاح|vaccin/.test(low)) return "اللقاحات";
    if (/كورتيزون|مقشعات|زانثين|موسع شعب|مضادات الحساسية|مضادات اللوكوترين|مضادات الكولين/.test(low)) return "الجهاز التنفسي والحساسية";
    if (/مطهر|معقم|مضادات حيوية موضعية/.test(low)) return "العدوى ومضادات الميكروبات";
    if (/مثبتات المزاج|مضادات التشنج|الدوار|إقلاع تدخين|mood stabilizer|vertigo/.test(low)) return "الجهاز العصبي والنفسي";
    if (/مثبطات الكالسينيورين/.test(low)) return "الجلد";
    if (/محللات الخثرات|thrombolytic/.test(low)) return "الدم والتخثر";
    if (/مضادات هيستامين|antihistamine/.test(low)) return "الجهاز التنفسي والحساسية";
    return n;
  }

  // اسم المجموعة المعروض فقط؛ لا يغيّر subcategory أو pharmacologicalClass
  // داخل السجل. الهدف منع عشرات البطاقات المتقاربة من الظهور كمجموعات مستقلة.
  function normalizeDrugDisplaySubgroup(system, subgroup) {
    var sys = label(system), sub = label(subgroup);
    if (!sub) return "";
    var low = sub.toLowerCase();
    /* ===== v13.9: تصنيف أدوية النساء والتوليد =====
       كان النظام يحوي 30 دواءً موزّعة على 19 مجموعة نصية دقيقة، أكبرها 4 أدوية،
       فتُدمج 23 منها (77%) في «مجموعات أخرى» عبر normalizeDrugTree.
       هنا نُعيد تجميعها في سبع مجموعات علاجية مفهومة، كلها ≥3 أدوية،
       مع تصحيح تسرّب البروستاجلاندينات (ميزوبروستول/دينوبروستون) إلى «أدوية الجلوكوما».
       الترتيب من الأخص إلى الأعم مهم: مثبطات الطلق قبل محرضات المخاض
       (لأن «أتوسيبان» يحمل كلمة «أوكسيتوسين»)، وبطانة الرحم قبل الهرمونات
       (لأن «دينوجست» بروجستين). لا يُغيَّر أي سجل طبي — عرض فقط. */
    if (sys === "النساء والتوليد") {
      if (/أتوسيبان|atosiban|مضاد أوكسيتوسين|مثبط.*الطلق|توقيف.*الطلق|إرجاج|eclampsia|كبريتات المغنيسيوم|magnesium sulfate|مضاد.*اختلاج/.test(low)) {
        return "مثبطات الطلق وأدوية تسمم الحمل";
      }
      if (/بطانة الرحم|endometri|gnrh|lhrh|ليوبروليد|leuprolide|جوسيريلين|goserelin|إيلاجوليكس|elagolix|دينوجست|dienogest|أورام ليفية|fibroid/.test(low)) {
        return "أدوية بطانة الرحم المهاجرة والأورام الليفية";
      }
      if (/أوكسيتوسين|oxytocin|ميزوبروستول|misoprostol|دينوبروستون|dinoprostone|كربوبروست|carboprost|إرغوميترين|ergometrine|إرغونوفين|ergonovine|كاربيتوسين|carbetocin|مقوّ?ي رحم|بروستاجلاندين|prostaglandin|أوكتابيبتيد|octapeptide|تحريض المخاض|محفز.*الطلق/.test(low)) {
        return "محرضات المخاض ومقويات الرحم";
      }
      if (/استروجين|إستروجين|estrogen|بروجست|progest|تستوستيرون|testosterone|tibolone|تيبولون|serm|أوسبيميفين|ospemifene|سن اليأس|menopause|هرمون أنثوي|جفاف.*مهبل|ضمور.*مهبل|vaginal atrophy/.test(low)) {
        return "الهرمونات الأنثوية والعلاج التعويضي";
      }
      if (/مهبل|vaginal|مضاد حيوي مهبلي|مطهّ?ر|معقّ?م|نيتروإيميدازول|nitroimidazole|لينكوزاميد|lincosamide|بوريك|boric|فطري|التهاب المهبل/.test(low)) {
        return "مضادات الميكروبات والالتهابات المهبلية";
      }
      if (/حمل|prenatal|قبل الولادة|جنين|fetal|بيتاميثازون|betamethasone|كورتيزون|سيرفكتانت|surfactant|كافيين|caffeine|حديثي الولادة|neonat|غلوبولين|immunoglobulin|anti-?d|مضاد d|ivig|مناعي/.test(low)) {
        return "أدوية الحمل والجنين وحديثي الولادة";
      }
      if (/كبت.*الحليب|lactation|cabergoline|كابرجولين|نفاس|postpartum|انتفاخ|flatulen|simethicone|سيميثيكون|نزيف|tranexamic|ترانيكساميك|انحلال الفيبرين|fibrinolys|دورة شهرية|menorrhagia/.test(low)) {
        return "أدوية النفاس والرضاعة والنزيف";
      }
      return "أدوية النساء والتوليد";
    }
    // قواعد خاصة بالتفاصيل الدوائية التي كانت تظهر كفروع مستقلة داخل القلب.
    // هذه أسماء آليات/فئات كيميائية وليست مجموعات علاجية رئيسية.
    if (sys === "القلب والأوعية") {
      if (/موسع.*شعب|bronchodilator|الجهاز التنفسي|ربو|قصبي/.test(low)) return "موسعات الشعب والجهاز التنفسي";
      if (/تخدير|مخدر|مرخ.*عضلات|anesth|neuromuscular/.test(low)) return "أدوية التخدير ومرخيات العضلات";
      if (/ضغط|أنجيوتنسين|angiotensin|at1|ace|dihydropyridine|non-dhp|ثنائي هيدروبيريدين|ألفا-1|alpha-1|ألفا-2|alpha-2|بيتا-1|beta-1|مدرات|diuretic|نيبريليسين|neprilysin|if في|غوانيلات|guanylate/.test(low)) return "أدوية ارتفاع ضغط الدم";
      if (/بروستاسيكلين|prostacyclin|إندوثيلين|endothelin|ضغط الشريان الرئوي|pulmonary hypertension/.test(low)) return "علاجات ارتفاع ضغط الشريان الرئوي";
      if (/جليكوسيد|مقوي.*قلب|digoxin|cardiac glycoside|فشل القلب/.test(low)) return "أدوية الذبحة وفشل القلب";
    }
    // تجميع علاجي موحّد: التفاصيل الدوائية تبقى في السجل، لكنها لا تظهر
    // كمجموعات رئيسية متجاورة داخل الشجرة.
    if (/اكتئاب|ssri|snri|ndri|maoi|\bmao\b|مثبط.*mao|مثبط.*أحادي الأمين|مثبط إعادة امتصاص/.test(low)) return "مضادات الاكتئاب";
    if (/ذهان|antipsychotic/.test(low)) return "مضادات الذهان";
    if (/صرع|اختلاج|antiepileptic|anticonvuls/.test(low)) return "مضادات الصرع";
    if (/باركنسون|parkinson/.test(low)) return "أدوية باركنسون";
    if (/خرف|زهايمر|alzheimer|dementia/.test(low)) return "أدوية الخرف والزهايمر";
    if (/صداع|شقيقة|migraine|cgrp/.test(low)) return "أدوية الصداع النصفي";
    if (/قلق|بنزوديازيبين|benzodiazepine|منوم|نوم|مهدئ|anxiolytic|sedative/.test(low)) return "أدوية القلق والمنومات";
    if (/اضطراب نقص الانتباه|adhd|منبه.*جهاز عصبي|methylphenidate|منشط.*مركزي/.test(low)) return "منشطات واضطراب نقص الانتباه";
    if (/إدمان|نيكوتين|كحول|smoking cessation|addiction/.test(low)) return "أدوية الإدمان والإقلاع عن التدخين";
    if (/تصلب متعدد|multiple sclerosis|s1p|dhodh/.test(low)) return "أدوية التصلب المتعدد";
    if (/تصلب جانبي|als|جلوتامات|حامي عصبي|riluzole|مضاد أكسدة عصبي/.test(low)) return "أدوية التصلب الجانبي الضموري";
    if (/vmat2|خلل الحركة|اضطرابات الحركة/.test(low)) return "أدوية اضطرابات الحركة";
    if (/مثبت مزاج|mood stabilizer/.test(low)) return "مثبتات المزاج";
    if (/جابابنتين|gabapentin|بريجابالين|pregabalin/.test(low)) return "أدوية الألم العصبي ومضادات الصرع";
    if (/معدل عصبي عضلي|وهن عضلي|myasthenia|acetylcholine/.test(low)) return "أدوية الوهن العضلي";
    if (/ناهض.*5-ht1b|ناهض.*5-ht1d|مستقبلات السيروتونين.*5-ht1b|مضاد cgrp/.test(low)) return "أدوية الصداع النصفي";
    if (/مثبط مضخة البروتون|proton pump|حاصر h2|مضاد حموضة|حموضة|قرحة/.test(low)) return "أدوية الحموضة والقرحة";
    if (/مضاد تشنج.*كولين/.test(low)) return "أدوية الأمعاء والقيء";
    if (/إسهال|إمساك|ملين|أمعاء|قولون|مضاد قيء|antiemetic|laxative|antidiarr/.test(low)) return "أدوية الأمعاء والقيء";
    if (/حمض صفراوي|كبد|مرارة|liver|bile|يوريا|hepatic/.test(low)) return "أدوية الكبد والمرارة";
    if (/بنكرياس|إنزيمات بنكرياسية|pancreatic/.test(low)) return "أدوية البنكرياس";
    if (/ضغط الدم|حاصر مستقبلات at1|مثبط ace|حاصر بيتا|حاصر قنوات الكالسيوم|خافض ضغط|antihypertensive/.test(low)) return "أدوية ارتفاع ضغط الدم";
    if (/اضطراب نظم|antiarrhyth|مضاد نظم/.test(low)) return "أدوية اضطراب نظم القلب";
    if (/كوليسترول|ستاتين|hmg-coa|lipid/.test(low)) return "أدوية خفض الدهون";
    if (/ذبحة|نترات|فشل القلب|angina|heart failure/.test(low)) return "أدوية الذبحة وفشل القلب";
    if (/مضاد تخثر|مضاد صفائح|عامل xa|ثرومبين|p2y12|heparin|anticoagul|antiplatelet/.test(low)) return "مضادات التخثر والصفائح";
    if (/سكري|أنسولين|sglt2|dpp-4|glp-1|بيجوانيد|سلفونيل يوريا|insulin|diabet/.test(low)) return "أدوية السكري";
    if (/غدة درقية|thyroid|هرمون النمو|growth hormone/.test(low)) return "أدوية الغدة الدرقية والهرمونات";
    if (/إستروجين|بروجستين|بروجستيرون|منع حمل|gnrh|خصوبة|هرمون جنسي/.test(low)) return "الهرمونات الجنسية والخصوبة";
    if (/سيفالوسبورين|بنسلين|ماكروليد|فلوروكينولون|تتراسيكلين|كاربابينيم|أمينوغليكوزيد|مضاد جراثيم|antibiotic/.test(low)) return "المضادات الحيوية";
    if (/فطر|فطريات|آزول|أليل أمين|بولي إيني|antifungal|fungal/.test(low)) return "مضادات الفطريات";
    if (/فيروس|antiviral|فيروسات/.test(low)) return "مضادات الفيروسات";
    if (/طفيلي|طفيليات|ديدان|ملاريا|سل|parasite|malaria|tuberculosis/.test(low)) return "مضادات الطفيليات والسل والملاريا";
    if (/كورتيزون|كورتيكوستيرويد|corticosteroid/.test(low)) return "الكورتيكوستيرويدات";
    if (/ريتينويد|حب الشباب|صدفية|مثبط مناعي|مثبط jak|dermat/.test(low)) return "أدوية الجلد";
    if (/زرق|ضغط العين|glaucoma|الكربونيك أنهيدريز|موسع الحدقة/.test(low)) return "أدوية ضغط العين والحدقة";
    if (/مضاد حساسية|هيستامين|مثبت الخلايا البدينة|allerg/.test(low)) return "أدوية الحساسية";
    if (/مضاد أورام|سرطان|كيميائي|كيناز|antineoplastic|oncolog/.test(low)) return "مضادات الأورام";
    if (/مرخي عضلات|مضاد التهاب|مسكن|نسايد|coх|cox-2|nsaid/.test(low)) return "المسكنات ومضادات الالتهاب";
    if (/بيسفوسفونات|هشاشة|عظم|osteoporosis|bisphosphonate/.test(low)) return "أدوية هشاشة العظام";
    if (/روماتيزم|التهاب مفاصل|tnf|interleukin|dmard|روماتويد/.test(low)) return "أدوية الروماتيزم والمناعة";
    if (/فيتامين|معدن|مكمل|حديد|زنك|كالسيوم|مغنيسيوم|vitamin|supplement/.test(low)) return "الفيتامينات والمكملات";
    if (/مخدر|تخدير|باربيتورات|مرخيات الوصل العصبي|anesth/.test(low)) return "أدوية التخدير ومرخيات العضلات";
    if (sys === "العدوى ومضادات الميكروبات") {
      if (/سل|ملاريا|tuberculosis|malaria/.test(low)) return "مضادات السل والملاريا";
      if (/فيروس|فيروسات|antiviral|virus/.test(low)) return "مضادات فيروسات";
      if (/طفيلي|طفيليات|ديدان|ليشمانيا|جرب|مبيد|حشرات|nitroimidazole|parasite|antiparasitic/.test(low)) return "مضادات طفيليات";
      if (/فطر|فطريات|آزول|أليل أمين|بولي إيني|antifungal|fungal/.test(low)) return "مضادات فطريات";
      if (/مطهر|معقم|antiseptic|disinfect/.test(low)) return "المطهرات";
      if (/حيوي|بنسلين|سيفالوسبورين|فلوروكينولون|ماكروليد|تتراسيكلين|أمينوغليكوزيد|كاربابينيم|مضاد جراثيم|antibiotic/.test(low)) return "مضادات حيوية";
    }
    if (/اكتئاب|antidepress/.test(low)) return "مضادات الاكتئاب";
    if (/ذهان|antipsychotic/.test(low)) return "مضادات الذهان";
    if (/صرع|اختلاج|antiepileptic|anticonvuls/.test(low)) return "مضادات الصرع";
    if (/باركنسون|parkinson/.test(low)) return "أدوية باركنسون";
    if (/بنزوديازيبين|benzodiazepine/.test(low)) return "البنزوديازيبينات";
    if (/صداع|شقيقة|migraine/.test(low)) return "أدوية الصداع النصفي";
    if (/ربو|شعب|قصبي|موسع|respirat|bronchodilator/.test(low)) return "موسعات الشعب والجهاز التنفسي";
    if (/كورتيزون|كورتيكوستيرويد|corticosteroid/.test(low)) return "الكورتيكوستيرويدات";
    if (/مضخة البروتون|حاصر h2|حموضة|مضاد حموضة|acid|proton pump/.test(low)) return "مثبطات وحاصرات حمض المعدة";
    if (/إسهال|إمساك|ملين|أمعاء|قولون|antidiarr|laxative/.test(low)) return "أدوية الأمعاء";
    if (/قيء|مضاد قيء|antiemetic/.test(low)) return "مضادات القيء";
    if (/تخثر|مضاد تخثر|صفائح|anticoagul|antiplatelet/.test(low)) return "مضادات التخثر والصفائح";
    if (/سكري|أنسولين|diabet|insulin/.test(low)) return "أدوية السكري";
    return sub;
  }

  // تصحيح الجهاز الرئيسي لبعض السجلات التي تحمل جهازاً عاماً غير مناسب
  // في المصدر، مع الإبقاء على السجل نفسه وعدم نقله بين حزم البيانات.
  function normalizeDrugDisplaySystem(system, subgroup) {
    var sys = label(system), sub = label(subgroup), low = sub.toLowerCase();
    if (/الجهاز العصبي|عصبي|نفسي/.test(sys) && !/تنفس|رئة|أنف|أذن/.test(sys)) {
      if (/أمعاء|قولون|إسهال|إمساك|حموضة|قيء|مضاد تشنج.*كولين/.test(low)) return "الجهاز الهضمي والكبد";
      if (/حساسية|هيستامين|مضاد الحساسية/.test(low)) return "الجهاز التنفسي والأنف والأذن";
      if (/فيتامين|مكمل|معدن|حديد|كالسيوم|مغنيسيوم/.test(low)) return "الفيتامينات والمكملات";
      if (/مسكن|ألم|التهاب|nsaid|coх|مضاد التهاب/.test(low)) return "الألم والالتهاب";
    }
    // لا نسمح بتسرب أدوية التنفس أو التخدير إلى القلب بسبب category قديم.
    if (sys === "القلب والأوعية") {
      if (/موسع.*شعب|bronchodilator|الجهاز التنفسي|ربو|قصبي/.test(low)) return "الجهاز التنفسي والأنف والأذن";
      if (/تخدير|مخدر|مرخ.*عضلات|anesth|neuromuscular/.test(low)) return "التخدير والطوارئ";
    }
    return sys;
  }

  /* =========================================================
     v17.8 — تطبيع التصنيف الفرعي للأدوية (عرض فقط)
     المشكلة: المصدر يضع مئات الأدوية في حاويات عامة اسمها مطابق
     لاسم النظام أو حاويات مثل «أدوية الأمراض النادرة»، فيظهر
     قسم كامل بمستوى ثانٍ واحد بلا معنى.
     الحل: عند اكتشاف حاوية عامة، نستخرج التصنيف الدوائي الدقيق
     من subgroup/detail/pharmacologicalClass ونمرّره على قواعد
     التطبيع الموجودة. لا يُعدَّل أي سجل في المصدر.
  ========================================================= */
  var GENERIC_DRUG_GROUPS = [
    "ادويه الامراض النادره", "الامراض النادره", "ادويه اخري", "اخري",
    "غير مصنف", "متنوعه", "ادويه متنوعه", "تصنيف عام", "عام",
    // حاويات «مؤشر علاجي» عامة تبتلع أغلب أدوية النظام:
    "ادويه ارتفاع ضغط الدم", "ادويه الكبد والمراره", "ادويه القلب والاوعيه",
    "ادويه الجهاز التنفسي", "ادويه الجهاز الهضمي"
  ];

  // مفتاح مقارنة متسامح: يتجاهل ة/ه و ي/ى والمسافات، لأن norm لا يوحّدها.
  function drugGroupKey(value) {
    return norm(value).replace(/[هي\s\u0640]/g, "");
  }

  function isGenericDrugGroup(systemName, groupName) {
    var sys = norm(systemName), grp = norm(groupName);
    if (!grp) return true;
    if (GENERIC_DRUG_GROUPS.indexOf(grp) !== -1) return true;
    if (!sys) return false;
    var sysKey = drugGroupKey(sys), grpKey = drugGroupKey(grp);
    if (!sysKey || !grpKey) return false;
    // حاوية عامة = اسم يبدأ بـ«أدوية/الأدوية» ثم يكرّر اسم النظام نفسه،
    // مثل «أدوية الجهاز العصبي والنفسية» داخل «الجهاز العصبي والنفسي».
    var bare = grp.replace(/^(ال)?ادويه\s+/, "");
    var bareKey = drugGroupKey(bare);
    if (bareKey === sysKey) return true;
    if (grpKey === sysKey) return true;
    // «أدوية الجلد» داخل «الجلد» أو «أدوية العيون» داخل «العيون»
    if (/^(ال)?ادويه/.test(grp) && bareKey.indexOf(sysKey) !== -1) return true;
    // تشابه معجمي: «أدوية الجهاز التنفسي والأنف والحلق» داخل «الجهاز التنفسي والأنف والأذن»
    if (tokenOverlap(bare || grp, sys) >= 0.6) return true;
    return false;
  }

  // نسبة تقاطع كلمات الاسمين بعد إزالة «أدوية» وأدوات التعريف
  function tokenOverlap(a, b) {
    function toks(v) {
      return norm(v).replace(/^(ال)?ادويه\s+/, "").split(/[\s\u0640]+/)
        .map(function (w) { return w.replace(/^و/, "").replace(/^ال/, ""); })
        .filter(function (w) { return w.length > 2; });
    }
    var ta = toks(a), tb = toks(b);
    if (!ta.length || !tb.length) return 0;
    var common = 0;
    ta.forEach(function (w) { if (tb.indexOf(w) !== -1) common++; });
    return common / Math.min(ta.length, tb.length);
  }

  // مصادر التصنيف الدقيق داخل السجل، مرتّبة من الأدق إلى الأعم.
  function drugSubgroupCandidates(record, taxEntry) {
    var out = [];
    function push(value) {
      var v = label(value);
      if (v && out.indexOf(v) === -1) out.push(v);
    }
    push(record.subgroup);
    push(record.subGroup);
    push(record.subGroupAr);
    if (taxEntry && typeof taxEntry === "object") {
      push(taxEntry.detail);
      push(taxEntry.subgroup);
      push(taxEntry.pharmacologicalClass);
    }
    push(record.detail);
    push(record.pharmacologicalClass);
    push(record.therapeuticAxis);
    return out;
  }

  /* ---------------------------------------------------------
     قواعد تطبيع موسّعة (v17.8): تغطي العائلات الدوائية التي لم
     تشملها القواعد القديمة (الأورام، الجلد، الكلى، النساء، العيون).
     تُطبَّق فقط على نص التصنيف، ولا تغيّر انتماء أي دواء لنظامه.
  --------------------------------------------------------- */
  /* ---------------------------------------------------------
     جدول العائلات الدوائية المعتمدة للعرض (v17.8)
     [نمط مطابق, التسمية النهائية] — يُطبَّق بالترتيب من الأخص إلى الأعم.
     الغرض: تحويل التصنيفات النصية الحرّة في المصدر (856 تسمية مختلفة)
     إلى عدد محدود من العائلات الدوائية المفهومة للمستخدم.
     لا يغيّر انتماء أي دواء لنظامه، ولا يمسّ أي معلومة طبية.
  --------------------------------------------------------- */
  var DRUG_FAMILY_RULES = [
    /* ===== الأورام والعلاج المناعي ===== */
    [/نقطة تفتيش|checkpoint|pd-?1|pd-?l1|ctla-?4|pembrolizumab|nivolumab/, "العلاج المناعي (مثبطات نقاط التفتيش)"],
    [/جسم مضاد|أجسام مضادة|monoclonal|cd20|cd30|her2|trastuzumab|rituximab|bevacizumab|اقتران|antibody/, "الأجسام المضادة وحيدة النسيلة"],
    [/كيناز|kinase|تيروزين|bcr-abl|imatinib|jak|braf|alk|mtor|مثبط مسار/, "العلاج الموجه ومثبطات الكيناز"],
    [/هرموني|هرمونات جنسية|مضاد استروجين|مضاد أندروجين|gnrh|lhrh|tamoxifen|anastrozole|bicalutamide/, "العلاج الهرموني للأورام"],
    [/أنتيمتابوليت|مضاد أيض|مضاد استقلاب|ميثوتريكسات|فلورويوراسيل|كابيسيتابين|جيمسيتابين|hydroxyurea/, "مضادات الأيض (أنتيمتابوليت)"],
    [/مؤلكلة|مؤلكل|بلاتين|سيسبلاتين|أوكساليبلاتين|سيكلوفوسفاميد|alkylat|platinum/, "العوامل المؤلكلة والبلاتين"],
    [/فينكا|تاكسان|باكليتاكسيل|دوسيتاكسيل|فينبلاستين|etoposide|alkaloid|vinca/, "مضادات الأورام النباتية"],
    [/دعم العلاج الكيميائي|عوامل النمو|g-?csf|فيلجراستيم|إريثروبويتين|دعم/, "دعم العلاج الكيميائي وعوامل النمو"],
    [/توبوإيزوميراز|topoisomerase|camptothecin|إيبودوفيلوتوكسين/, "مثبطات التوبوإيزوميراز"],
    [/بروتيازوم|proteasome/, "مثبطات البروتيازوم"],
    [/egfr|her2|bcl-?2|parp|cdk4|cdk6|mek|braf|alk|bcr-?abl|فارنسيل|farnesyl/, "العلاج الموجه ومثبطات الكيناز"],
    [/أروماتاز|aromatase|أندروجين|اندروجين|استروجين|بروجستيرون|sprm|cyp17/, "العلاج الهرموني للأورام"],
    [/ألكلة|الكلة|alkylat|nitrogen mustard|تريازين|triazene/, "العوامل المؤلكلة والبلاتين"],
    [/تحفيز المستعمرات|colony-?stimulating|g-?csf|gm-?csf|عامل النمو/, "دعم العلاج الكيميائي وعوامل النمو"],
    [/استخلاب|chelator|فولات|folate|واقٍ كبريتي|uroprotect|حامي/, "عوامل داعمة وواقية"],

    [/مضاد استقلاب|انقسام خيطي|مضاد الانقسام|antiproliferat/, "مضادات الاستقلاب"],
    [/مثبط مناعي|مثبط مناعة|immunosuppress|كالسينيورين|كاسينوريورين|calcineurin|تاكروليمس|سيكلوسبورين|سيروليموس|mtor|بيميكروليموس|ميكوفينولات|mycophenolate/, "مثبطات المناعة"],
    [/منشط مناعي|محفز مناعي|immunostim|لقاح|vaccine|غلوبيولين|ivig|إنترلوكين|interleukin/, "المنشطات المناعية واللقاحات"],
    [/مضاد أكسدة|antioxidant/, "مضادات الأكسدة"],

    /* ===== الجلد ===== */
    [/كورتيكوستيرويد|كورتيزون|ستيرويد|glucocorticoid|corticosteroid|بيتاميثازون|كلوبيتاسول|هيدروكورتيزون|بريدنيزون/, "الكورتيكوستيرويدات"],
    [/ريتينويد|retinoid|فيتامين أ|tretinoin|isotretinoin|adapalene/, "الريتينويدات ومشتقات فيتامين أ"],
    [/مثبط jak|jak|tyk2|ruxolitinib|tofacitinib|il-?4|il-?13|dupilumab|كالسينيورين|تاكروليمس|بيميكروليموس|مثبط مناعي|immunosuppress|مضاد تكاثر/, "مثبطات المناعة والأدوية البيولوجية"],
    [/صدفية|psorias|سوريالين|psoralen|قطران|coal tar/, "علاجات الصدفية"],
    [/حبوب الشباب|حب الشباب|acne|كيروليتيك|keratolyt|مقشر|benzoyl|سورالين|ثؤلول|wart|كانثاريدين/, "علاجات حب الشباب والمقشرات"],
    [/مضاد هيستامين|هيستامين|antihistamin|حكة|prurit|حساسية/, "مضادات الحساسية والحكة"],
    [/مرطب|emollient|حاجز|واقي|أكسيد زنك/, "المرطبات وواقيات الجلد"],
    [/فطري|antifungal|سل|ملايرا|طفيلي|parasit|جرب|scabies|مطهر|antiseptic|مضاد حيوي|بكتيري|antibiotic|فيروس|herpes|antiviral|قشرة|seborrh/, "مضادات الميكروبات الموضعية"],
    [/تعرق|hyperhidrosis|فرط التعرق/, "علاجات فرط التعرق"],
    [/تصلب|sclerotherapy|وعائي|vascular|شعيرة/, "علاجات الأوعية الدموية الجلدية"],
    [/تصبغ|pigment|ميلانين|hydroquinone|تيروزيناز|تبييض/, "علاجات التصبغ"],
    [/شعر|hair|minoxidil|فيناسترايد/, "أدوية الشعر"],
    [/زيت|زيوت|طبيعي|عشبي/, "الزيوت والمستحضرات الطبيعية"],

    /* ===== القلب والأوعية ===== */
    [/ستاتين|hmg-?coa|كوليسترول|دهون|ldl|pcsk9|ايزيتيمايب|امتصاص الكوليسترول|fibrat|نياسين/, "أدوية الدهون والكوليسترول"],
    [/نظم|antiarrhythm|قناة if|ايفابريدين|أميودارون|ديجوكسين|جليكوسيدات القلب|lidocaine/, "مضادات اضطراب النظم"],
    [/نترات|ذبحة|antianginal|رانولازين|trimetazidine/, "موسعات الشرايين وأدوية الذبحة"],
    [/قصور القلب|arni|نيبريليسين|مدر|diuretic|فوروسيميد|سبيرونولاكتون|torasemide/, "أدوية قصور القلب والمدرات"],
    [/رئوي|pulmonary|prostacyclin|بروستاسيكلين|إندوثيلين|endothelin|فوسفودايستراز-?5|sildenafil|bosentan/, "أدوية ارتفاع ضغط الشريان الرئوي"],
    [/كالسيوم|dihydropyridine|هيدروبيريدين|diltiazem|فيراباميل|amlodipine|nifedipine/, "حاصرات قنوات الكالسيوم"],
    [/بيتا|beta|bisoprolol|metoprolol|atenolol|carvedilol/, "حاصرات بيتا"],
    [/ألفا-?1|alpha-?1|doxazosin|prazosin|tamsulosin/, "حاصرات ألفا"],
    [/ace|arb|at1|انجيوتنسين|angiotensin|رينين|renin|اليسكيرين|enalapril|losartan|valsartan/, "أدوية ضغط الدم (ACE/ARB)"],
    [/ضاغط|vasopressor|نورأدرينالين|noradrenaline|دوبامين|dobutamine|ناهض مستقبلات/, "مقويات القلب والضاغطات الوعائية"],
    [/موسع|vasodilat|نيتروبروسيد|hydralazine|minoxidil/, "الموسعات الوعائية"],
    [/تخثر|صفائح|anticoagul|antiplatelet|هيبارين|وارفارين|clopidogrel|aspirin|tranexamic/, "مضادات التخثر والصفائح"],

    /* ===== الجهاز الهضمي ===== */
    [/مضخة البروتون|حاصر h2|مضاد حموضة|حمض المعدة|omeprazole|pantoprazole|ranitidine/, "مضادات الحموضة ومثبطات المضخة"],
    [/مضاد للقيء|antiement|antiemet|5-?ht3|nk1|دومبيريدون|ميتوكلوبراميد|أوندانسيترون/, "مضادات القيء والغثيان"],
    [/حركة الأمعاء|5-?ht4|ملين|laxativ|بروكالوبريد|prucalopride|لاكتولوز/, "منظمات الحركة والملينات"],
    [/إسهال|antidiarrheal|لوبيراميد|loperamide/, "مضادات الإسهال"],
    [/صفراوي|كبد|مرارة|choleretic|بنكرياس|انكيفاليناز|إنزيمات/, "أدوية الكبد والمرارة والبنكرياس"],
    [/التهاب موضعي في الأمعاء|aminosalicylate|كولون|colitis|ibd|sulfasalazine|mesalazine/, "أدوية التهاب الأمعاء"],
    [/انتفاخ|antiflatulent|قرحة|حامي غشاء|sucralfate|bismuth/, "حاميات الغشاء ومضادات الانتفاخ"],
    [/مضاد كوليني|anticholinerg|تشنج|antispasmod/, "مضادات التشنج والكولين"],

    /* ===== الكلى والمسالك ===== */
    [/ألفا-?1|alpha-?1|tamsulosin|doxazosin|terazosin/, "حاصرات ألفا-1 للمسالك"],
    [/مضاد كولين|antimuscarin|anticholinerg|oxybutynin|solifenacin|فرط نشاط المثانة/, "مضادات الكولين للمثانة"],
    [/مثانة|bladder|betmiga|mirabegron/, "أدوية المثانة"],
    [/مدر|diuretic|فوروسيميد|thiazide|mannitol/, "مدرات البول"],
    [/حصى|stone|chel|كيلات|فوسفات|phosphate|بوتاسيوم|potassium/, "علاجات الحصى والكهارل"],
    [/فوسفودايستراز|pde5|انتصاب|erectile|تليف|fibrosis/, "أدوية ضعف الانتصاب والتليف"],
    [/كولين|choline/, "مكملات المسالك"],

    /* ===== النساء والتوليد ===== */
    [/أوكسيتوسين|oxytocin|ميزوبروستول|misoprostol|dinoprostone|تحريض المخاض/, "محرضات المخاض والأوكسيتوسين"],
    [/هرمون أنثوي|إستروجين|estrogen|بروجستيرون|progesteron|هرمونات/, "الهرمونات الأنثوية"],
    [/منع الحمل|contracept|حبوب منع|لولب|iud/, "وسائل منع الحمل"],
    [/رحم|uterus|نزيف|bleeding|tranexamic|إجهاض|abort/, "أدوية الرحم والنزيف"],
    [/خصوبة|fertility|gnrh|lhrh|كلوميفين|clomiphene|ليتروزول/, "أدوية الخصوبة"],
    [/حمل خارج الرحم|ectopic|ميثوتريكسات/, "علاج الحمل خارج الرحم"],
    [/بطانة الرحم|endometri|مهاجرة/, "أدوية بطانة الرحم المهاجرة"],
    [/إستروجين|استروجين|estrogen|بروجستيرون|progesteron|serm|هرمون أنثوي/, "الهرمونات الأنثوية"],
    [/غلوبيولين مناعي|immunoglobulin|anti-?d/, "المنشطات المناعية واللقاحات"],
    [/مضاد حيوي مهبلي|مطهر|فطري|nitroimidazole|lincosamide/, "مضادات الميكروبات المهبلية"],
    [/انحلال الفيبرين|فيبرين|tranexamic|نزيف/, "أدوية الرحم والنزيف"],

    /* ===== العيون ===== */
    [/جلوكوما|glaucoma|ضغط العين|حدقة|prostaglandin|بروستاجلاندين|latanoprost|bimatoprost|travoprost|timolol|pilocarpine/, "أدوية الجلوكوما وضغط العين"],
    [/شبكية|retina|vegf|bevacizumab|ranibizumab/, "أدوية الشبكية"],
    [/دموع|tear|جفاف العين|lubricant/, "الدموع الاصطناعية ومرطبات العين"],
    [/كورتيكوستيرويد|ستيرويد|كورتيزون/, "الكورتيكوستيرويدات العينية"],
    [/مضاد حيوي|بكتيري|antibiotic/, "المضادات الحيوية العينية"],
    [/حساسية|هيستامين|antihistamin|موسع للشعب/, "مضادات الحساسية العينية"],

    /* ===== الغدد والهرمونات ===== */
    [/سكري|diabet|إنسولين|insulin|ميتفورمين|metformin|glp-?1|sglt2|سلفونيل/, "أدوية السكري"],
    [/غدة درقية|درقي|thyroid|ليفوثيروكسين|levothyroxine|carbimazole/, "أدوية الغدة الدرقية"],
    [/كظر|adrenal|كورتيزول|cortisol|هيدروكورتيزون/, "أدوية الغدة الكظرية"],
    [/نمو|growth|سوماتروبين|somatropin/, "هرمون النمو"],
    [/هرمون أنثوي|إستروجين|estrogen|بروجستيرون|progesteron|هرمونات جنسية|تستوستيرون|testosterone/, "الهرمونات الجنسية والخصوبة"],
    [/إنزيم|enzyme|تعويضي/, "العلاج الإنزيمي التعويضي"],
    [/عظام|مفاصل|عظام|كالسيوم|فيتامين د|bisphosphonate|alendronate/, "أدوية العظام والمفاصل"],
    [/كورتيكوستيرويد|ستيرويد/, "الكورتيكوستيرويدات"],

    /* ===== الدم والتخثر ===== */
    [/تخثر|صفائح|anticoagul|antiplatelet|هيبارين|وارفارين|clopidogrel|tranexamic/, "مضادات التخثر والصفائح"],
    [/دم|سوائل وريدية|محلول|بلازما|حديد|iron|فوليك|b12|إريثروبويتين/, "أدوية الدم والسوائل الوريدية"],

    /* ===== التخدير والطوارئ ===== */
    [/تخدير|anesthe|مورفين|fentanyl|propofol|ketamine|مرخي عضلات|muscle relax/, "أدوية التخدير ومرخيات العضلات"],
    [/ترياق|antidote|تسمم|poison|نالوكسون|naloxone|أتropine|أتريبين/, "الترياقات ومضادات التسمم"],
    [/طوارئ|emergency|إنعاش|resuscitat|أدرينالين|adrenaline|epinephrine/, "أدوية الطوارئ والإنعاش"],
    [/دم|سوائل|محلول/, "أدوية الدم والسوائل الوريدية"],

    /* ===== الجهاز التنفسي ===== */
    [/مقشع|expectorant|مذيب|بلغم|mucolytic|أمبوكسول|bromhexine/, "المقشعات ومذيبات البلغم"],
    [/موسع للشعب|bronchodilat|سالبوتامول|salbutamol|formoterol|بيتا-?2/, "موسعات الشعب الهوائية"],
    [/كورتيكوستيرويد|ستيرويد|بخاخ|inhaler|budesonide|fluticasone/, "الكورتيكوستيرويدات الاستنشاقية"],
    [/ربو|asthma|cromol|montelukast|لوكوترين/, "أدوية الربو"],
    [/حساسية|هيستامين|antihistamin|أنفي|nasal|رشح/, "مضادات الحساسية والرشح"],
    [/أنف|أذن|حلق|قطرة/, "أدوية الأنف والأذن والحلق"],
    [/سعال|cough|كحة/, "أدوية السعال"],

    /* ===== الأعصاب والنفس ===== */
    [/اكتئاب|antidepress|ssri|snri|سيروتونين|فلوكستين|sertraline/, "مضادات الاكتئاب"],
    [/ذهان|antipsych|هالوبيريدول|risperidone|olanzapine|كلوزابين/, "مضادات الذهان"],
    [/صرع|antiepilep|anticonvuls|فالبروات|valproate|carbamazepine|levetiracetam/, "مضادات الصرع"],
    [/قلق|منوم|benzodiazepin|بنزوديازيبين|diazepam|zolpidem|hypnotic/, "أدوية القلق والمنومات"],
    [/باركنسون|parkinson|levodopa|دوبامين|pramipexole/, "أدوية باركنسون"],
    [/صداع| migraine|شقيقة|triptan|سوماتريبتان/, "أدوية الصداع النصفي"],
    [/تصلب متعدد|multiple sclerosis|interferon|fingolimod/, "أدوية التصلب المتعدد"],
    [/وهن عضلي|myasthenia|نيوستيجمين|pyridostigmine/, "أدوية الوهن العضلي"],
    [/جانبي ضموري|als|riluzole|edara/, "أدوية التصلب الجانبي الضموري"],
    [/نقص الانتباه|adhd|methylphenidate|atomoxetine/, "منشطات واضطراب نقص الانتباه"],
    [/ألزهايمر|alzheimer|memantine|donepezil|معرفي/, "أدوية الزهايمر والإدراك"],
    [/مناعي|بيولوجي|biological|immunoglob/, "الأدوية المناعية والبيولوجية"],

    /* ===== الألم والالتهاب ===== */
    [/مضاد التهاب|nsaid|ibuprofen|diclofenac|naproxen|كورتيزون/, "مضادات الالتهاب"],
    [/مسكن|analges|باراسيتامول|paracetamol|أسيتامينوفين/, "المسكنات"],
    [/أفيوني|opioid|مورفين|ترامادول|tramadol/, "المسكنات الأفيونية"],
    [/مفاصل|عظام|عضلات|هشاشة|bisphosphonate/, "أدوية العظام والمفاصل والعضلات"],
    [/نقرس|gout|allopurinol|كولشيسين|colchicine/, "أدوية النقرس"],

    /* ===== العدوى ===== */
    [/مضاد حيوي|antibiotic|بنسلين|سيفالوسبورين|ماكروليد|كينولون/, "مضادات حيوية"],
    [/فطري|antifungal|فلوكونازول|itraconazole/, "مضادات الفطريات"],
    [/فيروس|antiviral|أسيكلوفير|acyclovir/, "مضادات الفيروسات"],
    [/طفيلي|ملايرا|malaria|سلم|سل|tubercul|antiparasit/, "مضادات الطفيليات والسل والملاريا"],
    [/مطهر|antiseptic|معقم|كلورهيكسيدين/, "المطهرات والمعقمات"],

    /* ===== الفيتامينات ===== */
    [/فيتامين أ|vitamin a|ريتينول/, "فيتامين أ"],
    [/فيتامين ب|vitamin b|ثيامين|ريبوفلافين|نياسين|كوبالامين|b12|فوليك/, "فيتامينات ب"],
    [/فيتامين ج|vitamin c|أسكوربيك/, "فيتامين ج"],
    [/فيتامين د|vitamin d|كوليكالسيفيرول/, "فيتامين د"],
    [/فيتامين هـ|vitamin e|توكوفيرول/, "فيتامين هـ"],
    [/فيتامين ك|vitamin k/, "فيتامين ك"],
    [/حديد|iron|فيروز/, "الحديد"],
    [/زنك|zinc/, "الزنك"],
    [/كالسيوم|calcium|مغنيسيوم|magnesium/, "الكالسيوم والمغنيسيوم"],
    [/أوميغا|omega|زيت السمك/, "أوميغا 3"],
    [/بروبيوتيك|probiotic/, "البروبيوتيك"],
    [/مكمل|supplement|متعدد/, "مكملات متعددة"]
  ];

  function extendedDrugSubgroupRules(systemName, text) {
    var low = label(text).toLowerCase();
    if (!low) return "";
    for (var i = 0; i < DRUG_FAMILY_RULES.length; i++) {
      if (DRUG_FAMILY_RULES[i][0].test(low)) return DRUG_FAMILY_RULES[i][1];
    }
    return "";
  }

  /* تسمية نصية صالحة للعرض كمجموعة: بلا أسماء أدوية لاتينية طويلة، وبلا أرقام بادئة */
  function cleanGroupLabel(text) {
    var s = label(text);
    if (!s) return "";
    s = s.split(/\s+[-–—]\s+/)[0].trim();
    if (s.length < 4 || s.length > 45) return "";
    if (/[A-Za-z]{7,}/.test(s)) return "";
    if (((s.match(/[A-Za-z]/g) || []).length) > 10) return "";
    if (/^\d/.test(s)) return "";
    return s;
  }

  function refineDrugDisplaySubgroup(record, systemName, taxEntry) {
    var candidates = drugSubgroupCandidates(record, taxEntry);
    for (var i = 0; i < candidates.length; i++) {
      var mapped = normalizeDrugDisplaySubgroup(systemName, candidates[i]);
      // نقبل النتيجة فقط إذا أنتجتها قاعدة تطبيع فعلية (أي تغيّر النص).
      // النص المُرجع كما هو يعني أن التسمية غير قابلة للتطبيع بعد،
      // فلا نعرضها كتصنيف لأنها ستنتج عشرات المجموعات النصية الغريبة.
      if (mapped && norm(mapped) !== norm(candidates[i]) && !isGenericDrugGroup(systemName, mapped)) return mapped;
      // v17.8: القواعد الموسّعة تغطي العائلات التي لم تشملها القواعد القديمة
      // (الأورام، الجلد، الكلى، النساء، العيون، الفيتامينات).
      var ext = extendedDrugSubgroupRules(systemName, candidates[i]);
      if (ext && !isGenericDrugGroup(systemName, ext)) return ext;
      // الملاذ الأخير: التسمية الأصلية إن كانت نظيفة، على أن تُدمج المجموعات
      // الصغيرة لاحقاً في «مجموعات أخرى» فلا تتحول الشجرة إلى عشرات الشاشات.
      var clean = cleanGroupLabel(candidates[i]);
      if (clean && !isGenericDrugGroup(systemName, clean)) return clean;
    }
    return "";
  }

  function taxonomyPathForDrugs(record) {
    var t = getDrugsTaxonomyEntry(record);
    if (!t) return [];
    var sysRaw = record.category || record.system || record.bodySystem ||
      ((t && typeof t === "string") ? t.split("/")[0] :
        (t.system_ar || t.systemAr || t.system || t.category || ""));
    var subRaw = record.mainGroup || record.mainGroupAr ||
      ((t && typeof t === "string" && t.indexOf("/") !== -1) ? t.split("/")[1] :
        (t.mainGroup || t.mainGroupAr || t.subcategory_ar || t.subcategoryAr || t.subcategory || t.subCategory || ""));
    var sys = label(sysRaw), sub = label(subRaw);
    // تصحيح تعارض v3.36 أيضًا في مسار العرض الاحتياطي، لأن الخريطة قد تُستخدم مباشرة.
    if (/عصبي|نفسي/.test(sys) && /تنفسي|أنف|حلق|رئة/.test(sub)) {
      sys = "الجهاز التنفسي والأنف والأذن";
    }
    var parts = [];
    var displaySystem = normalizeDrugSystemName(sys);
    if (displaySystem) parts.push(displaySystem);
    var displaySubgroup = normalizeDrugDisplaySubgroup(displaySystem, sub);
    // v17.8: إن كان التصنيف الفرعي عاماً أو مكرّراً لاسم النظام، نستنبط
    // التصنيف الدوائي الدقيق من السجل نفسه بدل عرض حاوية بلا معنى.
    if (isGenericDrugGroup(displaySystem, displaySubgroup)) {
      var refined = refineDrugDisplaySubgroup(record, displaySystem, t);
      if (refined) displaySubgroup = refined;
    }
    if (displaySubgroup && norm(displaySubgroup) !== norm(displaySystem)) parts.push(displaySubgroup);
    return uniquePath(parts);
  }

  function getDrugV2Info(drugName) {
    if (!drugName) return null;
    const DETAIL = drugsV2Detail();
    var key = String(drugName).trim();
    if (DETAIL[key]) return { name: key, system: DETAIL[key][0], organ: DETAIL[key][1], group: DETAIL[key][2], mechanism: DETAIL[key][3], advantage: DETAIL[key][4] };
    for (var k in DETAIL) {
      if (key.indexOf(k) !== -1 || k.indexOf(key) !== -1) {
        var d = DETAIL[k];
        return { name: k, system: d[0], organ: d[1], group: d[2], mechanism: d[3], advantage: d[4] };
      }
    }
    return null;
  }

  function getDrugAdvantage(drugName) {
    var info = getDrugV2Info(drugName);
    return info ? info.advantage : "";
  }

  function getDrugV2PathFor(record) {
    try {
      var title = recordTitle(record);
      var info = getDrugV2Info(title);
      if (info) return uniquePath([info.system, info.organ, info.group]);
      var txt2 = recordText(record);
      const DETAIL = drugsV2Detail();
      for (var k in DETAIL) {
        var kw2 = norm(k);
        if (kw2 && txt2.indexOf(kw2) !== -1) {
          var d2 = DETAIL[k];
          return uniquePath([d2[0], d2[1], d2[2]]);
        }
      }
    } catch (e) {}
    return [];
  }

  function keywordPathForDrug(record) {
    try {
      var v2p = getDrugV2PathFor(record);
      if (v2p && v2p.length) return v2p;
    } catch (e) {}
    var txt = ""; try { txt = recordText(record); } catch (e) {}
    if (!txt) return [];
    const DRUGS_KEYWORDS = CMaps().DRUGS_KEYWORDS || [];
    for (var i = 0; i < DRUGS_KEYWORDS.length; i++) {
      var g = DRUGS_KEYWORDS[i];
      for (var j = 0; j < g.subs.length; j++) {
        var sub = g.subs[j];
        for (var k = 0; k < sub.keys.length; k++) {
          var kw = norm(sub.keys[k]);
          if (kw && txt.indexOf(kw) !== -1) return uniquePath([g.system, sub.name]);
        }
      }
    }
    return [];
  }

  function getTaxonomyEntry(record) {
    if (!record || typeof record !== "object") return null;
    var id = stableId(record);
    if (!id) return null;
    try {
      if (G._taxonomyMap && G._taxonomyMap[id]) return G._taxonomyMap[id];
      if (G._taxonomyById && G._taxonomyById[id]) return G._taxonomyById[id];
    } catch (e) {}
    try {
      var cl = null;
      if (G.MedicalClassifiers && typeof G.MedicalClassifiers.get === "function") cl = G.MedicalClassifiers.get("diseases");
      else if (G.MedicalClassifiers && G.MedicalClassifiers.diseases) cl = G.MedicalClassifiers.diseases;
      if (cl) {
        if (cl.byId && cl.byId[id]) return cl.byId[id];
        if (cl.map && cl.map[id]) return cl.map[id];
        if (typeof cl.get === "function") {
          var v = null;
          try { v = cl.get(id); } catch (e) {}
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
    var sysRaw = (t && typeof t === "string") ? t.split("/")[0] : (t.system_ar || t.systemAr || t.system || t.bodySystem || t.category || t.system_en || t.systemEn || "");
    var sys = label(sysRaw);
    var subRaw = (t && typeof t === "string" && t.indexOf("/") !== -1) ? t.split("/")[1] : (t.subcategory_ar || t.subcategoryAr || t.subcategory || t.subCategory || t.subgroup || t.subcategory_en || t.subcategoryEn || "");
    var sub = label(subRaw);
    if (sys) parts.push(normalizeSystemName(sys));
    if (sub && norm(sub) !== norm(sys)) parts.push(sub);
    return uniquePath(parts);
  }

  function explicitPath(record, storeName) {
    const info = storeInfo(storeName);
    const commonPrimary = ["system_ar", "systemAr", "systemNameAr", "bodySystemAr", "bodySystem", "system", "system_code", "systemCode", "categoryAr", "categoryNameAr", "categoryName", "classificationAr", "classification", "groupAr", "groupName", "group", "parentCategoryName", "parentCategory"];
    const parts = [];
    const primary = firstValue(record, [...info.primary, ...commonPrimary]);
    if (primary) parts.push(primary);
    const secondary = firstValue(record, [...(info.secondary || []), "subcategory_ar", "subcategoryAr", "subCategoryAr", "subcategory_en", "subcategoryEn", "subcategory", "subCategory", "subCategoryName", "subgroup", "subgroupName"]);
    if (secondary) parts.push(secondary);
    const tertiary = firstValue(record, info.tertiary || []);
    if (tertiary) parts.push(tertiary);
    const explicitArray = record && (record.categoryPath || record.classificationPath || record.hierarchyPath || record.taxonomyPath);
    const pathFromArray = Array.isArray(explicitArray) ? explicitArray.map(label).filter(Boolean) : [];
    return uniquePath(pathFromArray.length ? pathFromArray : parts);
  }

  function matchKeywords(text, keywords) {
    return Array.isArray(keywords) && keywords.some(keyword => typeof keyword === "string" && keyword.length > 0 && text.includes(norm(keyword)));
  }

  function searchNestedRules(nodes, text, path) {
    if (!Array.isArray(nodes)) return false;
    for (const node of nodes) {
      if (!Array.isArray(node) || node.length < 2) continue;
      const [name, children] = node;
      if (typeof name !== "string" || !Array.isArray(children)) continue;
      if (children.every(item => typeof item === "string")) {
        if (matchKeywords(text, children)) { path.push(name); return true; }
        continue;
      }
      const subPath = [];
      if (searchNestedRules(children, text, subPath)) { path.push(name, ...subPath); return true; }
    }
    return false;
  }

  function normalizeSystemName(name) {
    const SYSTEM_NORMALIZE = CMaps().SYSTEM_NORMALIZE || {};
    var n = label(name);
    if (!n) return "";
    if (SYSTEM_NORMALIZE[n]) return SYSTEM_NORMALIZE[n];
    return n;
  }

  function normalizePathParts(parts) {
    return (Array.isArray(parts) ? parts : []).map(function(p, idx){
      if (idx === 0) return normalizeSystemName(p);
      return label(p);
    }).filter(Boolean);
  }

  function keywordPathFor(record) {
    var txt = "";
    try { txt = recordText(record); } catch (e) { txt = ""; }
    if (!txt) return [];
    const DISEASE_KEYWORDS = CMaps().DISEASE_KEYWORDS || [];
    for (var i = 0; i < DISEASE_KEYWORDS.length; i++) {
      var group = DISEASE_KEYWORDS[i];
      for (var j = 0; j < group.subs.length; j++) {
        var sub = group.subs[j];
        for (var k = 0; k < sub.keys.length; k++) {
          var kw = norm(sub.keys[k]);
          if (kw && txt.indexOf(kw) !== -1) return uniquePath([group.system, sub.name]);
        }
      }
    }
    return [];
  }

  function findMostSpecificLink(links, title) {
    if (!links || typeof links !== "object" || !title) return null;
    var normalizedTitle = norm(String(title).trim());
    if (!normalizedTitle) return null;

    var bestValue = null;
    var bestLength = -1;
    Object.keys(links).forEach(function (key) {
      var normalizedKey = norm(key);
      if (
        normalizedKey &&
        normalizedTitle.indexOf(normalizedKey) !== -1 &&
        normalizedKey.length > bestLength
      ) {
        bestValue = links[key];
        bestLength = normalizedKey.length;
      }
    });
    return bestValue;
  }

  function getDiseaseDrugLinks(diseaseTitle) {
    return findMostSpecificLink(
      diseaseDrugLinksMap(),
      diseaseTitle
    );
  }

  function getSymptomHybrid(symptomTitle) {
    return findMostSpecificLink(
      symptomHybridMap(),
      symptomTitle
    );
  }

  function normalizeDrugClassifierPrimary(primary) {
    var p = label(primary);
    if (!p) return primary;
    const DRUG_SYSTEM_NORMALIZE = CMaps().DRUG_SYSTEM_NORMALIZE || {};
    if (DRUG_SYSTEM_NORMALIZE[p]) return DRUG_SYSTEM_NORMALIZE[p];
    if (p.indexOf("المرارة") !== -1) return "الجهاز الهضمي والكبد";
    if (p.indexOf("اضطراب النظم") !== -1 || p.toLowerCase().indexOf("antiarrhythmic") !== -1 || p.toLowerCase().indexOf("arrhythm") !== -1) return "القلب والأوعية";
    if (p.indexOf("هرمونات") !== -1) return "الغدد الصماء";
    var viaDrug = "";
    try { viaDrug = normalizeDrugSystemName(p); } catch (e) {}
    if (viaDrug) return viaDrug;
    return p;
  }

  // يحوّل أي مسار دوائي قديم من صيغة [المجموعة، التفصيل]
  // إلى الصيغة الموحدة [الجهاز، المجموعة، التفصيل].
  // هذا يمنع ظهور «مضادات الاكتئاب» أو «مضادات حيوية» كجهاز رئيسي.
  function inferDrugSystemFromGroup(value) {
    var low = label(value).toLowerCase();
    if (!low) return "";
    if (/قلب|ضغط|أوعية|كوليسترول|دهون|ذبحة|نظم|cardio|vascular/.test(low)) return "القلب والأوعية";
    if (/تنفس|رئة|ربو|شعب|حساسية|أنف|أذن|حنجرة|سعال|respirat|pulmon|allerg/.test(low)) return "الجهاز التنفسي والحساسية";
    if (/عصبي|نفسي|اكتئاب|ذهان|صرع|اختلاج|باركنسون|خرف|زهايمر|صداع|شقيقة|قلق|منوم|إدمان|تدخين|حركة|neurolog|psychiatr|migraine/.test(low)) return "الجهاز العصبي والنفسي";
    if (/هضم|معدة|أمعاء|قولون|كبد|مرارة|بنكرياس|حموضة|قرحة|قيء|إسهال|إمساك|gastro|hepatic|liver/.test(low)) return "الجهاز الهضمي والكبد";
    if (/كل[ىي]|مسالك|بول|بروستاتا|renal|urolog/.test(low)) return "الكلى والمسالك البولية";
    if (/سكري|غدد|هرمون|هرمونات|إنسولين|خصوبة|thyroid|diabet|endocr/.test(low)) return "الغدد والهرمونات";
    if (/دم|تخثر|صفائح|نزيف|هيموفيليا|anticoagul|antiplatelet|hemat/.test(low)) return "الدم والتخثر";
    if (/جلد|جلدية|حب الشباب|صدفية|أكزيما|dermat/.test(low)) return "الجلد";
    if (/عين|عيون|زرق|شبكية|ophthalm|glaucoma/.test(low)) return "العيون";
    if (/عدوى|مضاد حيوي|بكتير|فطر|فيروس|طفيلي|ديدان|ملاريا|سل|antibiotic|antifungal|antiviral|infection/.test(low)) return "العدوى ومضادات الميكروبات";
    if (/ورم|أورام|سرطان|كيميائي|oncolog|antineoplastic/.test(low)) return "الأورام";
    if (/نساء|توليد|حمل|ولادة|رحم|مبي[ضض]|menopause|obstetric|gynec/.test(low)) return "النساء والتوليد";
    if (/عظم|مفصل|روماتيزم|هشاشة|osteoporosis|bisphosphonate|dmard/.test(low)) return "العظام والمفاصل والروماتيزم";
    if (/ألم|مسكن|التهاب|روماتيزم|nsaid|analges|inflamm|pain/.test(low)) return "الألم والالتهاب";
    if (/تخدير|طوارئ|تسمم|ترياق|anesth|emergency|antidote/.test(low)) return "التخدير والطوارئ";
    if (/فيتامين|مكمل|معادن|حديد|كالسيوم|مغنيسيوم|vitamin|supplement/.test(low)) return "الفيتامينات والمكملات";
    if (/أطفال|رضع|حديثي الولادة|pediatric|neonat/.test(low)) return "طب الأطفال";
    return "";
  }

  // v17.8: بعض ملفات التصنيف تسمّي نفس الجهاز باسمين («التنفسي والحساسية»
  // و«التنفسي والأنف والأذن»). نوحّدهما حتى لا يظهر جهاز شبح مكرّر.
  var DRUG_SYSTEM_ALIASES = {
    "الجهاز التنفسي والحساسية": "الجهاز التنفسي والأنف والأذن",
    "الجهاز التنفسي": "الجهاز التنفسي والأنف والأذن",
    "الأنف والأذن والحنجرة": "الجهاز التنفسي والأنف والأذن",
    "الجهاز البولي": "الكلية والمسالك البولية",
    "المسالك البولية": "الكلية والمسالك البولية",
    "الجهاز التناسلي الأنثوي": "النساء والتوليد"
  };
  function unifyDrugSystemAlias(name) {
    var n = label(name);
    return DRUG_SYSTEM_ALIASES[n] || n;
  }

  function isDrugSystemName(value) {
    var n = label(value);
    return [
      "القلب والأوعية", "الجهاز التنفسي والحساسية",
      "الجهاز التنفسي والأنف والأذن", "الجهاز العصبي والنفسي",
      "الأعصاب", "الطب النفسي", "الجهاز الهضمي والكبد",
      "الكلى والمسالك البولية", "الكلى والمسالك", "الغدد والهرمونات",
      "الغدد الصماء", "الدم والتخثر", "الجلد", "العيون",
      "العدوى ومضادات الميكروبات", "الأورام", "النساء والتوليد",
      "العظام والمفاصل والروماتيزم", "الألم والالتهاب",
      "التخدير والطوارئ", "الفيتامينات والمكملات", "طب الأطفال"
    ].indexOf(n) !== -1;
  }

  function normalizeDrugDisplayPath(path, record) {
    var raw = (Array.isArray(path) ? path : []).map(label).filter(Boolean);
    if (!raw.length) return [];
    var first = raw[0];
    var firstSystem = unifyDrugSystemAlias(normalizeDrugClassifierPrimary(first));
    if (isDrugSystemName(firstSystem)) {
      var subgroup = raw[1] || "";
      firstSystem = normalizeDrugDisplaySystem(firstSystem, subgroup);
      var normalizedSubgroup = normalizeDrugDisplaySubgroup(firstSystem, subgroup);
      // v17.8: نفس ضبط التصنيف الفرعي المطبَّق في taxonomyPathForDrugs، لكن على
      // المسار الرسمي القادم من محرك التصنيف 02c (وهو المسار الفعلي في المتصفح).
      if (record && isGenericDrugGroup(firstSystem, normalizedSubgroup)) {
        var refinedSub = refineDrugDisplaySubgroup(record, firstSystem, getDrugsTaxonomyEntry(record));
        if (refinedSub) normalizedSubgroup = refinedSub;
      }
      if (normalizedSubgroup && isGenericDrugGroup(firstSystem, normalizedSubgroup)) normalizedSubgroup = "";
      // الفئة الدوائية التفصيلية لا تُعرض كقسم رئيسي؛ تبقى داخل بطاقة الدواء.
      // عرضها هنا كان يسبب عشرات التقسيمات الوهمية داخل المجموعة العلاجية.
      return uniquePath([firstSystem, normalizedSubgroup]);
    }
    var inferred = unifyDrugSystemAlias(inferDrugSystemFromGroup(first) || inferDrugSystemFromGroup(raw[1]));
    if (!inferred) inferred = unifyDrugSystemAlias(normalizeDrugSystemName(first));
    if (isDrugSystemName(inferred)) {
      var group = normalizeDrugDisplaySubgroup(inferred, first) || first;
      return uniquePath([inferred, group]);
    }
    return uniquePath([first, raw[1], raw[2]]);
  }

  function getClassificationPath(record, storeName) {
    const store = normalizeStoreName(storeName);

    // 02c يملك التصنيف؛ هذا الملف يكيّف المسار للعرض فقط.
    if (typeof App.__classificationEngineGetPath === "function") {
      try {
        var officialPath = App.__classificationEngineGetPath(record, store);
        if (store === "drugs" && Array.isArray(officialPath) && officialPath.length) {
          return normalizeDrugDisplayPath(officialPath, record);
        }
        return normalizePathParts(officialPath);
      } catch (officialClassificationError) {
        console.warn("تعذر استخدام محرك التصنيف الرسمي، سيتم استخدام fallback العرض:", officialClassificationError);
      }
    }

    if (store === "diseases") {
      var taxPath = normalizePathParts(taxonomyPathFor(record));
      if (taxPath.length) return taxPath;
    }
    if (store === "drugs") {
      var drugTaxPath = normalizePathParts(taxonomyPathForDrugs(record));
      if (drugTaxPath.length) return drugTaxPath;
      var drugClassifier = (G.App && G.App.MedicalClassifiers) || G.MedicalClassifiers || null;
      if (drugClassifier && typeof drugClassifier.classifyDrug === "function") {
        try {
          var drugClass = drugClassifier.classifyDrug(record);
          var drugClassPath = normalizeDrugDisplayPath([
            drugClass && drugClass.primary,
            drugClass && drugClass.secondary,
            drugClass && drugClass.tertiary,
            drugClass && drugClass.fourth
          ]);
          if (drugClassPath.length && norm(drugClassPath[0]) !== norm("غير مصنف")) return drugClassPath;
        } catch (drugClassificationError) {
          console.warn("تعذر تصنيف الدواء:", drugClassificationError);
        }
      }
    }
    if (store === "tests") {
      var tPath = testsPathFor(record);
      if (tPath && tPath.length) return normalizePathParts(tPath);
    }
    if (isOrganStore(store)) {
      var oPath = organPathFor(record, store);
      if (oPath && oPath.length) return normalizePathParts(oPath);
    }
    if (genericTaxonomies()[store]) {
      var genericPath = normalizePathParts(genericTaxonomyPathFor(record, store));
      if (genericPath.length) return genericPath;
    }

    var explicit = normalizePathParts(explicitPath(record, store));
    if (explicit.length) {
      if (isOrganStore(store)) {
        var hasLatin2 = /[a-zA-Z]/.test(explicit.join(" "));
        if (hasLatin2) {
          var eng2 = explicit[0] ? String(explicit[0]).toLowerCase().trim() : "";
          const ORGAN_ENGLISH_MAP = CMaps().ORGAN_ENGLISH_MAP || {};
          if (ORGAN_ENGLISH_MAP[eng2]) return normalizePathParts([ORGAN_ENGLISH_MAP[eng2]]);
        } else {
          const ARABIC_MERGE_ALL = CMaps().ARABIC_MERGE_ALL || {};
          if (ARABIC_MERGE_ALL[explicit[0]] && ARABIC_MERGE_ALL[explicit[0]] !== null) return normalizePathParts([ARABIC_MERGE_ALL[explicit[0]]]);
          if (ARABIC_MERGE_ALL[explicit[0]] === null) {
            // يتيم: سيتوزع عبر المسارات اللاحقة، لا نرجع مسار فارغ هنا
          } else {
            return explicit;
          }
        }
      } else if (store === "tests") {
        var hasLatin = /[a-zA-Z]/.test(explicit.join(" "));
        if (hasLatin) {
          var eng = explicit[0] ? String(explicit[0]).toLowerCase().trim() : "";
          const TESTS_ENGLISH_MAP = CMaps().TESTS_ENGLISH_MAP || {};
          if (TESTS_ENGLISH_MAP[eng]) return normalizePathParts(TESTS_ENGLISH_MAP[eng]);
        } else {
          const TESTS_ARABIC_MERGE = CMaps().TESTS_ARABIC_MERGE || {};
          if (TESTS_ARABIC_MERGE[explicit[0]] && TESTS_ARABIC_MERGE[explicit[0]] !== null) return normalizePathParts(TESTS_ARABIC_MERGE[explicit[0]]);
          if (Object.prototype.hasOwnProperty.call(TESTS_ARABIC_MERGE, explicit[0]) && TESTS_ARABIC_MERGE[explicit[0]] === null) return [];
          else return explicit;
        }
      } else {
        return explicit;
      }
    }

    if (store === "diseases") {
      // التصنيف بالكلمات مسموح فقط عبر خريطة التصنيف المعرّفة في ملفات البيانات.
      var kwPath = normalizePathParts(keywordPathFor(record));
      if (kwPath.length) return kwPath;
      return [];
    }

    if (store === "drugs") {
      // لا ننشئ مجموعة دوائية افتراضية من اسم الحزمة أو من تخمين نصي.
      var drugKw = normalizePathParts(keywordPathForDrug(record));
      if (drugKw.length) return drugKw;
      return [];
    }

    var classifier = (G.App && G.App.MedicalClassifiers) || G.MedicalClassifiers || null;
    if (classifier) {
      try {
        var classified = null;
        if (typeof classifier.classifyRecord === "function") classified = classifier.classifyRecord(record, store);
        if (classified && typeof classified === "object") {
          var classifiedPath = uniquePath([normalizeDrugClassifierPrimary(classified.primary), classified.secondary, classified.tertiary, classified.fourth]);
          if (classifiedPath.length && norm(classifiedPath[0]) !== norm("غير مصنف")) return classifiedPath;
        }
      } catch (classificationError) {
        console.warn("تعذر تطبيق المصنف للقسم:", store, classificationError);
      }
    }
    return [];
  }

  function isUnclassified(record, storeName) {
    return getClassificationPath(record, storeName).length === 0;
  }

  /* =========================================================
     5. HIERARCHICAL TREE
  ========================================================= */
  function buildTree(records, storeName) {
    const store = normalizeStoreName(storeName);
    const root = { name: "root", key: "", children: new Map(), records: [], count: 0 };
    (Array.isArray(records) ? records : []).forEach((record, index) => {
      const path = getClassificationPath(record, store);
      let node = root;
      path.forEach(part => {
        const key = norm(part);
        if (!node.children.has(key)) node.children.set(key, { name: part, key, children: new Map(), records: [], count: 0 });
        node = node.children.get(key);
      });
      node.records.push({ record, index });
    });
    function finalize(node) {
      node.children = [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name, "ar"));
      node.records.sort((a, b) => recordTitle(a.record).localeCompare(recordTitle(b.record), "ar"));
      node.children.forEach(finalize);
      node.count = node.records.length + node.children.reduce((total, child) => total + child.count, 0);
    }
    finalize(root);
    if (store === "drugs") normalizeDrugTree(root);
    return root;
  }

  /* =========================================================
     v17.8 — ضبط شكل شجرة الأدوية بعد البناء (عرض فقط)
     1) إعادة تسمية الحاويات العامة إلى «مجموعات أخرى».
     2) دمج المجموعات الصغيرة (< 3 أدوية) في «مجموعات أخرى»
        حتى لا تظهر شاشات لدواء واحد.
     3) إذا بقي مستوى ثانٍ واحد فقط، نُلغيه ونعرض السجلات مباشرة.
  ========================================================= */
  var DRUG_MIN_GROUP_SIZE = 3;
  var DRUG_OTHER_GROUP = "مجموعات أخرى";

  function normalizeDrugTree(root) {
    (root.children || []).forEach(function (systemNode) {
      if (!systemNode.children || !systemNode.children.length) return;
      var kept = [];
      var merged = [];
      systemNode.children.forEach(function (child) {
        var generic = isGenericDrugGroup(systemNode.name, child.name);
        if (generic || child.count < DRUG_MIN_GROUP_SIZE) {
          merged.push(child);
          return;
        }
        kept.push(child);
      });
      if (merged.length) {
        var bucket = { name: DRUG_OTHER_GROUP, key: norm(DRUG_OTHER_GROUP), children: [], records: [], count: 0 };
        merged.forEach(function (child) {
          bucket.records = bucket.records.concat(child.records || []);
          // المستوى الثالث لا يظهر في بطاقة الدواء، لذا نرفع سجلاته.
          (child.children || []).forEach(function (grand) {
            bucket.records = bucket.records.concat(grand.records || []);
          });
        });
        bucket.records.sort(function (a, b) { return recordTitle(a.record).localeCompare(recordTitle(b.record), "ar"); });
        bucket.count = bucket.records.length;
        kept.push(bucket);
      }
      kept.sort(function (a, b) { return a.name.localeCompare(b.name, "ar"); });
      systemNode.children = kept;
      systemNode.count = systemNode.records.length + kept.reduce(function (t, c) { return t + c.count; }, 0);
      // مستوى ثانٍ وحيد لا يضيف معلومة: نعرض السجلات مباشرة.
      if (kept.length === 1 && !systemNode.records.length) {
        systemNode.records = kept[0].records;
        systemNode.children = [];
        systemNode.count = systemNode.records.length;
      }
    });
  }

  function getNode(root, path) {
    let node = root;
    for (const part of path) {
      if (!Array.isArray(node.children)) return null;
      node = node.children.find(child => child.key === norm(part));
      if (!node) return null;
    }
    return node;
  }

  /* =========================================================
     6. HISTORY
  ========================================================= */
  function writeHistory(storeName, path, mode, push) {
    if (!_hist) return;
    const state = { ...(_hist.state || {}), screen: "store", storeName: normalizeStoreName(storeName), categoryPath: [...path], storeViewMode: mode };
    try {
      if (push) _hist.pushState(state, "");
      else _hist.replaceState(state, "");
    } catch (error) {}
  }

  // إدارة popstate مركزية في app.js؛ هذا الملف يكتب حالة المتجر فقط.

  /* =========================================================
     7. RENDERER
  ========================================================= */
  App.renderStore = function (storeName, pushState = true, categoryFilter, options = {}) {
    const token = ++renderToken;
    const store = normalizeStoreName(storeName);
    const main = _doc ? _doc.getElementById("mainContent") : null;
    if (!main) {
      console.warn("[Store Renderer] mainContent not found — skipping render outside browser");
      return false;
    }
    const requestedPath = Array.isArray(categoryFilter) ? categoryFilter.map(label).filter(Boolean) : categoryFilter ? [label(categoryFilter)].filter(Boolean) : [];
    const requestedMode = options && options.viewMode;
    let initialMode = ["all", "fallback", "direct", "records"].includes(requestedMode) ? requestedMode : "categories";

    const dbPromise = typeof U.dbRequest === "function"
      ? Promise.resolve().then(() => U.dbRequest(store, "readonly", "getAll")).catch(dbErr => { console.warn(`[Store Renderer V${VERSION}] dbRequest error for ${store}:`, dbErr); return []; })
      : Promise.resolve([]);

    return dbPromise.then(async databaseRecords => {
      if (token !== renderToken) return false;
      if (store === "diseases" && typeof App.ensureDiseaseTaxonomy === "function") {
        await App.ensureDiseaseTaxonomy();
        if (token !== renderToken) return false;
      }
      if (store === "drugs" && typeof App.ensureDrugsTaxonomy === "function") {
        await App.ensureDrugsTaxonomy();
        if (token !== renderToken) return false;
      }

      const packageRecords = getPackageRecords(store);
      // v3.36 is authoritative for drugs. Do not merge stale IndexedDB drug
      // records with the package, otherwise old IDs and paths inflate counts
      // and reintroduce obsolete classifications in the rendered tree.
      const all = store === "drugs" && packageRecords.length
        ? packageRecords
        : mergeRecords(databaseRecords, packageRecords);
      const info = storeInfo(store);
      const tree = buildTree(all, store);

      writeHistory(store, requestedPath, initialMode, pushState !== false);

      main.innerHTML = `
          <section class="panel store-v172" data-store="${esc(store)}">
            <div class="page-top">
              <button type="button" class="back-button" data-store-back>← رجوع</button>
              <h1>${esc(info.icon)} ${esc(info.title)}</h1>
            </div>
            <div class="store-v172-toolbar">
              <input id="storeV172Search" class="search-input" type="search" placeholder="ابحث في جميع سجلات القسم..." autocomplete="off" aria-label="البحث في القسم">
            </div>
            <div class="store-v172-crumbs" id="storeV172Crumbs"></div>
            <div class="store-v172-actions" id="storeV172Actions"></div>
            <div class="store-v172-meta" id="storeV172Meta"></div>
            <div id="storeV172Content" class="record-list"></div>
            <div id="storeV172Pagination" class="store-v172-pagination"></div>
          </section>
        `;

      const panelEl = main.querySelector(".store-v172");
      const content = _doc.getElementById("storeV172Content");
      const search = _doc.getElementById("storeV172Search");
      const crumbs = _doc.getElementById("storeV172Crumbs");
      const actions = _doc.getElementById("storeV172Actions");
      const meta = _doc.getElementById("storeV172Meta");
      const pagination = _doc.getElementById("storeV172Pagination");

      let path = [...requestedPath];
      let currentPage = 0;
      let viewMode = initialMode;

      S.currentStoreRecords = all;
      S.currentStoreName = store;
      S.currentStoreTree = tree;
      S.currentStorePath = [...path];
      S.currentStoreViewMode = viewMode;

      function syncState(push = false) {
        S.currentStorePath = [...path];
        S.currentStoreViewMode = viewMode;
        writeHistory(store, path, viewMode, push);
      }
      function currentNode() { return getNode(tree, path); }
      function allItems() { return all.map((record, index) => ({ record, index })); }
      function fallbackItems() { return allItems().filter(item => isUnclassified(item.record, store)); }
      function filteredItems(items) {
        const term = norm(search.value);
        return term ? items.filter(item => recordText(item.record).includes(term)) : items;
      }
      function renderCrumbs() {
        const html = ['<button type="button" data-crumb="-1">الرئيسية</button>', `<span>›</span><button type="button" data-crumb="root">${esc(info.title)}</button>`];
        path.forEach((part, index) => { html.push(`<span>›</span><button type="button" data-crumb="${index}">${esc(part)}</button>`); });
        crumbs.innerHTML = html.join("");
        crumbs.querySelectorAll("[data-crumb]").forEach(button => {
          button.addEventListener("click", () => {
            const raw = button.dataset.crumb;
            if (raw === "-1") {
              path = []; viewMode = "categories"; currentPage = 0; syncState(true);
              if (typeof App.renderHome === "function") App.renderHome(); else render();
              return;
            }
            if (raw === "root") { path = []; viewMode = "categories"; currentPage = 0; syncState(true); render(); return; }
            const index = Number(raw);
            path = path.slice(0, index + 1); viewMode = "categories"; currentPage = 0; syncState(true); render();
          });
        });
      }
      function renderActions() {
        const fallbackCount = fallbackItems().length;
        actions.innerHTML = `
            <button type="button" data-mode="all" class="${viewMode === "all" ? "active" : ""}">عرض جميع السجلات (${all.length})</button>
            ${fallbackCount ? `<button type="button" data-mode="fallback" class="${viewMode === "fallback" ? "active" : ""}">أخرى (${fallbackCount})</button>` : ""}
            ${path.length ? `<button type="button" data-up>المستوى السابق</button>` : ""}
          `;
        actions.querySelectorAll("[data-mode]").forEach(button => {
          button.addEventListener("click", () => { viewMode = button.dataset.mode; currentPage = 0; syncState(true); render(); });
        });
        actions.querySelector("[data-up]")?.addEventListener("click", () => { path.pop(); viewMode = "categories"; currentPage = 0; syncState(true); render(); });
      }
      function renderPagination(totalPages) {
        if (totalPages <= 1) { pagination.innerHTML = ""; return; }
        const indexes = [...new Set([0, totalPages - 1, currentPage, currentPage - 1, currentPage + 1])].filter(index => index >= 0 && index < totalPages).sort((a, b) => a - b);
        let html = `<button type="button" data-page="${Math.max(0, currentPage - 1)}">السابق</button>`;
        let previous = -1;
        indexes.forEach(index => {
          if (previous >= 0 && index - previous > 1) html += "<span>…</span>";
          html += `<button type="button" class="${index === currentPage ? "active" : ""}" data-page="${index}">${index + 1}</button>`;
          previous = index;
        });
        html += `<button type="button" data-page="${Math.min(totalPages - 1, currentPage + 1)}">التالي</button>`;
        pagination.innerHTML = html;
        pagination.querySelectorAll("[data-page]").forEach(button => {
          button.addEventListener("click", () => { currentPage = Number(button.dataset.page); renderRecords(getVisibleItems()); });
        });
      }
      function openRecord(filteredIndex) {
        const record = S.filteredRecords && S.filteredRecords[filteredIndex];
        if (!record) {
          U.setStatus?.("تعذر تحديد السجل المطلوب", "error");
          return false;
        }
        if (typeof App.renderDetails !== "function") {
          U.setStatus?.("موجّه تفاصيل السجلات غير متاح", "error");
          return false;
        }
        const key = record.id != null ? record.id
          : record._id != null ? record._id
          : record.key != null ? record.key
          : null;
        return App.renderDetails({ store: store, key: key, record: record });
      }
      function renderRecords(items) {
        const list = filteredItems(items);
        S.filteredRecords = list.map(item => item.record);
        S.filteredRecordIndices = list.map(item => item.index);
        S.currentStoreVisibleRecords = S.filteredRecords;
        const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
        currentPage = Math.max(0, Math.min(currentPage, totalPages - 1));
        const start = currentPage * PAGE_SIZE;
        const pageItems = list.slice(start, start + PAGE_SIZE);
        content.className = "record-list";
        if (!pageItems.length) {
          content.innerHTML = `<div class="store-v172-empty">لا توجد سجلات محملة في هذا القسم حالياً.</div>`;
          pagination.innerHTML = "";
          meta.textContent = `عدد النتائج: 0 من ${list.length}`;
          return;
        }
        content.innerHTML = pageItems.map((item, offset) => {
          const title = recordTitle(item.record);
          const subtitle = recordSubtitle(item.record);
          const tag = (path && path.length ? path[path.length - 1] : info.title) || info.title;
          return `
                <button type="button" class="record-row" data-record-index="${start + offset}">
                  <span class="record-icon">${esc(info.icon)}</span>
                  <span class="record-copy"><span class="record-tag">${esc(tag)}</span><strong>${esc(title)}</strong>${subtitle ? `<small>${esc(subtitle.slice(0, 180))}</small>` : `<small>اضغط لعرض التفاصيل الكاملة</small>`}<span class="record-foot"><span class="record-more">عرض التفاصيل</span></span></span>
                  <span class="row-arrow">›</span>
                </button>
              `;
        }).join("");
        content.querySelectorAll("[data-record-index]").forEach(button => {
          button.addEventListener("click", () => { openRecord(Number(button.dataset.recordIndex)); });
        });
        meta.textContent = `عدد النتائج: ${list.length} · الصفحة ${currentPage + 1} من ${totalPages}`;
        renderPagination(totalPages);
      }
      function getVisibleItems() {
        if (viewMode === "all") return allItems();
        if (viewMode === "fallback") return fallbackItems();
        if (norm(search.value)) return allItems();
        if (viewMode === "records") {
          const focusKey = options && options.focusKey;
          if (focusKey == null) return allItems();
          const match = allItems().find(item => {
            const r = item.record || {};
            const key = r.id != null ? r.id : r._id != null ? r._id : r.key;
            return key != null && String(key) === String(focusKey);
          });
          return match ? [match] : allItems();
        }
        const node = currentNode();
        if (!node) return [];
        return node.records;
      }
      function renderCategories(node) {
        if (!node.children.length && node.records.length) { renderRecords(node.records); return; }
        content.className = "store-v172-grid";
        const cards = node.children.map((child, index) => {
          const subs = (child.children || []).slice(0, 2).map(c => esc(c.name)).join(" • ");
          return `
              <button type="button" class="store-v172-card" data-child="${index}">
                <span class="store-v172-icon">${esc(info.icon)}</span>
                <span class="store-v172-copy"><span class="store-v172-title">${esc(child.name)}</span>${subs ? `<span class="store-v172-subs">${subs}</span>` : ""}<span class="store-v172-count">${child.count} سجل${child.children.length ? " · " + child.children.length + " تقسيم" : ""}</span></span>
              </button>
            `;
        });
        if (node.records.length) {
          cards.unshift(`
              <button type="button" class="store-v172-card" data-direct-records>
                <span class="store-v172-icon">📄</span>
                <span class="store-v172-copy"><span class="store-v172-title">السجلات المباشرة</span><span class="store-v172-count">${node.records.length} سجل</span></span>
              </button>
            `);
        }
        if (!cards.length) { renderRecords(node.records); return; }
        content.innerHTML = cards.join("");
        content.querySelectorAll("[data-child]").forEach(button => {
          button.addEventListener("click", () => {
            const child = node.children[Number(button.dataset.child)];
            if (!child) return;
            path.push(child.name); viewMode = "categories"; currentPage = 0; syncState(true); render();
          });
        });
        content.querySelector("[data-direct-records]")?.addEventListener("click", () => { viewMode = "direct"; currentPage = 0; syncState(true); render(); });
        pagination.innerHTML = "";
      }
      function render() {
        const targetPanel = (main && main.querySelector(".store-v172")) || panelEl;
        let node = currentNode();
        if (!node) { path = []; viewMode = "categories"; node = tree; syncState(false); }
        const isSubscreen = Array.isArray(path) && path.length > 0;
        if (targetPanel) targetPanel.classList.toggle("is-subscreen", isSubscreen);
        renderCrumbs();
        renderActions();
        if (norm(search.value)) { meta.textContent = `نتائج البحث في القسم: ${all.length} سجل`; renderRecords(allItems()); return; }
        if (viewMode === "all") { meta.textContent = `جميع سجلات القسم: ${all.length}`; renderRecords(allItems()); return; }
        if (viewMode === "fallback") { meta.textContent = `السجلات الأخرى: ${fallbackItems().length}`; renderRecords(fallbackItems()); return; }
        if (viewMode === "direct") { meta.textContent = `السجلات المباشرة: ${node.records.length}`; renderRecords(node.records); return; }
        if (viewMode === "records") { const visible = getVisibleItems(); meta.textContent = `السجلات المطلوبة: ${visible.length}`; renderRecords(visible); return; }
        meta.textContent = path.length ? `محتويات المجموعة: ${node.count} سجل` : `عدد السجلات الكلي: ${all.length}`;
        renderCategories(node);
      }

      search.addEventListener("input", () => { currentPage = 0; render(); });
      main.querySelector("[data-store-back]")?.addEventListener("click", () => {
        if (path.length) { path.pop(); viewMode = "categories"; currentPage = 0; syncState(true); render(); }
        else if (_hist && _hist.state && _hist.state.screen === "store") _hist.back();
        else App.renderHome?.();
      });
      render();
      return true;
    }).catch(error => {
      if (token !== renderToken) return false;
      console.error(`[Store Renderer V${VERSION}]`, error);
      U.setStatus?.("تعذر تحميل بيانات القسم", "error");
      return false;
    });
  };

  /* =========================================================
     8. PUBLIC API — توافق خلفي عبر getters كسولة
  ========================================================= */
  App.storeRendererVersion = VERSION;
  App.getDrugV2Info = getDrugV2Info;
  App.getDrugAdvantage = getDrugAdvantage;
  App.getDrugV2PathFor = getDrugV2PathFor;
  App.getDiseaseDrugLinks = getDiseaseDrugLinks;
  App.getSymptomHybrid = getSymptomHybrid;
  App.getStoreDisplayClassificationPath = getClassificationPath;
  App.buildStoreClassificationTree = buildTree;
  App.mergeStoreRecords = mergeRecords;
  App.getStorePackageRecords = getPackageRecords;
  App.normalizeStoreName = normalizeStoreName;
  // ensure/register يوفرها ملف خرائط التصنيف 02b؛ وهنا fallback فقط إذا لم يُحمّل
  if (typeof App.ensureDiseaseTaxonomy !== "function") App.ensureDiseaseTaxonomy = function () { return Promise.resolve(false); };
  if (typeof App.ensureDrugsTaxonomy !== "function") App.ensureDrugsTaxonomy = function () { return Promise.resolve(false); };
  if (typeof App.registerDiseaseTaxonomy !== "function") App.registerDiseaseTaxonomy = function () { throw new Error("ملف 02-classification-maps غير محمل"); };
  if (typeof App.registerDrugsTaxonomy !== "function") App.registerDrugsTaxonomy = function () { throw new Error("ملف 02-classification-maps غير محمل"); };

  try {
    Object.defineProperty(App, "DRUGS_V2_DETAIL", { get: drugsV2Detail, configurable: true });
    Object.defineProperty(App, "DISEASE_DRUG_LINKS", { get: diseaseDrugLinksMap, configurable: true });
    Object.defineProperty(App, "SYMPTOM_HYBRID_LINKS", { get: symptomHybridMap, configurable: true });
  } catch (e) {}

  if (typeof module !== "undefined" && module && module.exports) {
    module.exports = App;
  }
})();
