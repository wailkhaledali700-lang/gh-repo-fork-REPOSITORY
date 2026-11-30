/* تصنيف القواعد الإرشادية */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("rules", {
    field: "ruleCategory",
    existingFields: [
      "ruleCategory",
      "category",
      "ruleType",
      "domain"
    ],
    fallback: "قواعد عامة",
    rules: [
      ["قواعد التشخيص", [
        "تشخيص", "diagnosis", "criteria"
      ]],
      ["قواعد العلاج", [
        "علاج", "دواء", "treatment", "management"
      ]],
      ["قواعد الوقاية", [
        "وقاية", "وقائي", "prevention", "prophylaxis"
      ]],
      ["قواعد الإحالة", [
        "إحالة", "تحويل", "referral"
      ]]
    ]
  });

})(window);