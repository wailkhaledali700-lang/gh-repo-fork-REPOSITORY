/* =========================================================
   02-store-data-classification-maps.js — V17.7.5-clean
   بيانات خرائط التصنيف + تسجيل وتحميل خرائط الأمراض والأدوية

   المسؤوليات:
   - خرائط تصنيف الفحوصات والأعضاء والأنظمة.
   - توحيد أسماء التصنيفات العربية والإنجليزية.
   - كلمات تصنيف الأدوية والأمراض.
   - تسجيل وتحميل خرائط تصنيف الأمراض والأدوية.

   لا يحتوي على:
   - محرك استخراج مسار التصنيف من السجل (02c).
   - منطق عرض المتجر أو بناء واجهته (06).
   - البحث العام أو عرض تفاصيل السجلات.
   - CSS.

   يجب تحميله بعد 02-store-data-taxonomies.js وقبل محرك التصنيف 02b.
   ترتيب التحميل المقترح:
   store-styles.css → 01 → 02-store-data-taxonomies.js
   → هذا الملف → 02c-store-classification-engine-fixed-1183.js
   → 03 → 04 → 06
   ========================================================= */

var G = typeof globalThis !== "undefined"
  ? globalThis
  : (typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : {}));

G.App = G.App || {};
G.App.StoreData = G.App.StoreData || {};

