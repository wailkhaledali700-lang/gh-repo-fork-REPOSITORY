/* تصنيف الأدوية — V3 هرمي كامل */

(function (window) {
  "use strict";

  window.MedicalClassifiers.register("drugs", {
    field: "pharmacologicalClass",
    existingFields: [
      "pharmacologicalClass",
      "drugClass",
      "therapeuticClass",
      "category",
      "classification"
    ],
    fallback: "أدوية أخرى",
    rules: [
      ["أدوية الجهاز الهضمي", [
        ["قرحة المعدة والحموضة والارتجاع", [
          ["مثبطات مضخة البروتون", [
            "أوميبرازول", "بانتوبرازول", "إيزوميبرازول", "لانسوبرازول",
            "omeprazole", "pantoprazole", "esomeprazole", "lansoprazole",
            "ppi", "proton pump"
          ]],
          ["مضادات مستقبلات الهيستامين H2", [
            "فاموتيدين", "رانيتيدين",
            "famotidine", "ranitidine", "h2 blocker"
          ]],
          ["مضادات الحموضة", [
            "مالوكس", "جافيسكون", "هيدروكسيد الألومنيوم",
            "antacid", "maalox", "gaviscon", "aluminium hydroxide"
          ]],
          ["حماية الغشاء المخاطي", [
            "سكرالفات", "ميسوبروستول", "بزموت",
            "sucralfate", "misoprostol", "bismuth"
          ]]
        ]],
        ["الغثيان والقيء ودوار الحركة", [
          ["مضادات القيء", [
            "أوندانسيترون", "ميتوكلوبراميد", "دومبيريدون",
            "ondansetron", "metoclopramide", "domperidone", "antiemetic"
          ]],
          ["أدوية دوار الحركة", [
            "سايكليزين", "ديمينهيدرينات",
            "cyclizine", "dimenhydrinate", "motion sickness"
          ]]
        ]],
        ["الإمساك والإسهال", [
          ["ملينات وعلاج الإمساك", [
            "لاكتولوز", "بسيليوم", "بيساكوديل", "سينا",
            "lactulose", "psyllium", "bisacodyl", "senna", "laxative"
          ]],
          ["أدوية الإسهال", [
            "لوبيراميد", "loperamide", "إسهال"
          ]],
          ["البروبيوتيك", [
            "بروبيوتيك", "لاكتوباسيلوس", "بيفيدوباكتيريوم",
            "probiotic", "lactobacillus", "bifidobacterium"
          ]]
        ]],
        ["الغازات والانتفاخ وعسر الهضم", [
          ["مضادات الغازات والانتفاخ", [
            "سيميثيكون", "ديميثيكون",
            "simethicone", "dimethicone", "انتفاخ", "غازات"
          ]],
          ["إنزيمات هاضمة", [
            "إنزيمات هاضمة", "أميليز", "ليباز", "بروتياز",
            "digestive enzymes", "amylase", "lipase", "protease"
          ]]
        ]],
        ["أمراض الكبد والصفراء", [
          ["أدوية الكبد", [
            "أديميتيونين", "SAMe", "يورسوديول",
            "s-adenosylmethionine", "ursodiol", "كبد", "liver"
          ]],
          ["أدوية الصفراء", [
            "أورسوديول", "أورسوديوكسي كوليك أسيد",
            "ursodeoxycholic acid", "صفراء"
          ]]
        ]],
        ["أدوية القولون", [
          ["أدوية القولون", [
            "ميسالازين", "سلفاسالازين",
            "mesalazine", "sulfasalazine", "قولون"
          ]]
        ]]
      ]],

      ["أدوية القلب والأوعية الدموية", [
        ["أدوية الضغط", [
          "أتينولول", "أملوديبين", "لوسارتان", "فالسارتان",
          "atenolol", "amlodipine", "losartan", "valsartan",
          "خافض ضغط", "antihypertensive"
        ]],
        ["أدوية الكوليسترول", [
          "أتورفاستاتين", "روسوفاستاتين", "سيمفاستاتين",
          "atorvastatin", "rosuvastatin", "simvastatin",
          "statin", "كوليسترول"
        ]],
        ["مضادات التخثر", [
          "وارفارين", "أبيكسابان", "ريفاروكسابان",
          "warfarin", "apixaban", "rivaroxaban",
          "مضاد تخثر", "anticoagulant"
        ]]
      ]],

      ["أدوية السكري", [
        ["أدوية السكري", [
          "ميتفورمين", "إنسولين", "غليمبيريد",
          "metformin", "insulin", "glimepiride",
          "سكري", "diabetes"
        ]]
      ]],

      ["أدوية الجهاز التنفسي", [
        ["أدوية الربو والانسداد الرئوي", [
          "سالبوتامول", "بوديزونيد", "إبراتروبيوم",
          "salbutamol", "budesonide", "ipratropium",
          "ربو", "asthma", "copd"
        ]]
      ]],

      ["أدوية الجهاز العصبي", [
        ["مضادات الاكتئاب", [
          "سيرترالين", "فلوكستين", "إسيتالوبرام",
          "sertraline", "fluoxetine", "escitalopram",
          "مضادات الاكتئاب", "antidepressant"
        ]],
        ["أدوية الصرع", [
          "كاربامازيبين", "فالبروات", "ليفيتيراسيتام",
          "carbamazepine", "valproate", "levetiracetam",
          "صرع", "antiepileptic"
        ]]
      ]],

      ["أدوية الحساسية", [
        ["مضادات الهيستامين", [
          "لوراتادين", "سيتيريزين", "فكسوفينادين",
          "loratadine", "cetirizine", "fexofenadine",
          "حساسية", "antihistamine"
        ]]
      ]],

      ["أدوية الهرمونات والغدد", [
        ["أدوية الغدة الدرقية", [
          "ليفوثيروكسين", "كاربيمازول",
          "levothyroxine", "carbimazole", "درقية", "thyroid"
        ]],
        ["الكورتيزون", [
          "بريدنيزولون", "ديكساميثازون",
          "prednisolone", "dexamethasone",
          "كورتيزون", "corticosteroid"
        ]]
      ]],

      ["الفيتامينات والمكملات", [
        ["فيتامينات ومعادن", [
          "فيتامين", "حديد", "كالسيوم", "زنك",
          "vitamin", "iron", "calcium", "zinc", "مكمل", "supplement"
        ]]
      ]],

      ["أدوية المناعة والالتهابات", [
        ["أدوية المناعة الذاتية", [
          "أباتاسيبت", "أداليموماب", "أزاثيوبرين", "أبريميلاست",
          "abatacept", "adalimumab", "azathioprine", "apremilast",
          "مناعة", "التهاب", "روماتيزم"
        ]]
      ]],

      ["أدوية الطوارئ والإنعاش", [
        ["أدوية الطوارئ", [
          "إبينفرين", "أدرينالين", "أدينوزين",
          "epinephrine", "adrenaline", "adenosine", "طوارئ", "إنعاش"
        ]]
      ]],

      ["أدوية الأورام", [
        ["أدوية الأورام", [
          "إرينوتيكان", "أزاسيتيدين",
          "irinotecan", "azacitidine", "سرطان", "أورام"
        ]]
      ]],

      ["أدوية التخدير", [
        ["أدوية التخدير", [
          "أتراكوريوم", "إتوميديت", "أرتيكائين",
          "atracurium", "etomidate", "articaine", "تخدير"
        ]]
      ]],

      ["أدوية باركنسون", [
        ["أدوية باركنسون", [
          "أبومورفين", "apomorphine", "باركنسون", "parkinson"
        ]]
      ]],

      ["أدوية الملاريا", [
        ["أدوية الملاريا", [
          "أرتيميثر", "لوميفانترين",
          "artemether", "lumefantrine", "ملاريا"
        ]]
      ]],

      ["أدوية عامة", []]
    ]
  });

})(window);
