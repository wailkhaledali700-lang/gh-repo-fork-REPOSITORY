/* تصنيف الأعراض */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("symptoms", {
    field: "bodySystem",
    existingFields: [
      "bodySystem",
      "system",
      "category",
      "specialty"
    ],
    fallback: "أعراض عامة",
    rules: [
      ["أعراض الجهاز التنفسي", [
        "سعال", "ضيق تنفس", "صفير", "زلة", "تنفس", "cough"
      ]],
      ["أعراض الجهاز الهضمي", [
        "غثيان", "قيء", "إسهال", "إمساك", "بطن", "حموضة", "nausea"
      ]],
      ["أعراض الجهاز العصبي", [
        "صداع", "دوخة", "دوار", "تنميل", "ضعف", "headache"
      ]],
      ["أعراض القلب والأوعية", [
        "ألم صدر", "خفقان", "ضيق", "تعب", "chest pain"
      ]],
      ["أعراض الجلد", [
        "حكة", "طفح", "بقع", "احمرار", "itching", "rash"
      ]],
      ["أعراض عامة", [
        "حرارة", "حمى", "تعب", "فقدان وزن", "fever", "fatigue"
      ]]
    ]
  });

})(window);