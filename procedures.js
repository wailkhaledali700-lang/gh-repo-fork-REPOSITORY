/* تصنيف الإجراءات الطبية */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("procedures", {
    field: "procedureCategory",
    existingFields: [
      "procedureCategory",
      "category",
      "procedureType",
      "specialty"
    ],
    fallback: "إجراءات عامة",
    rules: [
      ["إجراءات الجراحة", [
        "جراحة", "عملية", "شق", "استئصال", "surgery", "operation"
      ]],
      ["إجراءات القسطرة", [
        "قسطرة", "قلب", "stent", "catheterization"
      ]],
      ["إجراءات التنفس", [
        "تنفس", "تنبيب", "أكسجين", "intubation", "ventilation"
      ]],
      ["إجراءات التخدير", [
        "تخدير", "بنج", "anesthesia"
      ]],
      ["إجراءات الإسعاف", [
        "إسعاف", "إنعاش", "cpr", "emergency"
      ]]
    ]
  });

})(window);