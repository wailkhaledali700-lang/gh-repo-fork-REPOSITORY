/* تصنيف المصادر والمراجع */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("sources", {
    field: "sourceCategory",
    existingFields: [
      "sourceCategory",
      "category",
      "sourceType",
      "type"
    ],
    fallback: "مصادر عامة",
    rules: [
      ["كتب طبية", [
        "كتاب", "كتب", "book", "textbook"
      ]],
      ["مقالات علمية", [
        "مقال", "بحث", "article", "journal"
      ]],
      ["إرشادات طبية", [
        "إرشادات", "دليل", "guideline"
      ]],
      ["مواقع طبية", [
        "موقع", "ويب", "website", "online"
      ]]
    ]
  });

})(window);