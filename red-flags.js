/* تصنيف العلامات الخطرة */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("redFlags", {
    field: "urgencyCategory",
    existingFields: [
      "urgencyCategory",
      "category",
      "urgency",
      "riskLevel"
    ],
    fallback: "علامات عامة",
    rules: [
      ["علامات طارئة", [
        "طارئ", "خطير", "فوري", "emergency", "urgent"
      ]],
      ["علامات متوسطة الخطورة", [
        "متوسط", "مراقبة", "moderate"
      ]],
      ["علامات غير طارئة", [
        "غير طارئ", "بسيط", "non urgent"
      ]]
    ]
  });

})(window);