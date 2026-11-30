/* =========================================================
   MEDICAL REFERENCE
   Package Loader — V2.2 CLEAN
   Reads: packages/master-index.json

   إصلاحات V2.2:
   - يحافظ على batch 24 وواجهات V2.0 وأسماء الأحداث.
   - يمنع تداخل عمليات التحميل ويعيد الوعد الجاري عند التكرار.
   - يسجل مسار الملف البديل الذي نجح فعلياً.
   - يسجل عناصر الفهرس والسجلات غير الصالحة بدلاً من إسقاطها بصمت.
   - يمنع التكرار بمعرّف السجل، مع فحص بيانات الفهرس المسبقة.
   - يوضح الفرق بين success (عدم وجود فشل تحميل) و complete (اكتمال بلا تجاوزات).
   - لا يعدّل سجلات الحزم الأصلية؛ ينشئ نسخة سطحية عند التجهيز.
   ========================================================= */

window.MedicalPackageLoader = (function () {
  "use strict";

  const DEFAULT_INDEX_PATH = "packages/master-index.json";
  const BATCH_SIZE = 24;
  let currentLoadPromise = null;
  let currentIndexPath = null;

  const REVERSE_TOP = {
    "1-(Diseases) قسم الامراض": "1-diseases",
    "1-(Diseases)": "1-diseases",
    "04- (tests ) قسم الفحوصات": "4-tests",
    "04-(tests )": "4-tests",
    "05- ( interaction) الدوائية": "5-interactions",
    "05-( interaction)": "5-interactions",
    "06- ( imaging) التصوير الطبي": "6-imaging",
    "06-( imaging)": "6-imaging",
    "07- ( procedures ) اجراءات": "7-procedures",
    "07-( procedures )": "7-procedures",
    "08- ( red flags) علامات الخطر": "8-redflags",
    "08-( red flags)": "8-redflags",
    "09- specialties (التخصصات)": "9-specialties",
    "2-(Drugs) قسم الادوية": "2-drugs",
    "2-(Drugs)": "2-drugs",
    "3-( symptoms ) قسم الاعراض": "3-symptoms",
    "3-( symptoms )": "3-symptoms",
    "10- rules": "10-rules",
    "11- source": "11-sources"
  };

  const REVERSE_SUB = {
    "01- cardiology (القلب)": "01-cardiology",
    "01- cardiology": "01-cardiology",
    "02- respiratory (الصدر)": "02-respiratory",
    "02- respiratory": "02-respiratory",
    "03- Gastrointestinal": "03-gastrointestinal",
    "04- neurology (الأعصاب)": "04-neurology",
    "04- neurology": "04-neurology",
    "05- endocrine": "05-endocrine",
    "06- renal": "06-renal",
    "07- musculoskeletal": "07-musculoskeletal",
    "08- Dermatolog": "08-dermatology",
    "08- Dermatology": "08-dermatology",
    "09- psychiatry": "09-psychiatry",
    "10- infectious": "10-infectious",
    "11- hematology": "11-hematology",
    "12- ent_ophthalmology": "12-ent-ophthalmology",
    "13- others": "13-others",
    "14- pediatric": "14-pediatric",
    "15- emergency": "15-emergency",
    "01- analgesics": "01-analgesics",
    "02- antibiotics": "02-antibiotics",
    "03- cardiovascular": "03-cardiovascular",
    "04-Musculoskeletal & Rheumatology": "04-musculoskeletal",
    "04- musculoskeletal": "04-musculoskeletal",
    "05- Gastrointestinal": "05-gastrointestinal",
    "06- neurology": "06-neurology",
    "07- respiratory": "07-respiratory",
    "08- endocrine": "08-endocrine",
    "09- other": "09-other",
    "10- Dermatology": "10-dermatology",
    "11- ophthalmology": "11-ophthalmology",
    "12-": "12-ent",
    "13- urology": "13-urology",
    "14- (OB": "14-obgyn",
    "15- Vitamins & Supplements.": "15-vitamins",
    "16- Oncology": "16-oncology",
    "16- Emergency": "16-emergency",
    "01- hematology (الدم)": "01-hematology",
    "01- hematology": "01-hematology",
    "02- chemistry (الكلى, الكبد)": "02-chemistry",
    "02- chemistry": "02-chemistry",
    "03- microbiology (الميكروبات)": "03-microbiology",
    "03- microbiology": "03-microbiology",
    "04- urine_stole (البراز)": "04-urine-stool",
    "04- urine_stole": "04-urine-stool",
    "05- hormones (الهرمونات)": "05-hormones",
    "05- hormones": "05-hormones",
    "06- immunology (المناعة)": "06-immunology",
    "06- immunology": "06-immunology",
    "01- general": "01-general",
    "02- neurological": "02-neurological",
    "03- respiratory": "03-respiratory",
    "04- cardiovascular": "04-cardiovascular",
    "05- Gastrointestinal": "05-gastrointestinal",
    "06- musculoskeletal": "06-musculoskeletal",
    "07- Dermatological": "07-dermatological",
    "08- urinary": "08-urinary"
  };

  function isJsonFile(path) {
    return typeof path === "string" && /\.json(?:[?#].*)?$/i.test(path.trim());
  }

  function isDataPackage(data) {
    return !!data && typeof data === "object" &&
      !Array.isArray(data) && Array.isArray(data.records);
  }

  function normalizeType(value) {
    return String(value || "").trim().toLowerCase() || "unknown";
  }

  function normalizeId(value) {
    if (value === null || value === undefined) return "";
    return String(value).trim();
  }

  function normalizePath(path) {
    return String(path || "")
      .trim()
      .replace(/\\/g, "/")
      .replace(/\/+/g, "/")
      .replace(/^\.\//, "");
  }

  function getFilePath(entry) {
    if (typeof entry === "string") return entry.trim();
    if (entry && typeof entry === "object") {
      const fields = [entry.path, entry.file, entry.url, entry.src];
      for (const value of fields) {
        if (typeof value === "string" && value.trim()) return value.trim();
      }
    }
    return "";
  }

  function resolvePackagePath(path) {
    const clean = normalizePath(path);
    if (!clean) return "";
    if (/^(?:\/|[a-z]+:\/\/)/i.test(clean)) return clean;
    if (clean.startsWith("packages/")) return clean;
    return "packages/" + clean;
  }

  function getCandidates(path) {
    const list = [];
    function add(value) {
      if (value && list.indexOf(value) === -1) list.push(value);
    }

    const original = resolvePackagePath(path);
    add(original);

    // لا نعيد كتابة الروابط الخارجية أو المسارات المطلقة.
    if (/^(?:\/|[a-z]+:\/\/)/i.test(original)) return list;

    const parts = original.split("/");
    if (parts.length >= 2 && REVERSE_TOP[parts[1]]) {
      const copy = parts.slice();
      copy[1] = REVERSE_TOP[parts[1]];
      add(copy.join("/"));
    }
    if (parts.length >= 3 && REVERSE_SUB[parts[2]]) {
      const copy = parts.slice();
      copy[2] = REVERSE_SUB[parts[2]];
      add(copy.join("/"));
    }
    if (parts.length >= 3 && REVERSE_TOP[parts[1]] && REVERSE_SUB[parts[2]]) {
      const copy = parts.slice();
      copy[1] = REVERSE_TOP[parts[1]];
      copy[2] = REVERSE_SUB[parts[2]];
      add(copy.join("/"));
    }

    const generic = parts.map(function (segment, index) {
      if (index === 0 || /\.json(?:[?#].*)?$/i.test(segment)) return segment;
      let value = segment
        .replace(/[\u0600-\u06FF]+/g, "")
        .replace(/[()&,\.]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase();

      if (value === "12-") value = "12-ent";
      if (value === "14-" || value === "14-ob") value = "14-obgyn";
      if (value === "04-musculoskeletal-rheumatology") value = "04-musculoskeletal";
      if (value === "15-vitamins-supplements") value = "15-vitamins";
      return value || segment;
    }).join("/");
    add(generic);
    return list;
  }

  function extractPaths(index) {
    const entries = index && Array.isArray(index.files)
      ? index.files
      : (index && Array.isArray(index.packages) ? index.packages : null);

    if (!entries) {
      throw new Error('ملف الفهرس يجب أن يحتوي على مصفوفة "files" أو "packages".');
    }

    const paths = [];
    const invalid = [];
    const seen = new Set();

    entries.forEach(function (entry, indexNumber) {
      const raw = getFilePath(entry);
      if (!raw || !isJsonFile(raw)) {
        invalid.push({
          index: indexNumber,
          entry: raw || null,
          reason: "المسار فارغ أو لا يشير إلى ملف JSON."
        });
        return;
      }

      const normalized = normalizePath(raw);
      // رفض مسارات الصعود خارج مجلد المشروع.
      if (/(^|\/)\.\.(\/|$)/.test(normalized)) {
        invalid.push({
          index: indexNumber,
          entry: raw,
          reason: "المسار يحتوي على مقطع غير مسموح به (..)."
        });
        return;
      }

      const resolved = resolvePackagePath(normalized);
      const key = resolved.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      paths.push(resolved);
    });

    return { paths, invalid };
  }

  function detectSourceGroup(path) {
    const clean = normalizePath(path);
    const rules = [
      { test: /2-drugs\/([^\/]+)/i },
      { test: /1-diseases\/([^\/]+)/i },
      { test: /3-symptoms\/([^\/]+)/i }
    ];

    for (const rule of rules) {
      const match = clean.match(rule.test);
      if (match && match[1]) return match[1].trim();
    }

    const parts = clean.split("/").filter(Boolean);
    const packageIndex = parts.indexOf("packages");
    if (packageIndex >= 0 && parts[packageIndex + 1]) {
      return parts[packageIndex + 1];
    }
    return parts[0] || "";
  }

  async function readJson(path) {
    const candidates = getCandidates(path);
    let lastError = null;

    for (const candidate of candidates) {
      try {
        const response = await fetch(candidate, { cache: "default" });
        if (!response.ok) {
          lastError = new Error(
            `تعذر تحميل الملف: ${candidate} — HTTP ${response.status}`
          );
          continue;
        }

        const data = await response.json();
        return { data, requestedPath: path, loadedPath: candidate };
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError || new Error(`تعذر تحميل الملف: ${path}`);
  }

  async function loadBatch(paths, start) {
    const batch = paths.slice(start, start + BATCH_SIZE);
    return Promise.all(batch.map(async function (path) {
      try {
        const result = await readJson(path);
        return {
          ok: true,
          path,
          loadedPath: result.loadedPath,
          data: result.data
        };
      } catch (error) {
        return {
          ok: false,
          path,
          error: error && error.message ? error.message : String(error)
        };
      }
    }));
  }

  function isDuplicate(seen, type, id) {
    if (!id) return false;
    if (!seen.has(type)) seen.set(type, new Set());
    const ids = seen.get(type);
    if (ids.has(id)) return true;
    ids.add(id);
    return false;
  }

  function hasMergeValue(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim() !== "";
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  }

  function cloneMergeValue(value) {
    if (Array.isArray(value)) return value.map(cloneMergeValue);
    if (value && typeof value === "object") {
      const copy = {};
      Object.keys(value).forEach(function (key) { copy[key] = cloneMergeValue(value[key]); });
      return copy;
    }
    return value;
  }

  function sameMergeValue(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
    if (Array.isArray(left) !== Array.isArray(right)) return false;
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    if (leftKeys.length !== rightKeys.length) return false;
    for (let i = 0; i < leftKeys.length; i++) {
      if (leftKeys[i] !== rightKeys[i] || !sameMergeValue(left[leftKeys[i]], right[rightKeys[i]])) return false;
    }
    return true;
  }

  function mergeDuplicateFields(primary, duplicate) {
    const mergedFields = [];
    const conflicts = [];
    Object.keys(duplicate).forEach(function (field) {
      if (field === "id" || field === "sourceGroup" || field.charAt(0) === "_") return;
      const duplicateValue = duplicate[field];
      if (!hasMergeValue(duplicateValue)) return;
      const primaryValue = primary[field];
      if (!hasMergeValue(primaryValue)) {
        primary[field] = cloneMergeValue(duplicateValue);
        mergedFields.push(field);
        return;
      }
      if (!sameMergeValue(primaryValue, duplicateValue)) {
        conflicts.push({
          field,
          primaryValue: cloneMergeValue(primaryValue),
          duplicateValue: cloneMergeValue(duplicateValue)
        });
      }
    });
    return { mergedFields, conflicts };
  }

  const FOLDER_CATEGORY = {
    "01-cardiology": "أمراض القلب",
    "02-respiratory": "أمراض الصدر",
    "03-gastrointestinal": "أمراض الجهاز الهضمي",
    "04-neurology": "أمراض الأعصاب",
    "05-endocrine": "أمراض الغدد",
    "06-renal": "أمراض الكلى",
    "07-musculoskeletal": "أمراض العظام والمفاصل",
    "08-dermatology": "أمراض الجلد",
    "09-psychiatry": "أمراض نفسية",
    "10-infectious": "أمراض معدية",
    "11-hematology": "أمراض الدم",
    "12-ent-ophthalmology": "أمراض الأنف والأذن والعيون",
    "13-others": "أمراض أخرى",
    "14-pediatric": "أمراض الأطفال",
    "15-emergency": "طوارئ",
    "01-hematology": "فحوصات الدم",
    "02-chemistry": "الكيمياء الحيوية",
    "03-microbiology": "الميكروبيولوجيا",
    "04-urine-stool": "فحوصات البول والبراز",
    "05-hormones": "الهرمونات",
    "06-immunology": "المناعة"
  };

  const CATEGORY_NORMALIZE = {
    "chemistry": "الكيمياء الحيوية",
    "hematology": "فحوصات الدم",
    "hormones": "الهرمونات",
    "immunology": "المناعة",
    "microbiology": "الميكروبيولوجيا",
    "cardiac": "القلب",
    "cardiology": "القلب",
    "neurology": "الأعصاب",
    "urine_stool": "فحوصات البول والبراز",
    "urine": "فحوصات البول",
    "stool": "فحوصات البراز",
    "renal": "الكلى",
    "liver": "الكبد",
    "lipids": "الدهون",
    "iron": "الحديد",
    "vitamins": "الفيتامينات",
    "coagulation": "التخثر",
    "serology": "الأمصال",
    "toxicology": "السموم",
    "genetic": "الجينات",
    "oncology": "الأورام",
    "dermatology": "الجلد",
    "gynecology": "النساء",
    "pediatrics": "الأطفال",
    "psychiatry": "النفسية",
    "respiratory": "الصدر",
    "gastrointestinal": "الجهاز الهضمي",
    "urology": "المسالك البولية",
    "ent": "الأنف والأذن",
    "ophthalmology": "العيون",
    "general": "عامة",
    "screening": "الفحص الشامل",
    "reproductive": "الإنجاب",
    "electrolytes": "الشوارد",
    "pancreas": "البنكرياس",
    "critical_care": "العناية المركزة",
    "imaging": "الأشعة",
    "neurological": "الأعصاب",
    "nuorological": "الأعصاب",
    "cardiovascular": "القلب والأوعية",
    "chest _pain": "القلب والأوعية",
    "nuclear _ medicine": "الطب النووي",
    "bleeding": "النزيف",
    "infectious": "العدوى",
    "emergency": "الطوارئ",
    "endocrine": "الغدد الصماء",
    "كورتيزون": "كورتيزونات",
    "مضاد حيوي": "مضادات حيوية",
    "مضاد التهاب": "مضادات التهاب",
    "أنسولين": "الأنسولين",
    "فيتامينات": "الفيتامينات",
    "مسكن وخافض حرارة": "مسكنات وخوافض حرارة"
  };

  function categoryFromPath(path) {
    const parts = normalizePath(path).split("/").filter(Boolean);
    const sub = parts[2] || parts[1] || "";
    // ملفات الحزم الموجودة مباشرة داخل packages/ لا ينبغي أن تتحول
    // أسماءها (مثل imaging_v1.json) إلى تصنيفات معروضة للمستخدم.
    if (/\.json$/i.test(sub)) return "";
    const key = sub.split(" (")[0].trim();
    if (FOLDER_CATEGORY[key]) return FOLDER_CATEGORY[key];
    const cleaned = sub.replace(/^\d+-\s*/, "").split(" (")[0].trim();
    return cleaned || "";
  }

  function normalizeCategory(category, path) {
    let value = String(category || "").trim();
    if (!value) return categoryFromPath(path) || "غير مصنف";
    value = value.replace(/\s+/g, " ").trim();
    const lower = value.toLowerCase();
    return CATEGORY_NORMALIZE[lower] || CATEGORY_NORMALIZE[value] || value;
  }

  function isTechnicalCategory(value) {
    const text = String(value || "").trim().toLowerCase();
    return !text || /\.json$/.test(text) || /^(?:core_|patch_|test-package|imaging_v|redflags_v|druginteractions_v|specialties_v|rules_v|sources_v)/.test(text);
  }

  function defaultCategoryForType(packageType) {
    const defaults = {
      diseases: "أمراض أخرى",
      drugs: "أدوية أخرى",
      symptoms: "أعراض أخرى",
      tests: "فحوصات أخرى",
      imaging: "الأشعة",
      procedures: "إجراءات أخرى",
      drugInteractions: "تداخلات أخرى",
      redFlags: "علامات خطر أخرى",
      rules: "قواعد إرشادية أخرى",
      sources: "مراجع أخرى",
      specialties: "تخصصات أخرى"
    };
    return defaults[packageType] || "غير مصنف";
  }

  function getDiseaseHierarchy(record) {
    const taxonomy = (typeof window !== "undefined" && window.DISEASE_TAXONOMY) || {};
    const id = record && (record.id || record.code || record.diseaseId || "");
    const byId = id && taxonomy[String(id)] ? taxonomy[String(id)] : null;
    const byName = (!byId && record)
      ? (taxonomy[record.name] || taxonomy[record.nameAr] || taxonomy[record.name_ar] || taxonomy[record.title] || null)
      : null;
    const entry = byId || byName;

    if (typeof entry === "string" && entry.indexOf("/") !== -1) {
      const pieces = entry.split("/");
      const system = pieces[0].trim();
      const subcategory = pieces.slice(1).join("/").trim();
      if (system && subcategory) {
        return { system, subcategory, confident: true, source: "taxonomy" };
      }
    }

    if (entry && typeof entry === "object") {
      if (entry.needs_review === true) {
        return {
          system: "غير مصنف",
          subcategory: "يتطلب مراجعة تصنيفية",
          confident: false,
          source: "taxonomy-needs-review"
        };
      }
      const system = String(entry.system_ar || entry.system || "").trim();
      const subcategory = String(entry.subcategory_ar || entry.subcategory || "").trim();
      if (system && subcategory) {
        return { system, subcategory, confident: true, source: "taxonomy" };
      }
    }

    return {
      system: "غير مصنف",
      subcategory: "يتطلب مراجعة تصنيفية",
      confident: false,
      source: entry ? "incomplete-taxonomy" : "unmapped"
    };
  }

  function prepareRecord(record, sourceGroup, packageInfo) {
    const prepared = Object.assign({}, record);
    const path = packageInfo.path || "";
    const packageType = packageInfo.packageType || "";
    const isDisease = packageType === "diseases" || /(?:1-diseases|Diseases|قسم الامراض)/i.test(path);

    if (isDisease) {
      const hierarchy = getDiseaseHierarchy(record);
      prepared.category = hierarchy.system;
      prepared.subcategory = hierarchy.subcategory;
      prepared.system = hierarchy.system;
      prepared.categoryAr = hierarchy.system;
    } else {
      const rawCategory = record.category || record.categoryAr || record.group;
      prepared.category = isTechnicalCategory(rawCategory)
        ? (categoryFromPath(path) || defaultCategoryForType(packageType))
        : normalizeCategory(rawCategory, path);
      if (record.categoryAr) prepared.categoryAr = prepared.category;
    }

    if (sourceGroup) prepared.sourceGroup = sourceGroup;
    if (packageInfo.packageId) prepared._packageId = packageInfo.packageId;
    prepared._packagePath = path;
    return prepared;
  }

  function addInvalidRecord(list, record, file, index, reason) {
    list.push({
      file,
      index,
      id: record && typeof record === "object" ? normalizeId(record.id) || null : null,
      reason
    });
  }

  function mergePreviousCatalog(catalog, seenIds) {
    const previous = window.MedicalPackageCatalog;
    if (!previous || typeof previous !== "object" || Array.isArray(previous)) {
      return { merged: 0, duplicateCount: 0 };
    }

    let merged = 0;
    let duplicateCount = 0;

    Object.keys(previous).forEach(function (rawType) {
      const type = normalizeType(rawType);
      const oldList = previous[rawType];
      if (!Array.isArray(oldList) || !oldList.length) return;
      if (!Array.isArray(catalog[type])) catalog[type] = [];

      oldList.forEach(function (record) {
        if (!record || typeof record !== "object" || Array.isArray(record)) return;
        const id = normalizeId(record.id);

        if (id && isDuplicate(seenIds, type, id)) {
          duplicateCount++;
          return;
        }

        catalog[type].push(record);
        merged++;
      });
    });

    return { merged, duplicateCount };
  }

  async function performLoad(indexPath) {
    const indexFile = indexPath || DEFAULT_INDEX_PATH;
    const catalog = Object.create(null);
    const loadedFiles = [];
    const failedFiles = [];
    const skippedFiles = [];
    const duplicateIds = [];
    const duplicateConflicts = [];
    const invalidRecords = [];
    const seenIds = new Map();
    const seenRecords = new Map();
    let totalSource = 0;
    let accepted = 0;
    let duplicateMergedFieldCount = 0;

    // تحميل تصنيف الأمراض اختياري؛ فشله لا يوقف تحميل الحزم.
    try {
      const taxResult = await readJson("packages/diseases-taxonomy.json");
      const taxData = taxResult.data;
      if (taxData && typeof taxData === "object" && !Array.isArray(taxData)) {
        // خريطة الأمراض النهائية تحتوي على قائمة diseases داخل الغلاف
        // وليست كائن معرفات في المستوى الأعلى؛ نحولها إلى map بالـ id.
        const clean = {};
        const entries = Array.isArray(taxData.diseases)
          ? taxData.diseases
          : (Array.isArray(taxData.data) ? taxData.data : []);
        entries.forEach(function (entry) {
          if (!entry || typeof entry !== "object") return;
          const id = entry.id || entry.diseaseId || entry.code;
          if (id) clean[String(id)] = entry;
        });
        if (!Object.keys(clean).length) {
          Object.keys(taxData).forEach(function (key) {
            if (key.charAt(0) !== "_" && key !== "systems" && key !== "changelog") clean[key] = taxData[key];
          });
        }
        window.DISEASE_TAXONOMY = clean;
      }
    } catch (error) {
      console.warn("[Medical Package Loader] ملف تصنيف الأمراض غير متاح؛ سيستخدم التصنيف الاحتياطي.", error);
    }

    const indexResult = await readJson(indexFile);
    const index = indexResult.data;
    const extraction = extractPaths(index);
    // v3.36 هو المصدر المعتمد للأدوية؛ نحمّله أولاً كي تكون أولوية المعرّف
    // ثابتة حتى لو تغير ترتيب master-index.json لاحقاً.
    const paths = extraction.paths.slice().filter(function (path) {
      // لا نطلب أي ملف دوائي قديم من 2-drugs؛ v3.36 هو المصدر الوحيد.
      return !/2-drugs\//i.test(String(path || "")) ||
        /2-drugs\/00-unified-drug-classification-v3-36\.json$/i.test(String(path || ""));
    }).sort(function (a, b) {
      function authority(path) {
        return /2-drugs\/00-unified-drug-classification-v3-36\.json$/i.test(String(path || "")) ? 0 : 1;
      }
      return authority(a) - authority(b);
    });
    const invalidIndexEntries = extraction.invalid.slice();

    for (let start = 0; start < paths.length; start += BATCH_SIZE) {
      const results = await loadBatch(paths, start);

      results.forEach(function (result) {
        if (!result.ok) {
          failedFiles.push({ path: result.path, error: result.error });
          return;
        }

        if (!isDataPackage(result.data)) {
          skippedFiles.push({
            path: result.path,
            loadedPath: result.loadedPath,
            reason: "الملف ليس حزمة بيانات صالحة؛ يجب أن يحتوي records كمصفوفة."
          });
          return;
        }

        const packageType = normalizeType(result.data.packageType);
        const packageId = normalizeId(result.data.packageId) || null;
        const sourceGroup = detectSourceGroup(result.loadedPath || result.path);

        if (!catalog[packageType]) catalog[packageType] = [];
        totalSource += result.data.records.length;
        let fileAccepted = 0;

        result.data.records.forEach(function (record, recordIndex) {
          if (!record || typeof record !== "object" || Array.isArray(record)) {
            addInvalidRecord(
              invalidRecords,
              record,
              result.path,
              recordIndex,
              "السجل ليس كائناً صالحاً."
            );
            return;
          }

          const id = normalizeId(record.id);
          const preparedRecord = prepareRecord(record, sourceGroup, {
            packageId,
            packageType,
            path: result.loadedPath || result.path
          });
          if (id && isDuplicate(seenIds, packageType, id)) {
            const recordsByType = seenRecords.get(packageType);
            const primaryRecord = recordsByType && recordsByType.get(id);
            const mergeResult = primaryRecord
              ? mergeDuplicateFields(primaryRecord, preparedRecord)
              : { mergedFields: [], conflicts: [] };
            duplicateMergedFieldCount += mergeResult.mergedFields.length;
            duplicateIds.push({
              id,
              packageType,
              file: result.path,
              loadedPath: result.loadedPath,
              mergedFieldCount: mergeResult.mergedFields.length
            });
            if (mergeResult.conflicts.length) {
              duplicateConflicts.push({
                id,
                packageType,
                primaryFile: primaryRecord && primaryRecord._packagePath || "",
                duplicateFile: result.loadedPath || result.path,
                fields: mergeResult.conflicts
              });
            }
            return;
          }

          catalog[packageType].push(preparedRecord);
          if (id) {
            if (!seenRecords.has(packageType)) seenRecords.set(packageType, new Map());
            seenRecords.get(packageType).set(id, preparedRecord);
          }
          accepted++;
          fileAccepted++;
        });

        loadedFiles.push({
          path: result.path,
          loadedPath: result.loadedPath,
          usedFallbackPath: result.loadedPath !== result.path,
          packageId,
          packageType,
          sourceGroup,
          sourceRecords: result.data.records.length,
          acceptedRecords: fileAccepted
        });
      });
    }

    // دمج السجل السابق مع تطبيق منع التكرار نفسه.
    const previousMerge = mergePreviousCatalog(catalog, seenIds);

    // v3.36 هو المصدر المعتمد الوحيد للأدوية. ملفات 2-drugs القديمة
    // موجودة في master-index لأغراض التوافق، لكنها تضيف سجلات ومسارات
    // قديمة وتسبب تضخم أعداد الأقسام وعودة تصنيفات سابقة بعد التحميل.
    // نُبقي فقط السجلات التي جاءت من الحزمة الموحدة بعد اكتمال كل عمليات
    // الدمج، بما فيها السجل السابق المحفوظ في الذاكرة.
    if (Array.isArray(catalog.drugs)) {
      const v336Drugs = catalog.drugs.filter(function (record) {
        return /2-drugs\/00-unified-drug-classification-v3-36\.json$/i.test(
          String(record && record._packagePath || "")
        );
      });
      // fail closed: لا نسمح بعودة السجلات القديمة إذا فشل تحميل v3.36.
      catalog.drugs = v336Drugs;
    }

    window.MedicalPackageCatalog = catalog;

    const typeSummary = {};
    Object.keys(catalog).forEach(function (type) {
      typeSummary[type] = catalog[type].length;
    });

    const totalRecords = Object.keys(catalog).reduce(function (total, type) {
      return total + catalog[type].length;
    }, 0);

    const complete =
      failedFiles.length === 0 &&
      skippedFiles.length === 0 &&
      invalidIndexEntries.length === 0 &&
      invalidRecords.length === 0;

    const report = {
      success: failedFiles.length === 0,
      complete,
      version: "2.2",
      indexPath: indexFile,
      loadedIndexPath: indexResult.loadedPath,
      totalFiles: paths.length,
      loadedFileCount: loadedFiles.length,
      failedFileCount: failedFiles.length,
      skippedFileCount: skippedFiles.length,
      invalidIndexEntryCount: invalidIndexEntries.length,
      totalSourceRecords: totalSource,
      acceptedRecords: accepted,
      mergedPreviousRecords: previousMerge.merged,
      previousDuplicateCount: previousMerge.duplicateCount,
      totalRecords,
      duplicateRecordCount: duplicateIds.length + previousMerge.duplicateCount,
      duplicateMergedFieldCount,
      duplicateConflictCount: duplicateConflicts.length,
      duplicateConflictFieldCount: duplicateConflicts.reduce(function (count, duplicate) {
        return count + duplicate.fields.length;
      }, 0),
      invalidRecordCount: invalidRecords.length,
      packageTypes: Object.keys(catalog),
      typeSummary,
      loadedFiles,
      failedFiles,
      skippedFiles,
      invalidIndexEntries,
      duplicateIds,
      duplicateConflicts,
      invalidRecords,
      catalog
    };

    window.MedicalPackageLoadReport = report;

    console.info("[Medical Package Loader V2.2]", {
      files: report.loadedFileCount,
      failed: report.failedFileCount,
      skipped: report.skippedFileCount,
      invalidIndexEntries: report.invalidIndexEntryCount,
      records: report.totalRecords,
      duplicates: report.duplicateRecordCount,
      invalidRecords: report.invalidRecordCount,
      packageTypes: report.packageTypes,
      complete: report.complete
    });

    window.dispatchEvent(new CustomEvent("medical:packages-loaded", {
      detail: report
    }));

    return report;
  }

  function loadAll(indexPath) {
    const requestedPath = indexPath || DEFAULT_INDEX_PATH;

    // لا تبدأ عملية ثانية أثناء وجود تحميل جارٍ.
    if (currentLoadPromise) {
      if (currentIndexPath === requestedPath) return currentLoadPromise;
      console.warn(
        "[Medical Package Loader V2.2] يوجد تحميل جارٍ لمسار آخر؛ أُعيد الوعد الحالي.",
        currentIndexPath
      );
      return currentLoadPromise;
    }

    currentIndexPath = requestedPath;

    const task = Promise.resolve()
      .then(function () {
        return performLoad(requestedPath);
      })
      .catch(function (error) {
        console.error("[Medical Package Loader V2.2] فشل التحميل:", error);
        throw error;
      })
      .finally(function () {
        if (currentLoadPromise === task) {
          currentLoadPromise = null;
          currentIndexPath = null;
        }
      });

    currentLoadPromise = task;
    window.MedicalPackageReady = task;
    return task;
  }

  return {
    version: "2.2",
    loadAll,
    detectSourceGroup,
    normalizeType,
    extractPaths,
    resolvePackagePath,
    get ready() {
      return currentLoadPromise || window.MedicalPackageReady || null;
    }
  };
})();
