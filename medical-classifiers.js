
/* =========================================================
   MEDICAL CLASSIFIERS
   Version: V2027.0
   Name: Corrected & Refined
   الاسم: محرك التصنيف الطبي — مصحح ومنقح

   RESPONSIBILITIES:
   - Classification through StoreTaxonomies
   - Adaptive hierarchical classification
   - Drug category normalization
   - Arabic text normalization for comparison
   - Preserve all useful classification information
   - Support up to four hierarchy levels
   - Never mutate original records or IndexedDB
   - Keep rendering and navigation outside this module
   ========================================================= */

(function () {
  "use strict";

  var G = typeof globalThis !== "undefined"
    ? globalThis
    : (typeof window !== "undefined"
      ? window
      : (typeof self !== "undefined" ? self : {}));

  G.App = G.App || {};

  var TAX = G.StoreTaxonomies || {};

  var VERSION = "2027.0";
  var INVALID = Object.create(null);
  var DRUG_MAP = Object.create(null);

  /* =======================================================
     1. INVALID VALUES
     ======================================================= */

  [
    "-", "--", "---", "—", "–", "...", "....",
    "n/a", "na", "n.a.", "null", "none",
    "undefined", "unknown", "unk",
    "not specified", "not available", "no data",
    "غير محدد", "غير معروف", "غير مصنف", "بدون تصنيف",
    "لا يوجد", "لا يتوفر", "غير متوفر"
  ].forEach(function (value) {
    INVALID[normalizeRaw(value)] = true;
  });

  function normalizeRaw(value) {
    if (value === null || value === undefined) {
      return "";
    }

    return String(value)
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  /* =======================================================
     2. TEXT NORMALIZATION
     ======================================================= */

  function normalizeText(value) {
    if (value === null || value === undefined) {
      return "";
    }

    return String(value)
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[ً-ْٰ]/g, "")
      .replace(/ـ/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .toLowerCase();
  }

  /* =======================================================
     3. USEFUL VALUE CHECK
     ======================================================= */

  function isUsefulValue(value) {
    if (value === null || value === undefined) {
      return false;
    }

    if (typeof value === "object") {
      return false;
    }

    var raw = String(value).trim();

    if (!raw) {
      return false;
    }

    var normalized = normalizeText(raw);

    if (!normalized || INVALID[normalizeRaw(normalized)]) {
      return false;
    }

    // Reject punctuation-only values without rejecting numeric zero.
    if (!/[\p{L}\p{N}]/u.test(normalized)) {
      return false;
    }

    return true;
  }

  /* =======================================================
     4. FIELD UTILITIES
     ======================================================= */

  function toFieldList(definition) {
    if (Array.isArray(definition)) {
      return definition.slice();
    }

    if (typeof definition === "string" && definition.trim()) {
      return [definition];
    }

    return [];
  }

  function prioritizeRegisteredField(definition, fields) {
    var result = [];
    var preferred = definition && typeof definition.field === "string"
      ? definition.field.trim()
      : "";

    if (preferred) {
      result.push(preferred);
    }

    toFieldList(fields).forEach(function (field) {
      if (typeof field !== "string") {
        return;
      }

      var normalized = field.trim();

      if (normalized && result.indexOf(normalized) === -1) {
        result.push(normalized);
      }
    });

    return result;
  }

  function getFirstValue(record, fields) {
    if (!record || !Array.isArray(fields)) {
      return "";
    }

    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];

      if (
        typeof field !== "string" ||
        !Object.prototype.hasOwnProperty.call(record, field)
      ) {
        continue;
      }

      var value = record[field];

      if (isUsefulValue(value)) {
        return String(value).trim();
      }
    }

    return "";
  }

  function getAllValues(record, fields) {
    var result = [];
    var seen = Object.create(null);

    if (!record || !Array.isArray(fields)) {
      return result;
    }

    fields.forEach(function (field) {
      if (
        typeof field !== "string" ||
        !Object.prototype.hasOwnProperty.call(record, field)
      ) {
        return;
      }

      var value = record[field];

      if (!isUsefulValue(value)) {
        return;
      }

      var text = String(value).trim();
      var key = normalizeText(text);

      if (!seen[key]) {
        seen[key] = true;
        result.push(text);
      }
    });

    return result;
  }

  function uniqueValues(values) {
    var result = [];
    var seen = Object.create(null);

    values.forEach(function (value) {
      if (!isUsefulValue(value)) {
        return;
      }

      var text = String(value).trim();
      var key = normalizeText(text);

      if (!seen[key]) {
        seen[key] = true;
        result.push(text);
      }
    });

    return result;
  }

  /* =======================================================
     5. DRUG NORMALIZATION MAP
     المستوى الأول: المجموعات الدوائية الرئيسية
     ======================================================= */

  var DRUG_NORMALIZE_MAP = {

    /* Anti-infectives */

    "مضادات فيروسية": "مضادات العدوى",
    "مضادات فيروسات": "مضادات العدوى",
    "مضادات فيروسات الجلد": "مضادات العدوى",
    "مضادات فيروسات العين": "مضادات العدوى",

    "مضادات فطريات": "مضادات العدوى",
    "مضادات فطريات العين": "مضادات العدوى",
    "مضادات فطريات فموية": "مضادات العدوى",
    "مضادات فطريات للأذن": "مضادات العدوى",
    "مضادات فطريات موضعية": "مضادات العدوى",

    "مضادات حيوية": "مضادات العدوى",
    "مضادات حيوية أخرى": "مضادات العدوى",
    "مضادات حيوية فموية للجلد": "مضادات العدوى",
    "مضادات حيوية للأذن": "مضادات العدوى",
    "مضادات حيوية للأنف": "مضادات العدوى",
    "مضادات حيوية للعين": "مضادات العدوى",
    "مضادات حيوية موضعية": "مضادات العدوى",

    "البنسلينات": "مضادات العدوى",
    "السيفالوسبورينات": "مضادات العدوى",
    "الماكروليدات": "مضادات العدوى",
    "الفلوروكينولونات": "مضادات العدوى",
    "الكربابينيمات": "مضادات العدوى",
    "الجليكوببتيدات": "مضادات العدوى",
    "الأمينوغليكوزيدات": "مضادات العدوى",
    "التتراسيكلينات": "مضادات العدوى",
    "مضادات السل": "مضادات العدوى",
    "مضادات طفيليات": "مضادات العدوى",
    "ملاريا": "مضادات العدوى",

    /* Cardiovascular */

    "حاصرات بيتا": "القلب والأوعية",
    "حاصرات الكالسيوم": "القلب والأوعية",
    "مثبطات ACE": "القلب والأوعية",
    "حاصرات مستقبلات الأنجيوتنسين": "القلب والأوعية",
    "مدرات البول": "القلب والأوعية",
    "مضادات اضطراب النظم": "القلب والأوعية",
    "مضادات التخثر": "القلب والأوعية",
    "مضادات الصفائح": "القلب والأوعية",
    "الستاتينات": "القلب والأوعية",
    "موسعات الأوعية": "القلب والأوعية",
    "مقويات القلب": "القلب والأوعية",
    "محللات الخثرات": "القلب والأوعية",

    /* Psychiatry */

    "مضادات الاكتئاب": "الطب النفسي",
    "مضادات الذهان": "الطب النفسي",
    "مضادات القلق": "الطب النفسي",
    "مثبتات المزاج": "الطب النفسي",

    /* Analgesics and anti-inflammatory */

    "مسكنات الأفيونية": "مسكنات ومضادات الالتهاب",
    "المسكنات الأفيونية": "مسكنات ومضادات الالتهاب",
    "المسكنات المركزية": "مسكنات ومضادات الالتهاب",
    "المسكنات الموضعية": "مسكنات ومضادات الالتهاب",
    "مضادات الالتهاب اللاستيرويدية": "مسكنات ومضادات الالتهاب",
    "مسكنات الألم العصبي": "مسكنات ومضادات الالتهاب",
    "مسكنات مركبة": "مسكنات ومضادات الالتهاب",
    "مسكنات موضعية": "مسكنات ومضادات الالتهاب",
    "مسكنات وخوافض حرارة": "مسكنات ومضادات الالتهاب",

    /* Endocrine */

    "أنسولين": "الغدد الصماء",
    "الأنسولين": "الغدد الصماء",
    "أدوية السكري": "الغدد الصماء",
    "أدوية السكري الفموية": "الغدد الصماء",
    "سكري": "الغدد الصماء",
    "سلفونيل يوريا": "الغدد الصماء",
    "مثبطات DPP-4": "الغدد الصماء",
    "مثبطات SGLT2": "الغدد الصماء",
    "ناهضات GLP-1": "الغدد الصماء",
    "أدوية الغدة الدرقية": "الغدد الصماء",
    "غدد صماء": "الغدد الصماء",

    /* Vitamins and supplements */

    "فيتامينات": "المكملات والفيتامينات",
    "الفيتامينات": "المكملات والفيتامينات",
    "المعادن": "المكملات والفيتامينات",
    "المكملات الغذائية": "المكملات والفيتامينات",
    "مكملات": "المكملات والفيتامينات",
    "فيتامينات ب المركبة": "المكملات والفيتامينات",
    "فيتامينات عصبية": "المكملات والفيتامينات"
  };

  Object.keys(DRUG_NORMALIZE_MAP).forEach(function (key) {
    DRUG_MAP[normalizeText(key)] = DRUG_NORMALIZE_MAP[key];
  });

  /* =======================================================
     6. SYSTEM NORMALIZATION CACHE
     ======================================================= */

  var SYSTEM_CACHE_SOURCE = null;
  var SYSTEM_CACHE = null;

  function getSystemLookup() {
    var source = TAX && TAX.DRUG_SYSTEM_NORMALIZE;

    if (!source || typeof source !== "object") {
      return null;
    }

    if (SYSTEM_CACHE && SYSTEM_CACHE_SOURCE === source) {
      return SYSTEM_CACHE;
    }

    var lookup = Object.create(null);

    Object.keys(source).forEach(function (key) {
      if (!isUsefulValue(key) || !isUsefulValue(source[key])) {
        return;
      }

      lookup[normalizeText(key)] = String(source[key]).trim();
    });

    SYSTEM_CACHE_SOURCE = source;
    SYSTEM_CACHE = lookup;

    return lookup;
  }

  /* =======================================================
     7. DRUG CATEGORY NORMALIZATION
     ======================================================= */

  function normalizeDrugCategory(value) {
    if (!isUsefulValue(value)) {
      return "غير مصنف";
    }

    var normalized = normalizeText(value);

    // الفئات الدوائية الصريحة لها الأولوية على خرائط أجهزة الجسم القديمة.
    if (Object.prototype.hasOwnProperty.call(DRUG_MAP, normalized)) {
      return DRUG_MAP[normalized];
    }

    var systemLookup = getSystemLookup();

    if (
      systemLookup &&
      Object.prototype.hasOwnProperty.call(systemLookup, normalized)
    ) {
      return systemLookup[normalized];
    }

    return String(value).trim();
  }

  function isLegacySystemCategory(value) {
    if (!isUsefulValue(value)) {
      return false;
    }

    var normalized = normalizeText(value);
    var systemLookup = getSystemLookup();

    return !!(
      systemLookup &&
      Object.prototype.hasOwnProperty.call(systemLookup, normalized) &&
      !Object.prototype.hasOwnProperty.call(DRUG_MAP, normalized)
    );
  }

  /* =======================================================
     8. DRUG HIERARCHY
     ======================================================= */

  var DRUG_FIELDS = {
    primary: ["category"],
    secondary: [
      "mainGroup",
      "mainGroupAr",
      "subcategory",
      "subCategory",
      "subCategoryName",
      "subClassification"
    ],
    tertiary: [
      "subgroup",
      "subgroupName",
      "detail",
      "subgroupName",
      "chemicalClass",
      "mechanismClass",
      "pharmacologicalClass",
      "drugClass",
      "therapeuticClass"
    ],
    fourth: [
      "chemicalSubclass",
      "mechanismOfAction",
      "pharmacologicalSubclass",
      "therapeuticSubclass"
    ]
  };

  function classifyDrug(record) {
    var category = getFirstValue(record, ["category"]);
    var pharmacologicalClass = getFirstValue(record, ["pharmacologicalClass"]);
    var drugClass = getFirstValue(record, ["drugClass"]);
    var therapeuticClass = getFirstValue(record, ["therapeuticClass"]);

    var mainGroup = getFirstValue(record, ["mainGroup", "mainGroupAr"]);
    var explicitSecondary = getFirstValue(record, [
      "mainGroup",
      "mainGroupAr",
      "subcategory",
      "subCategory",
      "subCategoryName",
      "subgroup",
      "subClassification"
    ]);

    var explicitTertiary = getFirstValue(record, [
      "subgroupName",
      "chemicalClass",
      "mechanismClass"
    ]);

    var explicitFourth = getFirstValue(record, [
      "chemicalSubclass",
      "mechanismOfAction",
      "pharmacologicalSubclass",
      "therapeuticSubclass"
    ]);

    // لا نجعل اسم جهاز الجسم/التخصص مجموعة دوائية رئيسية إذا توفرت
    // فئة دوائية أكثر تحديداً في حقول السجل.
    var categorySource = category || getFirstValue(record, ["categoryAr", "bodySystem", "system"]);

    var primary = normalizeDrugCategory(categorySource);

    var secondaryCandidates = uniqueValues([
      mainGroup,
      explicitSecondary,
      category && normalizeText(category) !== normalizeText(primary) ? category : "",
      ""
    ]);

    secondaryCandidates = secondaryCandidates.filter(function (value) {
      return normalizeText(value) !== normalizeText(primary);
    });

    var secondary = secondaryCandidates[0] || "";

    var tertiaryCandidates = uniqueValues([
      explicitTertiary,
      secondaryCandidates[1],
      secondaryCandidates[2],
      secondaryCandidates[3],
      pharmacologicalClass,
      drugClass,
      therapeuticClass
    ]);

    tertiaryCandidates = tertiaryCandidates.filter(function (value) {
      return (
        normalizeText(value) !== normalizeText(primary) &&
        normalizeText(value) !== normalizeText(secondary)
      );
    });

    var tertiary = tertiaryCandidates[0] || "";

    var fourthCandidates = uniqueValues([
      explicitFourth,
      tertiaryCandidates[1],
      tertiaryCandidates[2]
    ]);

    fourthCandidates = fourthCandidates.filter(function (value) {
      return (
        normalizeText(value) !== normalizeText(primary) &&
        normalizeText(value) !== normalizeText(secondary) &&
        normalizeText(value) !== normalizeText(tertiary)
      );
    });

    var fourth = fourthCandidates[0] || "";

    if (!category && !pharmacologicalClass && !drugClass && !therapeuticClass && !explicitSecondary && !explicitTertiary && !explicitFourth) {
      var registeredDrugRule = classifyRegisteredRules(record, "drugs");
      if (registeredDrugRule) return registeredDrugRule;
    }

    return {
      section: "drugs",
      primary: primary || "غير مصنف",
      secondary: secondary,
      tertiary: tertiary,
      fourth: fourth
    };
  }

  function recordSearchText(record) {
    var parts = [];
    function walk(value, depth) {
      if (depth > 3 || value == null) return;
      if (typeof value === "string" || typeof value === "number") { parts.push(String(value)); return; }
      if (typeof value !== "object") return;
      if (Array.isArray(value)) value.forEach(function (item) { walk(item, depth + 1); });
      else Object.keys(value).forEach(function (key) {
        if (!/^(_|image|blob|base64|password|token)/i.test(key)) walk(value[key], depth + 1);
      });
    }
    walk(record, 0);
    return normalizeText(parts.join(" "));
  }

  function normalizeRuleText(value) {
    return normalizeText(value)
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function findBestRegisteredRule(nodes, normalizedText, parentPath, best) {
    if (!Array.isArray(nodes)) {
      return best;
    }

    nodes.forEach(function (node) {
      if (!Array.isArray(node) || node.length < 2 || typeof node[0] !== "string") {
        return;
      }

      var name = node[0];
      var children = node[1];

      if (!Array.isArray(children)) {
        return;
      }

      var path = parentPath.concat(name);
      var isKeywordList = children.every(function (item) {
        return typeof item === "string";
      });

      if (!isKeywordList) {
        best = findBestRegisteredRule(children, normalizedText, path, best);
        return;
      }

      children.forEach(function (keyword) {
        var normalizedKeyword = normalizeRuleText(keyword);

        if (!normalizedKeyword || normalizedKeyword.length < 2) {
          return;
        }

        var paddedText = " " + normalizedText + " ";
        var paddedKeyword = " " + normalizedKeyword + " ";

        if (paddedText.indexOf(paddedKeyword) === -1) {
          return;
        }

        var wordCount = normalizedKeyword.split(" ").length;
        var isMoreSpecific = !best ||
          wordCount > best.wordCount ||
          (wordCount === best.wordCount && normalizedKeyword.length > best.keyword.length);

        if (isMoreSpecific) {
          best = {
            name: name,
            path: path,
            keyword: normalizedKeyword,
            wordCount: wordCount
          };
        }
      });
    });

    return best;
  }

  function matchRegisteredRuleNodes(nodes, text) {
    var normalizedText = normalizeRuleText(text);

    if (!normalizedText) {
      return null;
    }

    return findBestRegisteredRule(nodes, normalizedText, [], null);
  }

  function classifyRegisteredRules(record, sectionKey) {
    var registry = G.__MedicalClassifiersRegistry || {};
    var definition = registry[sectionKey];
    if (!definition || !Array.isArray(definition.rules) || !definition.rules.length) return null;
    var match = matchRegisteredRuleNodes(definition.rules, recordSearchText(record));
    if (!match) return null;
    var rulePath = match.path || [match.name];
    return {
      section: sectionKey,
      primary: rulePath[0] || definition.fallback || "غير مصنف",
      secondary: rulePath[1] || "",
      tertiary: rulePath[2] || "",
      fourth: rulePath[3] || ""
    };
  }

  /* =======================================================
     9. GENERAL TAXONOMY CLASSIFIER
     ======================================================= */

  function classifyByFields(record, sectionKey) {
    var section = TAX &&
      TAX.STORES &&
      TAX.STORES[sectionKey];

    if (!section) {
      return null;
    }

    if (sectionKey === "drugs") {
      return classifyDrug(record);
    }

    var registry = G.__MedicalClassifiersRegistry || {};
    var classifierDefinition = registry[sectionKey];
    var primaryFields = prioritizeRegisteredField(
      classifierDefinition,
      section.primary
    );
    var secondaryFields = toFieldList(section.secondary);
    var tertiaryFields = toFieldList(section.tertiary);
    var fourthFields = toFieldList(section.fourth);

    var primary = getFirstValue(record, primaryFields);
    var secondary = getFirstValue(record, secondaryFields);
    var tertiary = getFirstValue(record, tertiaryFields);
    var fourth = getFirstValue(record, fourthFields);

    if (!primary && !secondary && !tertiary && !fourth) {
      return null;
    }

    return {
      section: sectionKey,
      primary: primary || "غير مصنف",
      secondary: secondary || "",
      tertiary: tertiary || "",
      fourth: fourth || ""
    };
  }

  /* =======================================================
     10. PUBLIC CLASSIFICATION
     ======================================================= */

  function classifyRecord(record, sectionKey) {
    if (!record || !sectionKey) {
      return null;
    }

    if (
      !TAX ||
      !TAX.STORES ||
      !TAX.STORES[sectionKey]
    ) {
      return null;
    }

    var fieldResult = classifyByFields(record, sectionKey);
    var hasExplicitPrimary = fieldResult && isUsefulValue(fieldResult.primary);

    if (hasExplicitPrimary) {
      return fieldResult;
    }

    var registeredRuleResult = classifyRegisteredRules(record, sectionKey);

    if (registeredRuleResult) {
      if (fieldResult) {
        ["secondary", "tertiary", "fourth"].forEach(function (level) {
          if (!isUsefulValue(registeredRuleResult[level]) && isUsefulValue(fieldResult[level])) {
            registeredRuleResult[level] = fieldResult[level];
          }
        });
      }

      return registeredRuleResult;
    }

    if (fieldResult) {
      return fieldResult;
    }

    return {
      section: sectionKey,
      primary: "غير مصنف",
      secondary: "",
      tertiary: "",
      fourth: ""
    };
  }

  /* =======================================================
     11. CLASSIFICATION DIAGNOSTICS
     ======================================================= */

  function inspectRecord(record, sectionKey) {
    var result = classifyRecord(record, sectionKey);

    if (!result) {
      return null;
    }

    return {
      classification: result,
      hasPrimary: isUsefulValue(result.primary) &&
        result.primary !== "غير مصنف",
      hasSecondary: isUsefulValue(result.secondary),
      hasTertiary: isUsefulValue(result.tertiary),
      hasFourth: isUsefulValue(result.fourth)
    };
  }

  /* =======================================================
     12. PUBLIC API
     ======================================================= */

  G.App.MedicalClassifiers = {
    version: VERSION,
    normalizeText: normalizeText,
    isUsefulValue: isUsefulValue,
    getFirstValue: getFirstValue,
    getAllValues: getAllValues,
    normalizeDrugCategory: normalizeDrugCategory,
    classifyRecord: classifyRecord,
    classifyDrug: classifyDrug,
    inspectRecord: inspectRecord
  };

  console.log(
    "MedicalClassifiers V" + VERSION + " loaded"
  );

})();
