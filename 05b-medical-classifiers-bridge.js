
/* =========================================================
   05b-medical-classifiers-bridge.js — V1.4.3
   جسر توحيد MedicalClassifiers

   المسؤوليات:
   - ربط محرك التصنيف الأساسي بملفات التسجيل.
   - توحيد G.MedicalClassifiers و window.MedicalClassifiers
     و G.App.MedicalClassifiers.
   - الحفاظ على التسجيلات القديمة.
   - توفير register / get / has.
   - توفير classify دائمًا حتى لو لم يكن المصنف مسجلًا.
   - تمرير جميع المصنفات عبر غلاف موحد دون تعديل الأصل.

   لا يحتوي على بيانات تصنيف.
   لا يكرر منطق المحرك.
   لا يعدل السجلات أو IndexedDB.

   ترتيب التحميل:
   1. 02-store-data-taxonomies.js
   2. classifiers/medical-classifiers.js
   3. 05b-medical-classifiers-bridge.js
   4. ملفات تسجيل المصنفات
   5. 06-store-renderer-core.js
   ========================================================= */

(function (root) {
  "use strict";

  var G = root;

  G.App = G.App || {};

  /* =======================================================
     0. منع التحميل المزدوج
     ======================================================= */

  if (G.__MedicalClassifiersBridgeLoaded) {
    return;
  }

  /* =======================================================
     1. التقاط محرك التصنيف الأصلي
     ======================================================= */

  var engine =
    G.App.MedicalClassifiers ||
    G.MedicalClassifiers ||
    null;

  if (!engine || typeof engine !== "object") {
    console.error(
      "[MedicalClassifiers Bridge] المحرك الأساسي غير محمّل"
    );
    return;
  }

  /* =======================================================
     2. إنشاء سجل مركزي مشترك
     ======================================================= */

  var registry =
    G.__MedicalClassifiersRegistry ||
    Object.create(null);

  G.__MedicalClassifiersRegistry = registry;

  /* =======================================================
     3. دمج التسجيلات القديمة دون حذف الموجود
     ======================================================= */

  function mergeRegistry(source) {
    if (!source || typeof source !== "object") {
      return;
    }

    var sourceRegistry = source.registry;

    if (
      !sourceRegistry ||
      typeof sourceRegistry !== "object"
    ) {
      return;
    }

    Object.keys(sourceRegistry).forEach(function (key) {
      if (
        !Object.prototype.hasOwnProperty.call(
          registry,
          key
        )
      ) {
        var item = sourceRegistry[key];

        if (
          item &&
          (
            typeof item === "object" ||
            typeof item === "function"
          )
        ) {
          registry[key] = item;
        }
      }
    });
  }

  mergeRegistry(G.MedicalClassifiers);
  mergeRegistry(G.App.MedicalClassifiers);

  if (
    typeof window !== "undefined" &&
    window !== G
  ) {
    mergeRegistry(window.MedicalClassifiers);
  }

  /* =======================================================
     4. أدوات مساعدة
     ======================================================= */

  function normalizeName(name) {
    if (name === null || name === undefined) {
      return "";
    }

    return String(name).trim();
  }

  function isObject(value) {
    return (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    );
  }

  /* =======================================================
     5. تسجيل المصنفات
     ======================================================= */

  function register(name, definition) {
    var key = normalizeName(name);

    if (!key) {
      return false;
    }

    if (
      !definition ||
      (
        typeof definition !== "object" &&
        typeof definition !== "function"
      )
    ) {
      return false;
    }

    registry[key] = definition;

    return true;
  }

  /* =======================================================
     6. التحقق من وجود المصنف
     ======================================================= */

  function has(name) {
    var key = normalizeName(name);

    if (!key) {
      return false;
    }

    return Object.prototype.hasOwnProperty.call(
      registry,
      key
    );
  }

  /* =======================================================
     7. الحصول على المصنف

     يعيد غلافًا موحدًا حتى لو لم يكن المصنف مسجلًا.
     ======================================================= */

  function get(name) {
    var key = normalizeName(name);

    if (!key) {
      return null;
    }

    var definition = registry[key];

    var base = typeof definition === "function"
      ? { classify: definition }
      : (isObject(definition) ? definition : {});

    var wrapped = {};

    /* نسخ خصائص المصنف دون تعديل الأصل */
    Object.keys(base).forEach(function (prop) {
      wrapped[prop] = base[prop];
    });

    wrapped.version =
      wrapped.version ||
      engine.version ||
      "V1.4.3";

    wrapped.storeName = key;

    /* ضمان وجود rules كمصفوفة */
    if (!Array.isArray(wrapped.rules)) {
      wrapped.rules = [];
    }

    /* =====================================================
       التصنيف:
       1. المصنف المسجل.
       2. محرك التصنيف الأصلي.
       3. null إذا لم تتوفر طريقة تصنيف.
       ===================================================== */

    wrapped.classify = function (record) {

      var registeredClassifier = typeof definition === "function"
        ? definition
        : definition && definition.classify;
      if (typeof registeredClassifier === "function") {
        return registeredClassifier.call(definition, record);
      }

      if (
        engine &&
        typeof engine.classifyRecord === "function"
      ) {
        return engine.classifyRecord(
          record,
          key
        );
      }

      if (
        engine &&
        typeof engine.classify === "function"
      ) {
        return engine.classify(
          record,
          key
        );
      }

      return null;
    };

    return wrapped;
  }

  /* =======================================================
     8. إنشاء الواجهة الموحدة
     ======================================================= */

  var unified = {};

  /* نقل وظائف المحرك الأصلي */
  Object.keys(engine).forEach(function (prop) {
    if (
      prop === "registry" ||
      prop === "register" ||
      prop === "get" ||
      prop === "has"
    ) {
      return;
    }

    unified[prop] = engine[prop];
  });

  /* واجهة السجل المركزي */
  unified.registry = registry;
  unified.register = register;
  unified.get = get;
  unified.has = has;

  unified.bridgeVersion = "V1.4.3";

  unified.version =
    engine.version ||
    "V1.4.3";

  /* =======================================================
     9. توحيد المراجع
     ======================================================= */

  G.MedicalClassifiers = unified;
  G.App.MedicalClassifiers = unified;

  if (typeof window !== "undefined") {
    window.MedicalClassifiers = unified;
  }

  /* =======================================================
     10. تسجيل حالة الجسر
     ======================================================= */

  G.__MedicalClassifiersBridge = {
    version: "V1.4.3",
    ready: true,
    engineAvailable: true,
    registry: registry
  };

  G.__MedicalClassifiersBridgeLoaded = true;

  console.log(
    "[MedicalClassifiers Bridge] V1.4.3 loaded",
    "Engine:", engine.version,
    "Registry:", Object.keys(registry).length
  );

})(typeof globalThis !== "undefined"
  ? globalThis
  : window);
