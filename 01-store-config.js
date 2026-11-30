/* =========================================================
   01-store-config.js — V17.7.3
   إعدادات فقط: النسخة، المقاسات، تعريف الأقسام STORES
   يُحمّل أولاً
   ========================================================= */
(function () {
  "use strict";
  const G = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  G.App = G.App || {};
  G.App.StoreConfig = {
    VERSION: "17.7.3",
    PAGE_SIZE: 30,
    MAX_DEPTH: 5,
    MAX_SEARCH_DEPTH: 5,
    STYLE_ID: "storeV1773Styles",
    STORES: {
  	  drugs: { title: "الأدوية والمستحضرات", icon: "💊", primary: ["category"], secondary: ["mainGroup","mainGroupAr","subcategory","subCategory","subCategoryName"], tertiary: ["subgroup","subgroupName","detail","pharmacologicalClass","drugClass","therapeuticClass","chemicalClass","mechanismClass"] },
      diseases: { title: "الأمراض والتشخيصات", icon: "🧬", primary: ["bodySystem","system","category","specialty"], secondary: ["subcategory","subCategory","diseaseGroup","classification"], tertiary: ["subgroup","subClassification"] },
      symptoms: { title: "الأعراض والعلامات", icon: "🩺", primary: ["bodySystem","system","category"], secondary: ["subcategory","symptomType","type"], tertiary: ["subgroup"] },
      tests: { title: "الفحوصات المخبرية", icon: "🧪", primary: ["category","testCategory","specimen"], secondary: ["subcategory","testType","type"], tertiary: ["subgroup"] },
      imaging: { title: "الأشعة والتصوير الطبي", icon: "🩻", primary: ["category","modality","bodyRegion"], secondary: ["subcategory","bodyRegion","type"], tertiary: ["subgroup"] },
      procedures: { title: "الإجراءات الطبية", icon: "🛠️", primary: ["category","procedureType","specialty"], secondary: ["subcategory","procedureGroup","type"], tertiary: ["subgroup"] },
      drugInteractions: { title: "التداخلات الدوائية", icon: "⚠️", primary: ["category","interactionType","severity"], secondary: ["subcategory","mechanism"], tertiary: ["subgroup"] },
      redFlags: { title: "العلامات الخطرة", icon: "🚨", primary: ["category","urgency","severity"], secondary: ["subcategory","bodySystem","type"], tertiary: ["subgroup"] },
      rules: { title: "القواعد الإرشادية", icon: "📋", primary: ["category","specialty"], secondary: ["subcategory","ruleType","type"], tertiary: ["subgroup"] },
      sources: { title: "المراجع والمصادر", icon: "📚", primary: ["category","sourceType"], secondary: ["subcategory","publisher","type"], tertiary: ["subgroup"] },
      specialties: { title: "التخصصات الطبية", icon: "🏥", primary: ["parentSpecialty","category"], secondary: ["subcategory","subSpecialty","type"], tertiary: ["subgroup"] },
      clinicalCases: { title: "الحالات السريرية", icon: "📁", primary: ["category","specialty","diagnosis"], secondary: ["subcategory","caseType","type"], tertiary: ["subgroup"] },
      bookmarks: { title: "المفضلة", icon: "🔖", primary: ["category"], secondary: ["subcategory","type"], tertiary: ["subgroup"] }
    }
  };
})();
