/* تصنيف التداخلات الدوائية */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("drugInteractions", {
    field: "interactionCategory",
    existingFields: [
      "interactionCategory",
      "category",
      "severity",
      "riskLevel"
    ],
    fallback: "تداخلات أخرى",
    rules: [
      ["تداخلات خطيرة", [
        "خطير", "شديد", "ممنوع", "severe", "contraindicated"
      ]],
      ["تداخلات متوسطة", [
        "متوسط", "moderate"
      ]],
      ["تداخلات بسيطة", [
        "بسيط", "خفيف", "minor"
      ]]
    ]
  });

})(window);