/* =========================================================
   00-store-shared-utils.js — أدوات Store المشتركة
   يُحمّل قبل بقية ملفات Store، ولا يضيف واجهات App عامة.
   ========================================================= */
(function (G) {
  "use strict";

  G.App = G.App || {};
  var shared = G.App.StoreShared = G.App.StoreShared || {};

  function normalizeStoreName(name) {
    if (!name) return name;
    if (name === "red_flags" || name === "redflags") return "redFlags";
    return name;
  }

  function isOrganStore(storeName) {
    return ["imaging", "procedures", "symptoms", "redFlags"].indexOf(normalizeStoreName(storeName)) !== -1;
  }

  function uniquePath(parts, maxDepth) {
    var output = [];
    var seen = Object.create(null);
    var limit = maxDepth == null ? 5 : maxDepth;
    var utils = G.App.utils || {};
    var toLabel = typeof utils.label === "function" ? utils.label : function (value) {
      return String(value == null ? "" : value).trim();
    };
    var toNorm = typeof utils.norm === "function" ? utils.norm : function (value) {
      return String(value == null ? "" : value).toLowerCase();
    };
    (parts || []).forEach(function (part) {
      var text = toLabel(part);
      var key = toNorm(text);
      if (text && key && !seen[key]) {
        seen[key] = true;
        output.push(text);
      }
    });
    return output.slice(0, limit);
  }

  shared.normalizeStoreName = normalizeStoreName;
  shared.isOrganStore = isOrganStore;
  shared.uniquePath = uniquePath;

  shared.getStoreDataMap = function (key, fallback) {
    var data = G.App.StoreData;
    return data && data[key] !== undefined ? data[key] : (fallback === undefined ? {} : fallback);
  };

  [
    ["classificationMaps", "ClassificationMaps"],
    ["genericTaxonomies", "GENERIC_TAXONOMIES"],
    ["genericFallback", "GENERIC_FALLBACK"],
    ["drugsV2Detail", "DRUGS_V2_DETAIL"],
    ["diseaseDrugLinks", "DISEASE_DRUG_LINKS"],
    ["symptomHybridLinks", "SYMPTOM_HYBRID_LINKS"]
  ].forEach(function (entry) {
    try {
      Object.defineProperty(shared, entry[0], {
        configurable: true,
        get: function () { return shared.getStoreDataMap(entry[1]); }
      });
    } catch (e) {}
  });
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : self));
