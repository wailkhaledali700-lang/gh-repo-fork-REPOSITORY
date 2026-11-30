/* تصنيف الحالات السريرية */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("clinicalCases", {
    field: "caseCategory",
    existingFields: [
      "caseCategory",
      "category",
      "caseType",
      "specialty"
    ],
    fallback: "حالات عامة",
    rules: [
      ["حالات طارئة", [
        "طارئ", "خطير", "فوري", "emergency"
      ]],
      ["حالات مزمنة", [
        "مزمن", "مزمنة", "chronic"
      ]],
      ["حالات أطفال", [
        "طفل", "أطفال", "pediatric"
      ]],
      ["حالات جراحية", [
        "جراحة", "عملية", "surgery"
      ]]
    ]
  });

})(window);