(() => {
  "use strict";
  const App = G.App;

  const ClassificationMaps = {
    TESTS_ENGLISH_MAP: {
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
    },
    TESTS_PACKAGE_MAP: [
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
    ],
    TESTS_ARABIC_MERGE: {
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
    },
    ORGAN_ENGLISH_MAP: {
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
    },
    ARABIC_MERGE_ALL: {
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
    },
    DRUG_SYSTEM_NORMALIZE: {
      "المضادات الحيوية": "العدوى ومضادات الميكروبات",
      "مضادات حيوية": "العدوى ومضادات الميكروبات",
      "مضادات البكتيريا": "العدوى ومضادات الميكروبات",
      "أدوية القلب": "القلب والأوعية",
      "أدوية الضغط": "القلب والأوعية",
      "أدوية السكري": "الغدد والهرمونات",
      "أدوية المعدة": "الجهاز الهضمي والكبد",
      "مسكنات": "الألم والالتهاب",
      "المسكنات": "الألم والالتهاب",
      "مضادات الالتهاب": "الألم والالتهاب",
      "الكلى والمسالك البولية": "الكلى والمسالك البولية",
      "العظام والمفاصل والعضلات": "الألم والالتهاب",
      "الغدد والتمثيل الغذائي": "الغدد والهرمونات",
      "الصحة النفسية": "الجهاز العصبي والنفسي",
      "النساء والولادة": "النساء والتوليد",
      "الطوارئ والسموم والإصابات": "طب الطوارئ",
      "الأطفال": "طب الأطفال",
      "أدوية المرارة": "الجهاز الهضمي والكبد",
      "مضادات اضطراب النظم": "القلب والأوعية",
      "مضادات اضطراب النظم (Antiarrhythmics)": "القلب والأوعية",
      "هرمونات أنثوية": "الغدد والهرمونات",
      "هرمونات ذكورية": "الغدد والهرمونات",
      "هرمونات": "الغدد والهرمونات",
      "الجهاز العصبي": "الجهاز العصبي والنفسي",
      "الجهاز العصبي والنفسي": "الجهاز العصبي والنفسي",
      "الجهاز التنفسي": "الجهاز التنفسي والأنف والأذن",
      "التنفسي": "الجهاز التنفسي والأنف والأذن"
    },
    SYSTEM_NORMALIZE: {
      "الكلى والمسالك البولية": "الكلى والمسالك",
      "الكلى": "الكلى والمسالك",
      "المسالك البولية": "الكلى والمسالك",
      "القلب والأوعية الدموية": "القلب والأوعية",
      "القلب": "القلب والأوعية",
      "الجهاز الهضمي": "الجهاز الهضمي والكبد",
      "الجهاز العصبي": "الأعصاب",
      "الأعصاب والدماغ": "الأعصاب",
      "الغدد والاستقلاب": "الغدد الصماء",
      "الغدد": "الغدد الصماء",
      "الغدد والتمثيل الغذائي": "الغدد الصماء",
      "النفسية والعقلية": "الطب النفسي",
      "الطب النفسي والعقلي": "الطب النفسي",
      "الصحة النفسية": "الطب النفسي",
      "الأمراض المعدية والمناعة": "العدوى",
      "الأمراض المعدية": "العدوى",
      "الأطفال": "طب الأطفال",
      "طب الاطفال": "طب الأطفال",
      "الطوارئ": "طب الطوارئ",
      "الطوارئ والسموم والإصابات": "طب الطوارئ",
      "العظام والمفاصل والعضلات": "العظام والمفاصل والروماتيزم",
      "الجهاز الحركي والمفاصل": "العظام والمفاصل والروماتيزم",
      "الجهاز الحركي": "العظام والمفاصل والروماتيزم",
      "العيون والأنف والأذن": "العيون",
      "النساء والولادة": "النساء والتوليد",
      "عام / متعدد الأجهزة": "أمراض أخرى"
    },
    DRUGS_V2_ORGAN_MAP: {
      "القلب والأوعية": "القلب والأوعية",
      "الغدد الصماء": "البنكرياس والغدد",
      "الجهاز التنفسي": "الرئة",
      "الجهاز الهضمي والكبد": "المعدة والكبد",
      "الأعصاب": "الدماغ والأعصاب",
      "مسكنات ومضادات الالتهاب": "عام"
    },
    DRUGS_KEYWORDS: [
      { system: "مضادات العدوى", subs: [
        { name: "مضادات بكتيرية", keys: ["مضاد حيوي","antibiotic","amoxicillin","azithromycin","ciprofloxacin","cephalosporin","penicillin","بكتيريا"] },
        { name: "مضادات فيروسية", keys: ["مضاد فيروس","antiviral","acyclovir","oseltamivir"] },
        { name: "مضادات فطرية", keys: ["مضاد فطري","antifungal","fluconazole","فطريات"] }
      ]},
      { system: "القلب والأوعية", subs: [
        { name: "خافضات ضغط الدم", keys: ["ضغط","hypertension","amlodipine","losartan","enalapril","atenolol"] },
        { name: "مميعات ومضادات تخثر", keys: ["مميع","warfarin","aspirin","clopidogrel","heparin","تخثر"] },
        { name: "خافضات الدهون", keys: ["دهون","statin","atorvastatin","كوليسترول"] },
        { name: "أدوية القلب", keys: ["قلب","digoxin","فشل القلب"] }
      ]},
      { system: "الجهاز الهضمي والكبد", subs: [
        { name: "مضادات الحموضة", keys: ["حموضة","omeprazole","pantoprazole","ارتجاع","معدة"] },
        { name: "أدوية القولون والهضم", keys: ["قولون","هضم","مغص","إسهال","إمساك"] }
      ]},
      { system: "الغدد الصماء", subs: [
        { name: "أدوية السكري", keys: ["سكري","diabetes","metformin","insulin","أنسولين"] },
        { name: "أدوية الغدة الدرقية", keys: ["درقية","thyroid","levothyroxine"] }
      ]},
      { system: "مسكنات ومضادات الالتهاب", subs: [
        { name: "مسكنات", keys: ["مسكن","paracetamol","ibuprofen","باراسيتامول","ألم"] },
        { name: "مضادات الالتهاب", keys: ["التهاب","diclofenac","celecoxib"] }
      ]},
      { system: "الجهاز التنفسي", subs: [
        { name: "أدوية الربو والحساسية", keys: ["ربو","asthma","salbutamol","حساسية","cetirizine"] }
      ]},
      { system: "الأعصاب", subs: [
        { name: "أدوية الصرع", keys: ["صرع","epilepsy","carbamazepine"] },
        { name: "أدوية الصداع", keys: ["صداع","migraine","شقيقة"] }
      ]},
      { system: "الطب النفسي", subs: [
        { name: "مضادات الاكتئاب والقلق", keys: ["اكتئاب","قلق","sertraline","fluoxetine"] }
      ]},
      { system: "الجلد", subs: [
        { name: "أدوية الجلد الموضعية", keys: ["جلد","مرهم","كريم","eczema","صدفية"] }
      ]}
    ],
    DISEASE_KEYWORDS: [
      { system: "القلب والأوعية", subs: [
        { name: "أمراض القلب الإقفارية", keys: ["إقفارية","ذبحة","احتشاء","ischemic","angina","infarction","coronary","تاجي"] },
        { name: "قصور القلب", keys: ["قصور القلب","heart failure","فشل القلب"] },
        { name: "اضطرابات النظم", keys: ["نظم","رجفان","خفقان","arrhythmia","fibrillation","بطيني","أذيني"] },
        { name: "أمراض الصمامات", keys: ["صمام","valve"] },
        { name: "ارتفاع ضغط الدم", keys: ["ضغط الدم","hypertension","ارتفاع الضغط"] },
        { name: "أمراض الأوعية", keys: ["وعاء","أوعية","vascular","peripheral","دوالي","تخثر وريدي","جلطة وريدية"] }
      ]},
      { system: "الجهاز التنفسي", subs: [
        { name: "أمراض القصبات والربو", keys: ["ربو","قصبات","asthma","bronchial"] },
        { name: "أمراض الرئة المزمنة", keys: ["copd","انسداد مزمن","انتفاخ الرئة","emphysema","تليف الرئة","fibrosis"] },
        { name: "التهابات الجهاز التنفسي", keys: ["التهاب رئوي","pneumonia","التهاب الشعب","bronchitis","التهاب الحلق","التهاب الجيوب","sinusitis"] },
        { name: "أمراض الجنب والمنصف", keys: ["جنب","pleural","انصباب","استرواح","pneumothorax"] }
      ]},
      { system: "الجهاز الهضمي والكبد", subs: [
        { name: "أمراض المريء", keys: ["مريء","ارتجاع","gerd","reflux","esophag"] },
        { name: "أمراض المعدة", keys: ["معدة","قرحة المعدة","التهاب المعدة","جرثومة","gastr","ulcer","helicobacter","حموضة"] },
        { name: "أمراض القولون والأمعاء", keys: ["قولون","أمعاء","كرون","قولون عصبي","التهاب القولون","ibd","colon","crohn","celiac","سيلياك"] },
        { name: "أمراض الكبد والمرارة", keys: ["كبد","مرارة","التهاب الكبد","تشمع","hepatitis","liver","gallbladder","cirrhosis","حصوة المرارة"] },
        { name: "أمراض البنكرياس", keys: ["بنكرياس","pancreas","pancreatitis"] },
        { name: "أمراض الشرج والمستقيم", keys: ["شرج","مستقيم","بواسير","hemorrhoid","rectal","شق شرجي"] }
      ]},
      { system: "الأعصاب", subs: [
        { name: "أمراض الدماغ الوعائية", keys: ["سكتة","جلطة دماغية","stroke","نزيف دماغي"] },
        { name: "الصرع", keys: ["صرع","epilepsy","نوبات","تشنج"] },
        { name: "أمراض الأعصاب الطرفية", keys: ["اعتلال عصبي","neuropathy","التهاب الأعصاب","شلل"] },
        { name: "الصداع", keys: ["صداع","migraine","شقيقة"] },
        { name: "التصلب المتعدد", keys: ["تصلب متعدد","multiple sclerosis"] },
        { name: "باركنسون واضطرابات الحركة", keys: ["باركنسون","parkinson","رعاش"] }
      ]},
      { system: "الغدد الصماء", subs: [
        { name: "السكري", keys: ["سكري","diabetes","سكر الدم"] },
        { name: "أمراض الغدة الدرقية", keys: ["درقية","thyroid","فرط الدرقية","قصور الدرقية"] },
        { name: "أمراض الغدة الكظرية", keys: ["كظر","adrenal","كوشينغ","أديسون"] },
        { name: "أمراض الغدة النخامية", keys: ["نخامية","pituitary","برولاكتين"] },
        { name: "اضطرابات الاستقلاب", keys: ["استقلاب","metabolic","نقرس","gout","دهون","كوليسترول"] }
      ]},
      { system: "الكلى والمسالك", subs: [
        { name: "أمراض الكلى", keys: ["كلية","كلى","renal","kidney","nephr","فشل كلوي","التهاب الكلى"] },
        { name: "أمراض المثانة", keys: ["مثانة","bladder","سلس","التهاب المثانة"] },
        { name: "أمراض البروستاتا", keys: ["بروستاتا","prostate"] },
        { name: "حصوات المسالك", keys: ["حصوة","حصوات","stone","حصى"] }
      ]},
      { system: "العظام والمفاصل والروماتيزم", subs: [
        { name: "أمراض المفاصل", keys: ["مفصل","التهاب المفاصل","arthritis","روماتويد","rheumatoid"] },
        { name: "أمراض العظام", keys: ["عظم","هشاشة","osteoporosis","كسور","fracture"] },
        { name: "أمراض العضلات", keys: ["عضلة","عضلات","muscle","التهاب العضلات","ضمور"] },
        { name: "أمراض العمود الفقري", keys: ["عمود","انزلاق غضروفي","disc","ديسك","عرق النسا"] }
      ]},
      { system: "الجلد", subs: [
        { name: "أمراض الجلد الالتهابية", keys: ["أكزيما","صدفية","eczema","psoriasis","التهاب جلد","dermatitis"] },
        { name: "التهابات الجلد", keys: ["التهاب الجلد","خراج","دمامل","cellulitis"] },
        { name: "أمراض الشعر والأظافر", keys: ["شعر","أظافر","ثعلبة","alopecia","تساقط"] },
        { name: "أورام الجلد", keys: ["سرطان جلد","melanoma","ورم جلدي","شامة"] }
      ]},
      { system: "الطب النفسي", subs: [
        { name: "اضطرابات المزاج", keys: ["اكتئاب","depression","ثنائي القطب","bipolar","مزاج"] },
        { name: "اضطرابات القلق", keys: ["قلق","anxiety","هلع","panic","رهاب"] },
        { name: "الذهان", keys: ["فصام","schizophrenia","psychosis","ذهان","هلوسة"] },
        { name: "اضطرابات النوم", keys: ["أرق","insomnia","نوم","sleep"] }
      ]},
      { system: "الدم", subs: [
        { name: "فقر الدم", keys: ["فقر دم","anemia","أنيميا","نقص حديد"] },
        { name: "اضطرابات التخثر", keys: ["تخثر","نزيف","hemophilia","coagulation","هيموفيليا","صفائح"] },
        { name: "سرطانات الدم", keys: ["لوكيميا","leukemia","lymphoma","لمفوما","نقوي"] }
      ]},
      { system: "العدوى", subs: [
        { name: "التهابات بكتيرية", keys: ["بكتيريا","bacterial","سل ","tuberculosis","تيفوئيد"] },
        { name: "التهابات فيروسية", keys: ["فيروس","viral","إنفلونزا","كورونا","hiv","إيدز"] },
        { name: "التهابات فطرية", keys: ["فطريات","fungal","مبيضات","candida"] },
        { name: "التهابات طفيلية", keys: ["طفيليات","parasitic","ملاريا","malaria","بلهارسيا"] }
      ]},
      { system: "العيون", subs: [
        { name: "أمراض العيون", keys: ["عين","eye","glaucoma","مياه زرقاء","cataract","مياه بيضاء","retina","شبكية","ملتحمة","قرنية"] }
      ]},
      { system: "الأنف والأذن والحنجرة", subs: [
        { name: "أمراض الأذن", keys: ["أذن","ear","otitis","التهاب الأذن","طنين"] },
        { name: "أمراض الأنف والجيوب", keys: ["أنف","جيوب","sinus","rhinitis","التهاب الأنف","زكام","حنجرة","لوز"] }
      ]},
      { system: "الأورام الصلبة", subs: [
        { name: "أورام صلبة", keys: ["ورم","سرطان","tumor","tumour","cancer","carcinoma","ساركوما","sarcoma","ورم خبيث","كتلة"] }
      ]},
      { system: "النساء والتوليد", subs: [
        { name: "أمراض النساء", keys: ["نساء","توليد","حمل","مبيض","رحم","دورة","انتباذ","بطانة","مهبل","ثدي","حامل","ولادة","obstetric","gynecology","pregnancy","ovary","uterus"] }
      ]},
      { system: "طب الأطفال", subs: [
        { name: "أمراض حديثي الولادة", keys: ["حديثي الولادة","neonatal","يرقان","خداج"] },
        { name: "أمراض الأطفال المعدية", keys: ["حصبة","جدري","نكاف","شلل أطفال"] },
        { name: "أمراض النمو", keys: ["نمو","growth","تأخر نمو","قصر قامة"] }
      ]},
      { system: "طب الطوارئ", subs: [
        { name: "طوارئ القلب", keys: ["احتشاء","سكتة قلبية","توقف قلب"] },
        { name: "طوارئ التنفس", keys: ["اختناق","فشل تنفسي","ربو حاد"] },
        { name: "طوارئ عامة", keys: ["تسمم","حروق","صدمة","نزيف حاد"] }
      ]}
    ]
  };

  G.App.StoreData.ClassificationMaps = ClassificationMaps;

  /* ---------- محملات التصنيف: بيانات فقط، بدون عرض ---------- */
  let diseaseTaxonomyPromise = null;
  let drugsTaxonomyMap = null;
  let drugsTaxonomyPromise = null;

  // Helper داخلي واحد: نفس قواعد استخراج المعرّف للأمراض والأدوية.
  function createTaxonomyItemAdder(map, idField) {
    return function addItem(item, forcedId) {
      if (!item) return;
      var id = forcedId;
      if (!id) {
        if (typeof item === "string") return;
        id = item.id || item[idField] || item.diseaseId || item.drugId ||
          item.recordId || item.code || item.ICD || item.uuid;
      }
      if (id == null) return;
      id = String(id).trim();
      if (!id) return;
      map[id] = typeof item === "string" ? { system: item, subcategory: "" } : item;
    };
  }

  function registerDiseaseTaxonomy(data) {
    if (!data) throw new Error("ملف تصنيف الأمراض فارغ");
    var map = Object.create(null);
    var addItem = createTaxonomyItemAdder(map, "diseaseId");
    if (Array.isArray(data)) data.forEach(function(item){ addItem(item); });
    else if (Array.isArray(data.diseases)) data.diseases.forEach(function(item){ addItem(item); });
    else if (Array.isArray(data.data)) data.data.forEach(function(item){ addItem(item); });
    else if (typeof data === "object") {
      var keys = Object.keys(data);
      var isMap = keys.length && keys.every(function(k){ var v = data[k]; return typeof v === "string" || (v && typeof v === "object" && !Array.isArray(v)); });
      if (isMap && !data.diseases) keys.forEach(function(k){ if (k.charAt(0) !== "_") addItem(data[k], k); });
      else keys.forEach(function(k){ if (Array.isArray(data[k])) data[k].forEach(function(item){ addItem(item); }); });
    }
    var count = Object.keys(map).length;
    if (!count) throw new Error("ملف تصنيف الأمراض لا يحتوي على سجلات");
    G._taxonomyMap = map;
    G._taxonomyById = map;
    G.MedicalDiseaseTaxonomy = data;
    try { G.DISEASE_TAXONOMY = map; } catch (e) {}
    return count;
  }

  function ensureDiseaseTaxonomy() {
    if (G.MedicalDiseaseTaxonomy) {
      try { registerDiseaseTaxonomy(G.MedicalDiseaseTaxonomy); return Promise.resolve(true); } catch (e) {}
    }
    if (G.DISEASE_TAXONOMY && typeof G.DISEASE_TAXONOMY === "object" && Object.keys(G.DISEASE_TAXONOMY).length) {
      try { registerDiseaseTaxonomy(G.DISEASE_TAXONOMY); return Promise.resolve(true); } catch (e) {}
    }
    if (G._taxonomyMap && Object.keys(G._taxonomyMap).length) return Promise.resolve(true);
    if (diseaseTaxonomyPromise) return diseaseTaxonomyPromise;
    var candidates = [
      "packages/diseases-taxonomy-corrected.json",
      "packages/diseases-taxonomy-v2.1-corrected.json",
      "packages/diseases-taxonomy.json",
      "diseases-taxonomy-corrected.json",
      "diseases-taxonomy-v2.1-corrected.json",
      "diseases-taxonomy.json"
    ];
    diseaseTaxonomyPromise = (async function () {
      if (typeof fetch !== "function") return false;
      for (var i = 0; i < candidates.length; i++) {
        var url = candidates[i];
        try {
          var response = await fetch(url, { cache: "no-store" });
          if (!response.ok) continue;
          var raw = await response.text();
          var trimmed = String(raw || "").trim();
          if (!trimmed) continue;
          if (trimmed.charAt(0) === "<" || trimmed.indexOf("<!DOCTYPE") === 0 || trimmed.indexOf("<html") === 0) continue;
          var data;
          try { data = JSON.parse(trimmed); } catch (parseErr) { continue; }
          var count = registerDiseaseTaxonomy(data);
          if (count) { console.info("[Disease Taxonomy] Loaded " + count + " records from " + url); return true; }
        } catch (error) { continue; }
      }
      console.warn("[Disease Taxonomy] لم يتم العثور على ملف التصنيف؛ سيستمر العرض بالتصنيفات المدمجة داخل الكود");
      return false;
    })().finally(function () { diseaseTaxonomyPromise = null; });
    return diseaseTaxonomyPromise;
  }

  function registerDrugsTaxonomy(data) {
    if (!data) throw new Error("ملف تصنيف الأدوية فارغ");
    var map = Object.create(null);
    var addItem = createTaxonomyItemAdder(map, "drugId");
    if (Array.isArray(data)) data.forEach(function(i){ addItem(i); });
    else if (Array.isArray(data.drugs)) data.drugs.forEach(function(i){ addItem(i); });
    else if (Array.isArray(data.data)) data.data.forEach(function(i){ addItem(i); });
    else if (typeof data === "object") {
      var keys = Object.keys(data);
      var isMap = keys.length && keys.every(function(k){ var v = data[k]; return typeof v === "string" || (v && typeof v === "object" && !Array.isArray(v)); });
      if (isMap && !data.drugs) keys.forEach(function(k){ if (k.charAt(0) !== "_") addItem(data[k], k); });
      else keys.forEach(function(k){ if (Array.isArray(data[k])) data[k].forEach(function(i){ addItem(i); }); });
    }
    var count = Object.keys(map).length;
    // ملف drugs-taxonomy.json القديم يصف أجهزة عامة وليس سجلات أدوية.
    // لا نقبله كخريطة أدوية حتى لا تتحول رموز الأجهزة إلى معرفات وهمية.
    var hasDrugShape = Object.keys(map).some(function (key) {
      var value = map[key] || {};
      return /^drug[-_:]/i.test(key) || value.drugId != null || value.drug_id != null || value.name != null || value.nameAr != null;
    });
    if (!hasDrugShape) throw new Error("ملف تصنيف الأدوية لا يحتوي على سجلات دوائية فعلية");
    if (!count) throw new Error("ملف تصنيف الأدوية لا يحتوي على سجلات");
    drugsTaxonomyMap = map;
    G._drugsTaxonomyMap = map;
    G.MedicalDrugsTaxonomy = data;
    try { G.DRUGS_TAXONOMY = map; } catch (e) {}
    return count;
  }

  function ensureDrugsTaxonomy() {
    if (G.MedicalDrugsTaxonomy) { try { registerDrugsTaxonomy(G.MedicalDrugsTaxonomy); return Promise.resolve(true); } catch (e) {} }
    if (G.DRUGS_TAXONOMY && typeof G.DRUGS_TAXONOMY === "object" && Object.keys(G.DRUGS_TAXONOMY).length) { try { registerDrugsTaxonomy(G.DRUGS_TAXONOMY); return Promise.resolve(true); } catch (e) {} }
    if (drugsTaxonomyMap && Object.keys(drugsTaxonomyMap).length) return Promise.resolve(true);
    if (drugsTaxonomyPromise) return drugsTaxonomyPromise;
    var candidates = ["packages/drugs-display-taxonomy-v336.json", "packages/drugs-display-taxonomy-repaired.json", "packages/drugs-taxonomy.json", "packages/drugs-taxonomy-v1.json", "drugs-taxonomy.json"];
    drugsTaxonomyPromise = (async function () {
      if (typeof fetch !== "function") return false;
      for (var i = 0; i < candidates.length; i++) {
        try {
          var res = await fetch(candidates[i], { cache: "no-store" });
          if (!res.ok) continue;
          var raw = await res.text();
          var trimmed = String(raw || "").trim();
          if (!trimmed || trimmed.charAt(0) === "<") continue;
          var data; try { data = JSON.parse(trimmed); } catch (e) { continue; }
          var count = registerDrugsTaxonomy(data);
          if (count) { console.info("[Drugs Taxonomy] Loaded " + count + " from " + candidates[i]); return true; }
        } catch (e) { continue; }
      }
      console.warn("[Drugs Taxonomy] لم يتم العثور على ملف تصنيف الأدوية؛ سيستمر العرض بالتصنيف المدمج");
      return false;
    })().finally(function () { drugsTaxonomyPromise = null; });
    return drugsTaxonomyPromise;
  }

  App.ensureDiseaseTaxonomy = ensureDiseaseTaxonomy;
  App.ensureDrugsTaxonomy = ensureDrugsTaxonomy;
  App.registerDiseaseTaxonomy = registerDiseaseTaxonomy;
  App.registerDrugsTaxonomy = registerDrugsTaxonomy;

  if (typeof module !== "undefined" && module && module.exports) {
    module.exports = App;
  }
})();
