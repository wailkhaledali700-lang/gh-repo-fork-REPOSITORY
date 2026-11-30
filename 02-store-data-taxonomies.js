/* =========================================================
   02-store-data-taxonomies.js — V17.7.3
   بيانات التصنيف العامة فقط — لا منطق عرض هنا
   مستخرجة من الملف الأصلي (سطور 202-490 تقريباً)
   يُحمّل بعد 01-store-config.js وقبل ملف العرض
   ========================================================= */
(function () {
  "use strict";
  const G = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  G.App = G.App || {};
  G.App.StoreData = G.App.StoreData || {};

  // --- GENERIC_TAXONOMIES: منسّقة الآن (كانت سطراً واحداً مضغوطاً بطول ~20 ألف حرف) ---
  G.App.StoreData.GENERIC_TAXONOMIES = {
  "tests": [
    {
      "code": "blood",
      "name_ar": "الدم وأمراض الدم",
      "name_en": "Hematology",
      "count": 110,
      "subcategories": [
        {
          "name_ar": "تعداد الدم الكامل",
          "name_en": "",
          "count": 35
        },
        {
          "name_ar": "سرعة الترسيب والتخثر",
          "name_en": "",
          "count": 25
        },
        {
          "name_ar": "فصائل الدم والتوافق",
          "name_en": "",
          "count": 20
        },
        {
          "name_ar": "فقر الدم والهيموغلوبين",
          "name_en": "",
          "count": 18
        },
        {
          "name_ar": "أمراض الدم والنخاع",
          "name_en": "",
          "count": 12
        }
      ]
    },
    {
      "code": "biochem",
      "name_ar": "الكيمياء الحيوية",
      "name_en": "Biochemistry",
      "count": 95,
      "subcategories": [
        {
          "name_ar": "وظائف الكبد",
          "name_en": "",
          "count": 22
        },
        {
          "name_ar": "وظائف الكلى والشوارد",
          "name_en": "",
          "count": 22
        },
        {
          "name_ar": "السكر والدهون",
          "name_en": "",
          "count": 20
        },
        {
          "name_ar": "الإنزيمات والبروتينات",
          "name_en": "",
          "count": 16
        },
        {
          "name_ar": "الفيتامينات والمعادن",
          "name_en": "",
          "count": 15
        }
      ]
    },
    {
      "code": "hormones",
      "name_ar": "الهرمونات والغدد",
      "name_en": "Hormones",
      "count": 70,
      "subcategories": [
        {
          "name_ar": "الغدة الدرقية",
          "name_en": "",
          "count": 20
        },
        {
          "name_ar": "السكري والبنكرياس",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "الهرمونات التناسلية",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "الغدة الكظرية والنخامية",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "هرمونات النمو والعظام",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "immuno",
      "name_ar": "المناعة والأمصال",
      "name_en": "Immunology",
      "count": 60,
      "subcategories": [
        {
          "name_ar": "الأجسام المضادة",
          "name_en": "",
          "count": 20
        },
        {
          "name_ar": "الحساسية",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "أمراض المناعة الذاتية",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "التهاب الكبد الفيروسي",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "micro",
      "name_ar": "الأحياء الدقيقة",
      "name_en": "Microbiology",
      "count": 75,
      "subcategories": [
        {
          "name_ar": "زراعة الدم",
          "name_en": "",
          "count": 20
        },
        {
          "name_ar": "زراعة البول",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "زراعة البراز والمسحات",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "حساسية المضادات",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "الطفيليات والفطريات",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "fluids",
      "name_ar": "البول والبراز وسوائل الجسم",
      "name_en": "Fluids",
      "count": 55,
      "subcategories": [
        {
          "name_ar": "تحليل البول",
          "name_en": "",
          "count": 20
        },
        {
          "name_ar": "تحليل البراز",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "السائل النخاعي",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "سوائل الجنب والبطن",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "tumor",
      "name_ar": "واسمات الأورام",
      "name_en": "Tumor Markers",
      "count": 35,
      "subcategories": [
        {
          "name_ar": "واسمات البروستات والقولون",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "واسمات الكبد والبنكرياس",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "واسمات النساء",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "genetic",
      "name_ar": "الوراثة والجينات",
      "name_en": "Genetics",
      "count": 25,
      "subcategories": [
        {
          "name_ar": "تحاليل وراثية",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "فحص الأجنة والتشوهات",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "tox",
      "name_ar": "السموم والمخدرات ومستوى الأدوية",
      "name_en": "Toxicology",
      "count": 25,
      "subcategories": [
        {
          "name_ar": "مستوى الأدوية",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "السموم والمخدرات",
          "name_en": "",
          "count": 13
        }
      ]
    },
    {
      "code": "pregnancy",
      "name_ar": "الحمل والخصوبة",
      "name_en": "Pregnancy Fertility",
      "count": 24,
      "subcategories": [
        {
          "name_ar": "هرمون الحمل HCG",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "فحوصات الخصوبة",
          "name_en": "",
          "count": 12
        }
      ]
    }
  ],
  "imaging": [
    {
      "code": "xray",
      "name_ar": "الأشعة السينية X-Ray",
      "name_en": "X-Ray",
      "count": 35,
      "subcategories": [
        {
          "name_ar": "أشعة الصدر",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "أشعة العظام والمفاصل",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "أشعة البطن والحوض",
          "name_en": "",
          "count": 11
        }
      ]
    },
    {
      "code": "ct",
      "name_ar": "التصوير المقطعي CT",
      "name_en": "CT Scan",
      "count": 30,
      "subcategories": [
        {
          "name_ar": "مقطعي الدماغ",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "مقطعي الصدر",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "مقطعي البطن والحوض",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "mri",
      "name_ar": "الرنين المغناطيسي MRI",
      "name_en": "MRI",
      "count": 30,
      "subcategories": [
        {
          "name_ar": "رنين الدماغ",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "رنين العمود الفقري",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "رنين المفاصل والعضلات",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "us",
      "name_ar": "الموجات فوق الصوتية",
      "name_en": "Ultrasound",
      "count": 35,
      "subcategories": [
        {
          "name_ar": "سونار البطن",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "سونار الحمل",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "سونار القلب والأوعية",
          "name_en": "",
          "count": 11
        }
      ]
    },
    {
      "code": "nuclear",
      "name_ar": "الطب النووي",
      "name_en": "Nuclear Medicine",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "مسح العظام",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "مسح الغدة الدرقية",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "interventional",
      "name_ar": "التصوير التداخلي والقسطرة",
      "name_en": "Interventional",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "قسطرة القلب",
          "name_en": "",
          "count": 8
        },
        {
          "name_ar": "قسطرة الأوعية",
          "name_en": "",
          "count": 7
        }
      ]
    },
    {
      "code": "breast",
      "name_ar": "تصوير الثدي والنساء",
      "name_en": "Breast Imaging",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "ماموغرام",
          "name_en": "",
          "count": 6
        },
        {
          "name_ar": "سونار الثدي",
          "name_en": "",
          "count": 4
        }
      ]
    },
    {
      "code": "dental",
      "name_ar": "تصوير الأسنان والوجه",
      "name_en": "Dental Imaging",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "بانوراما الأسنان",
          "name_en": "",
          "count": 6
        },
        {
          "name_ar": "أشعة الوجه والجيوب",
          "name_en": "",
          "count": 4
        }
      ]
    }
  ],
  "procedures": [
    {
      "code": "cardio",
      "name_ar": "القلب والقسطرة",
      "name_en": "Cardiac Procedures",
      "count": 20,
      "subcategories": [
        {
          "name_ar": "قسطرة القلب",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "تركيب منظم ضربات",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "إجراءات القلب الأخرى",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "gi",
      "name_ar": "الجهاز الهضمي والمناظير",
      "name_en": "GI Endoscopy",
      "count": 25,
      "subcategories": [
        {
          "name_ar": "منظار المعدة",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "منظار القولون",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "منظار القنوات الصفراوية",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "resp",
      "name_ar": "الجهاز التنفسي",
      "name_en": "Respiratory Procedures",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "منظار الشعب",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "بزل الجنب",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "surgery",
      "name_ar": "الجراحة العامة والجروح",
      "name_en": "General Surgery",
      "count": 20,
      "subcategories": [
        {
          "name_ar": "جراحة البطن",
          "name_en": "",
          "count": 8
        },
        {
          "name_ar": "العناية بالجروح",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "الخزعات",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "msk",
      "name_ar": "العظام والمفاصل",
      "name_en": "Orthopedic Procedures",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "حقن المفاصل",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "جبس وتثبيت",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "renal",
      "name_ar": "الكلى والمسالك والغسيل",
      "name_en": "Renal Procedures",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "غسيل الكلى",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "قسطرة بولية",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "obgyn",
      "name_ar": "النساء والتوليد",
      "name_en": "OB-GYN Procedures",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "إجراءات الولادة",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "إجراءات النساء",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "ent_eye",
      "name_ar": "العيون والأنف والأذن",
      "name_en": "Eye ENT Procedures",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "إجراءات العيون",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "إجراءات الأنف والأذن",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "derm",
      "name_ar": "الجلد والتجميل",
      "name_en": "Dermatology Procedures",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "خزعة الجلد",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "إجراءات الجلد",
          "name_en": "",
          "count": 5
        }
      ]
    }
  ],
  "symptoms": [
    {
      "code": "neuro",
      "name_ar": "الجهاز العصبي",
      "name_en": "Neurological Symptoms",
      "count": 45,
      "subcategories": [
        {
          "name_ar": "صداع ودوخة",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "تنميل وخدر",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "ضعف وحركة",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "نوبات وإغماء",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "cardio",
      "name_ar": "القلب والأوعية",
      "name_en": "Cardiac Symptoms",
      "count": 35,
      "subcategories": [
        {
          "name_ar": "ألم الصدر",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "خفقان",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "تورم وضيق",
          "name_en": "",
          "count": 13
        }
      ]
    },
    {
      "code": "resp",
      "name_ar": "الجهاز التنفسي",
      "name_en": "Respiratory Symptoms",
      "count": 35,
      "subcategories": [
        {
          "name_ar": "سعال",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "ضيق النفس",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "بلغم وصفير",
          "name_en": "",
          "count": 11
        }
      ]
    },
    {
      "code": "gi",
      "name_ar": "الجهاز الهضمي",
      "name_en": "GI Symptoms",
      "count": 45,
      "subcategories": [
        {
          "name_ar": "ألم البطن",
          "name_en": "",
          "count": 15
        },
        {
          "name_ar": "غثيان وقيء",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "إسهال وإمساك",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "نزيف هضمي",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "renal",
      "name_ar": "الجهاز البولي والتناسلي",
      "name_en": "Renal Symptoms",
      "count": 25,
      "subcategories": [
        {
          "name_ar": "حرقة بول",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "دم في البول",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "ألم الخاصرة",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "derm",
      "name_ar": "الجلد",
      "name_en": "Skin Symptoms",
      "count": 30,
      "subcategories": [
        {
          "name_ar": "حكة",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "طفح",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "تساقط شعر وتغير لون",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "msk",
      "name_ar": "العضلات والعظام",
      "name_en": "MSK Symptoms",
      "count": 30,
      "subcategories": [
        {
          "name_ar": "ألم المفاصل",
          "name_en": "",
          "count": 12
        },
        {
          "name_ar": "ألم الظهر",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "تورم المفاصل",
          "name_en": "",
          "count": 8
        }
      ]
    },
    {
      "code": "general",
      "name_ar": "الأعراض العامة والحمى",
      "name_en": "General Symptoms",
      "count": 30,
      "subcategories": [
        {
          "name_ar": "حمى",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "تعب وإرهاق",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "فقدان وزن وشهية",
          "name_en": "",
          "count": 10
        }
      ]
    },
    {
      "code": "psych",
      "name_ar": "النفسية",
      "name_en": "Psych Symptoms",
      "count": 20,
      "subcategories": [
        {
          "name_ar": "قلق",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "اكتئاب",
          "name_en": "",
          "count": 7
        },
        {
          "name_ar": "أرق",
          "name_en": "",
          "count": 6
        }
      ]
    },
    {
      "code": "ent_eye",
      "name_ar": "العيون والأنف والأذن",
      "name_en": "Eye ENT Symptoms",
      "count": 25,
      "subcategories": [
        {
          "name_ar": "ألم العين وضعف نظر",
          "name_en": "",
          "count": 10
        },
        {
          "name_ar": "ألم الأذن وطنين",
          "name_en": "",
          "count": 8
        },
        {
          "name_ar": "انسداد أنف وجيوب",
          "name_en": "",
          "count": 7
        }
      ]
    }
  ],
  "redFlags": [
    {
      "code": "cardio",
      "name_ar": "القلب",
      "name_en": "Cardiac Red Flags",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "ألم صدر حاد",
          "name_en": "",
          "count": 8
        },
        {
          "name_ar": "إغماء وخفقان شديد",
          "name_en": "",
          "count": 7
        }
      ]
    },
    {
      "code": "neuro",
      "name_ar": "الأعصاب",
      "name_en": "Neuro Red Flags",
      "count": 15,
      "subcategories": [
        {
          "name_ar": "شلل مفاجئ",
          "name_en": "",
          "count": 8
        },
        {
          "name_ar": "تشنج وغيبوبة",
          "name_en": "",
          "count": 7
        }
      ]
    },
    {
      "code": "resp",
      "name_ar": "التنفسي",
      "name_en": "Respiratory Red Flags",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "ضيق نفس شديد",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "نزيف من الفم",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "gi",
      "name_ar": "الهضمي",
      "name_en": "GI Red Flags",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "قيء دموي",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "ألم بطن شديد",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "bleeding",
      "name_ar": "النزيف",
      "name_en": "Bleeding Red Flags",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "نزيف حاد",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "كدمات ونزيف غير مبرر",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "peds",
      "name_ar": "الأطفال",
      "name_en": "Pediatric Red Flags",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "حمى عند حديثي الولادة",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "جفاف وتشنج عند الأطفال",
          "name_en": "",
          "count": 5
        }
      ]
    },
    {
      "code": "obgyn",
      "name_ar": "الحمل",
      "name_en": "Pregnancy Red Flags",
      "count": 10,
      "subcategories": [
        {
          "name_ar": "نزيف في الحمل",
          "name_en": "",
          "count": 5
        },
        {
          "name_ar": "تسمم حمل",
          "name_en": "",
          "count": 5
        }
      ]
    }
  ]
};

  // --- GENERIC_FALLBACK: تسمية العرض الموحّدة "أخرى" ---
  G.App.StoreData.GENERIC_FALLBACK = {
  "tests": "فحوصات أخرى",
  "imaging": "أشعة أخرى",
  "procedures": "إجراءات أخرى",
  "symptoms": "أعراض أخرى",
  "redFlags": "علامات أخرى",
  "drugInteractions": "تداخلات أخرى",
  "rules": "قواعد أخرى",
  "sources": "مصادر أخرى",
  "specialties": "تخصصات أخرى",
  "clinicalCases": "حالات أخرى"
};

const TESTS_ENGLISH_MAP = {
    "cardiology": ["الكيمياء الحيوية", "الإنزيمات والبروتينات"],
    "chemistry": ["الكيمياء الحيوية", "وظائف الكبد"],
    "dermatology": ["المناعة والأمصال", "الأجسام المضادة"],
    "ent": ["المناعة والأمصال", "الأجسام المضادة"],
    "gastrointestinal": ["الكيمياء الحيوية", "الإنزيمات والبروتينات"],
    "general": ["الكيمياء الحيوية", "الفيتامينات والمعادن"],
    "genetic": ["الوراثة والجينات", "تحاليل وراثية"],
    "genetics": ["الوراثة والجينات", "تحاليل وراثية"],
    "gynecology": ["الحمل والخصوبة", "فحوصات الخصوبة"],
    "hematology": ["الدم وأمراض الدم", "تعداد الدم الكامل"],
    "heme": ["الدم وأمراض الدم", "تعداد الدم الكامل"],
    "hormones": ["الهرمونات والغدد", "الغدة الدرقية"],
    "hormone": ["الهرمونات والغدد", "الغدة الدرقية"],
    "imaging": ["الفحوصات الخاصة", "تصوير تشخيصي داخل الفحوصات"],
    "immunology": ["المناعة والأمصال", "الأجسام المضادة"],
    "immuno": ["المناعة والأمصال", "الأجسام المضادة"],
    "iron": ["الدم وأمراض الدم", "فقر الدم والهيموغلوبين"],
    "lipids": ["الكيمياء الحيوية", "السكر والدهون"],
    "lipid": ["الكيمياء الحيوية", "السكر والدهون"],
    "microbiology": ["الأحياء الدقيقة", "زراعة الدم"],
    "micro": ["الأحياء الدقيقة", "زراعة الدم"],
    "neurology": ["الكيمياء الحيوية", "الإنزيمات والبروتينات"],
    "neuro": ["الكيمياء الحيوية", "الإنزيمات والبروتينات"],
    "oncology": ["واسمات الأورام", "واسمات البروستات والقولون"],
    "ophthalmology": ["المناعة والأمصال", "الأجسام المضادة"],
    "pancreas": ["الكيمياء الحيوية", "السكر والدهون"],
    "pediatrics": ["الدم وأمراض الدم", "تعداد الدم الكامل"],
    "peds": ["الدم وأمراض الدم", "تعداد الدم الكامل"],
    "psychiatry": ["السموم والمخدرات ومستوى الأدوية", "مستوى الأدوية"],
    "psych": ["السموم والمخدرات ومستوى الأدوية", "مستوى الأدوية"],
    "reproductive": ["الحمل والخصوبة", "فحوصات الخصوبة"],
    "respiratory": ["الأحياء الدقيقة", "زراعة الدم"],
    "resp": ["الأحياء الدقيقة", "زراعة الدم"],
    "rheumatology": ["المناعة والأمصال", "أمراض المناعة الذاتية"],
    "screening": ["الكيمياء الحيوية", "الفيتامينات والمعادن"],
    "toxicology": ["السموم والمخدرات ومستوى الأدوية", "السموم والمخدرات"],
    "tox": ["السموم والمخدرات ومستوى الأدوية", "السموم والمخدرات"],
    "urology": ["البول والبراز وسوائل الجسم", "تحليل البول"],
    "urine": ["البول والبراز وسوائل الجسم", "تحليل البول"],
    "vitamins": ["الكيمياء الحيوية", "الفيتامينات والمعادن"],
    "vitamin": ["الكيمياء الحيوية", "الفيتامينات والمعادن"]
  };

  const TESTS_PACKAGE_MAP = [
    ["hematology", "الدم وأمراض الدم", "تعداد الدم الكامل"],
    ["cbc", "الدم وأمراض الدم", "تعداد الدم الكامل"],
    ["heme", "الدم وأمراض الدم", "تعداد الدم الكامل"],
    ["chemistry", "الكيمياء الحيوية", "وظائف الكبد"],
    ["organs", "الكيمياء الحيوية", "وظائف الكلى والشوارد"],
    ["rft", "الكيمياء الحيوية", "وظائف الكلى والشوارد"],
    ["hormones", "الهرمونات والغدد", "الغدة الدرقية"],
    ["hormone", "الهرمونات والغدد", "الغدة الدرقية"],
    ["immunology", "المناعة والأمصال", "الأجسام المضادة"],
    ["immuno", "المناعة والأمصال", "الأجسام المضادة"],
    ["microbiology", "الأحياء الدقيقة", "زراعة الدم"],
    ["micro", "الأحياء الدقيقة", "زراعة الدم"],
    ["urine", "البول والبراز وسوائل الجسم", "تحليل البول"],
    ["stool", "البول والبراز وسوائل الجسم", "تحليل البراز"],
    ["urine_stole", "البول والبراز وسوائل الجسم", "تحليل البول"],
    ["tumor", "واسمات الأورام", "واسمات البروستات والقولون"],
    ["oncology", "واسمات الأورام", "واسمات البروستات والقولون"],
    ["genetic", "الوراثة والجينات", "تحاليل وراثية"],
    ["tox", "السموم والمخدرات ومستوى الأدوية", "السموم والمخدرات"],
    ["pregnancy", "الحمل والخصوبة", "هرمون الحمل HCG"],
    ["psych_pregnancy", "الحمل والخصوبة", "هرمون الحمل HCG"],
    ["imaging", "الفحوصات الخاصة", "تصوير تشخيصي داخل الفحوصات"]
  ];

  const TESTS_ARABIC_MERGE = {
    "ميكروبيولوجيا - البكتيريا": ["الأحياء الدقيقة", "زراعة الدم"],
    "ميكروبيولوجيا - الطفيليات": ["الأحياء الدقيقة", "الطفيليات والفطريات"],
    "ميكروبيولوجيا - الفيروسات": ["الأحياء الدقيقة", "زراعة الدم"],
    "ميكروبيولوجيا": ["الأحياء الدقيقة", "زراعة الدم"],
    "فحوصات البراز": ["البول والبراز وسوائل الجسم", "تحليل البراز"],
    "فحوصات أخرى": null,
    "الفحوصات الخاصة": ["الفحوصات الخاصة", "تصوير تشخيصي داخل الفحوصات"],
    "الفحوصات النفسية": ["السموم والمخدرات ومستوى الأدوية", "مستوى الأدوية"],
    "الأشعة": ["الفحوصات الخاصة", "تصوير تشخيصي داخل الفحوصات"],
    "الأشعة (تشخيصي)": ["الفحوصات الخاصة", "تصوير تشخيصي داخل الفحوصات"],
    "الأشعة التشخيصية": ["الفحوصات الخاصة", "تصوير تشخيصي داخل الفحوصات"],
    "الإنجاب": ["الحمل والخصوبة", "فحوصات الخصوبة"],
    "البنكرياس": ["الكيمياء الحيوية", "السكر والدهون"],
    "التخثر": ["الدم وأمراض الدم", "سرعة الترسيب والتخثر"],
    "الحديد": ["الدم وأمراض الدم", "فقر الدم والهيموغلوبين"],
    "الدهون": ["الكيمياء الحيوية", "السكر والدهون"],
    "الفحص الشامل": ["الكيمياء الحيوية", "الفيتامينات والمعادن"],
    "الفيتامينات": ["الكيمياء الحيوية", "الفيتامينات والمعادن"],
    "القلب والأوعية": ["الكيمياء الحيوية", "الإنزيمات والبروتينات"],
    "الميكروبيولوجيا": ["الأحياء الدقيقة", "زراعة الدم"],
    "ميكروبيولوجيا": ["الأحياء الدقيقة", "زراعة الدم"]
  };

  function distributeOtherTests(record) {
    var txt = "";
    try {
      var parts = [];
      for (var k in record) { if (typeof record[k] === "string" && record[k].length < 120) parts.push(record[k]); }
      txt = norm(parts.join(" "));
    } catch (e) {}
    if (!txt) return ["الكيمياء الحيوية", "الفيتامينات والمعادن"];
    if (txt.indexOf("دم") !== -1 || txt.indexOf("هيموغلوبين") !== -1 || txt.indexOf("تخثر") !== -1 || txt.indexOf("حديد") !== -1 || txt.indexOf("فقر") !== -1 || txt.indexOf("cbc") !== -1) return ["الدم وأمراض الدم", "تعداد الدم الكامل"];
    if (txt.indexOf("بول") !== -1 || txt.indexOf("براز") !== -1 || txt.indexOf("سائل") !== -1) return ["البول والبراز وسوائل الجسم", "تحليل البول"];
    if (txt.indexOf("هرمون") !== -1 || txt.indexOf("درقية") !== -1 || txt.indexOf("كظرية") !== -1 || txt.indexOf("نمو") !== -1) return ["الهرمونات والغدد", "الغدة الدرقية"];
    if (txt.indexOf("مناعة") !== -1 || txt.indexOf("اجسام") !== -1 || txt.indexOf("حساسية") !== -1 || txt.indexOf("التهاب كبد") !== -1) return ["المناعة والأمصال", "الأجسام المضادة"];
    if (txt.indexOf("زراعة") !== -1 || txt.indexOf("بكتيريا") !== -1 || txt.indexOf("طفيلي") !== -1 || txt.indexOf("فيروس") !== -1 || txt.indexOf("ميكروب") !== -1) return ["الأحياء الدقيقة", "زراعة الدم"];
    if (txt.indexOf("ورم") !== -1 || txt.indexOf("بروستات") !== -1 || txt.indexOf("سرطان") !== -1) return ["واسمات الأورام", "واسمات البروستات والقولون"];
    if (txt.indexOf("جين") !== -1 || txt.indexOf("وراثة") !== -1) return ["الوراثة والجينات", "تحاليل وراثية"];
    if (txt.indexOf("سم") !== -1 || txt.indexOf("مخدر") !== -1 || txt.indexOf("دواء") !== -1) return ["السموم والمخدرات ومستوى الأدوية", "السموم والمخدرات"];
    if (txt.indexOf("حمل") !== -1 || txt.indexOf("خصوبة") !== -1 || txt.indexOf("انجاب") !== -1) return ["الحمل والخصوبة", "هرمون الحمل HCG"];
    if (txt.indexOf("كبد") !== -1 || txt.indexOf("كلى") !== -1 || txt.indexOf("سكر") !== -1 || txt.indexOf("دهون") !== -1 || txt.indexOf("فيتامين") !== -1 || txt.indexOf("كيمياء") !== -1 || txt.indexOf("انزيم") !== -1 || txt.indexOf("بروتين") !== -1 || txt.indexOf("شامل") !== -1 || txt.indexOf("بنكرياس") !== -1 || txt.indexOf("قلب") !== -1) return ["الكيمياء الحيوية", "وظائف الكبد"];
    return ["الكيمياء الحيوية", "الفيتامينات والمعادن"];
  }

  const ORGAN_ENGLISH_MAP = {
    "cardiology": "القلب والأوعية",
    "cardiac": "القلب والأوعية",
    "heart": "القلب والأوعية",
    "dermatology": "الجلد",
    "skin": "الجلد",
    "ent": "الأنف والأذن والحنجرة",
    "ear": "الأنف والأذن والحنجرة",
    "gastrointestinal": "الجهاز الهضمي",
    "gastro": "الجهاز الهضمي",
    "gi": "الجهاز الهضمي",
    "general": "الفحوصات العامة",
    "genetic": "الوراثة والجينات",
    "genetics": "الوراثة والجينات",
    "gynecology": "النساء والولادة",
    "gyn": "النساء والولادة",
    "hematology": "الدم وأمراض الدم",
    "heme": "الدم وأمراض الدم",
    "hormones": "الهرمونات والغدد",
    "hormone": "الهرمونات والغدد",
    "imaging": "التصوير التشخيصي",
    "immunology": "المناعة والأمصال",
    "immuno": "المناعة والأمصال",
    "iron": "الدم وأمراض الدم",
    "lipids": "الجهاز الهضمي",
    "microbiology": "الأحياء الدقيقة",
    "micro": "الأحياء الدقيقة",
    "neurology": "الجهاز العصبي",
    "neuro": "الجهاز العصبي",
    "oncology": "الأورام",
    "ophthalmology": "العيون",
    "eye": "العيون",
    "pancreas": "الجهاز الهضمي",
    "pediatrics": "الأطفال",
    "peds": "الأطفال",
    "psychiatry": "الطب النفسي",
    "psych": "الطب النفسي",
    "reproductive": "النساء والولادة",
    "respiratory": "الجهاز التنفسي",
    "resp": "الجهاز التنفسي",
    "rheumatology": "المناعة والأمصال",
    "screening": "الفحوصات العامة",
    "toxicology": "السموم والمخدرات",
    "tox": "السموم والمخدرات",
    "urology": "الكلى والمسالك البولية",
    "urine": "الكلى والمسالك البولية",
    "vitamins": "الهرمونات والغدد",
    "orthopedics": "العظام والمفاصل",
    "ortho": "العظام والمفاصل",
    "pulmonology": "الجهاز التنفسي",
    "nephrology": "الكلى والمسالك البولية",
    "hepatology": "الجهاز الهضمي"
  };

  const ARABIC_MERGE_ALL = {
    "ميكروبيولوجيا": "الأحياء الدقيقة",
    "الميكروبيولوجيا": "الأحياء الدقيقة",
    "الأشعة": "التصوير التشخيصي",
    "الأشعة (تشخيصي)": "التصوير التشخيصي",
    "فحوصات أخرى": null,
    "إجراءات أخرى": null,
    "أعراض أخرى": null,
    "أخرى": null,
    "فحوصات البراز": "البول والبراز وسوائل الجسم",
    "الفحص الشامل": "الفحوصات العامة",
    "الإنجاب": "النساء والولادة",
    "البنكرياس": "الجهاز الهضمي",
    "التخثر": "الدم وأمراض الدم",
    "الحديد": "الدم وأمراض الدم",
    "الدهون": "الجهاز الهضمي",
    "الفيتامينات": "الهرمونات والغدد",
    "القلب": "القلب والأوعية"
  };

  function organPathFor(record, storeName) {
    var catRaw = "";
    try { catRaw = String(record && (record.category || record.bodySystem || "") || "").trim(); } catch (e) {}
    var catLow = catRaw.toLowerCase();
    if (catLow && ORGAN_ENGLISH_MAP[catLow]) {
      return [ORGAN_ENGLISH_MAP[catLow]];
    }
    if (catRaw && ARABIC_MERGE_ALL[catRaw]) {
      return [ARABIC_MERGE_ALL[catRaw]];
    }
    if (catRaw && ARABIC_MERGE_ALL[catRaw] === null) {
      return [];
    }
    return [];
  }

  function testsPathFor(record) {
    var pkg = "";
    try { pkg = String(record && (record._packagePath || record._packageId || "") || "").toLowerCase(); } catch (e) {}
    for (var i = 0; i < TESTS_PACKAGE_MAP.length; i++) {
      if (pkg.indexOf(TESTS_PACKAGE_MAP[i][0]) !== -1) {
        return [TESTS_PACKAGE_MAP[i][1], TESTS_PACKAGE_MAP[i][2]];
      }
    }
    var cat = "";
    try { cat = String(record && (record.category || record.testCategory || record.bodySystem || "") || "").toLowerCase().trim(); } catch (e) {}
    if (cat && TESTS_ENGLISH_MAP[cat]) {
      return TESTS_ENGLISH_MAP[cat];
    }
    var catAr = "";
    try { catAr = String(record && (record.category || "") || "").trim(); } catch (e) {}
    if (catAr && TESTS_ARABIC_MERGE[catAr]) {
      return TESTS_ARABIC_MERGE[catAr];
    }
    if (catAr && TESTS_ARABIC_MERGE[catAr] === null) {
      return distributeOtherTests(record);
    }
    return [];
  }

  function genericTaxonomyPathFor(record, storeName) {
    var tax = GENERIC_TAXONOMIES[storeName];
    if (!tax) return [];
    var text = "";
    try {
      var parts = [];
      var fields = ["name", "title", "nameAr", "arabicName", "category", "bodySystem", "system", "specimen", "testCategory", "modality", "symptomType", "procedureType", "description", "summary"];
      for (var i = 0; i < fields.length; i++) {
        var v = record && record[fields[i]];
        if (typeof v === "string" && v) parts.push(v);
      }
      for (var k in record) {
        if (typeof record[k] === "string" && record[k].length < 120) parts.push(record[k]);
      }
      text = norm(parts.join(" "));
    } catch (e) { text = ""; }
    if (!text) return [];
    for (var s = 0; s < tax.length; s++) {
      var sys = tax[s];
      var subs = sys.subcategories || [];
      for (var j = 0; j < subs.length; j++) {
        var subName = subs[j].name_ar || "";
        var subNorm = norm(subName);
        if (!subNorm) continue;
        var words = subNorm.split(" ").filter(function(w){ return w.length > 2; });
        var hits = 0;
        for (var w = 0; w < words.length; w++) { if (text.indexOf(words[w]) !== -1) hits++; }
        if (words.length && hits >= Math.min(2, words.length)) return [sys.name_ar, subName];
        if (subNorm.length > 4 && text.indexOf(subNorm) !== -1) return [sys.name_ar, subName];
      }
    }
    for (var s2 = 0; s2 < tax.length; s2++) {
      var sys2 = tax[s2];
      var sysNorm = norm(sys2.name_ar || "");
      var sysWords = sysNorm.split(" ").filter(function(w){ return w.length > 2; });
      for (var w2 = 0; w2 < sysWords.length; w2++) {
        if (text.indexOf(sysWords[w2]) !== -1) {
          var firstSub = (sys2.subcategories && sys2.subcategories[0]) ? sys2.subcategories[0].name_ar : "عامة";
          return [sys2.name_ar, firstSub];
        }
      }
    }
    return [];
  }

  function genericFallbackFor(storeName) {
    var fb = GENERIC_FALLBACK[storeName] || "أخرى";
    return [fb, fb + " العامة"];
  }

  // تصدير الخرائط المساعدة للملف الرئيسي
  G.App.StoreData.TESTS_ENGLISH_MAP = typeof TESTS_ENGLISH_MAP !== "undefined" ? TESTS_ENGLISH_MAP : undefined;
  G.App.StoreData.TESTS_PACKAGE_MAP = typeof TESTS_PACKAGE_MAP !== "undefined" ? TESTS_PACKAGE_MAP : undefined;
  G.App.StoreData.TESTS_ARABIC_MERGE = typeof TESTS_ARABIC_MERGE !== "undefined" ? TESTS_ARABIC_MERGE : undefined;
  G.App.StoreData.ORGAN_ENGLISH_MAP = typeof ORGAN_ENGLISH_MAP !== "undefined" ? ORGAN_ENGLISH_MAP : undefined;
  G.App.StoreData.ARABIC_MERGE_ALL = typeof ARABIC_MERGE_ALL !== "undefined" ? ARABIC_MERGE_ALL : undefined;
})();

