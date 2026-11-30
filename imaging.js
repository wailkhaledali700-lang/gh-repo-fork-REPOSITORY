/* تصنيف الأشعة والتصوير */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("imaging", {
    field: "imagingCategory",
    existingFields: [
      "imagingCategory",
      "category",
      "modality",
      "imagingType"
    ],
    fallback: "أشعة وتصوير عام",
    rules: [
      ["الأشعة السينية", [
        "أشعة سينية", "x ray", "x-ray", "radiograph"
      ]],
      ["الموجات فوق الصوتية", [
        "موجات", "سونار", "ultrasound", "sonography"
      ]],
      ["التصوير المقطعي", [
        "مقطعي", "ct", "computed tomography"
      ]],
      ["الرنين المغناطيسي", [
        "رنين", "mri", "magnetic resonance"
      ]],
      ["التصوير النووي", [
        "نووي", "pet", "nuclear"
      ]]
    ]
  });

})(window);