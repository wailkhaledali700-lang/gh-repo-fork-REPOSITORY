
/* =========================================================
   MEDICAL REFERENCE
   Global Constants & Medical Terminology
   CONSTANTS V6.1
   ---------------------------------------------------------
   - Backward compatible store identifiers
   - Expanded Arabic field labels
   - Medical terminology coverage
   - Disease / Drug / Test / Imaging / Procedure support
   - Clinical safety terminology
   - Evidence and quality-control terminology
   - Arabic / English interface support
   - Existing translation keys preserved
   - Duplicate field keys removed
   - Safe backward compatibility merging
   - Protection against unsafe legacy keys
   - No database or schema modification
   - No medical data fabrication
   - Android WebView friendly
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  var previous = window.App.constants || {};

  var constants = {

    VERSION: "6.1",

    LANGUAGE: {
      DEFAULT: "ar",
      SUPPORTED: ["ar", "en"]
    },

    /* =====================================================
       1. DATABASE STORE LABELS
       ===================================================== */

    STORE_LABELS: {
      specialties: "التخصصات",
      diseases: "الأمراض",
      drugs: "الأدوية",
      drugInteractions: "التداخلات الدوائية",
      symptoms: "الأعراض",
      tests: "الفحوصات",
      imaging: "التصوير الطبي",
      procedures: "الإجراءات الطبية",
      redFlags: "علامات الخطر",
      rules: "قواعد السلامة",
      sources: "المصادر العلمية",
      packages: "الحزم الطبية",
      auditLog: "سجل التدقيق",
      appSettings: "إعدادات التطبيق",
      bookmarks: "المفضلة",
      questions: "الأسئلة"
    },

    /* =====================================================
       2. DATABASE STORE ICONS
       ===================================================== */

    STORE_ICONS: {
      specialties: "🏥",
      diseases: "🧬",
      drugs: "💊",
      drugInteractions: "⚠️",
      symptoms: "🩺",
      tests: "🧪",
      imaging: "🩻",
      procedures: "🩹",
      redFlags: "🚨",
      rules: "🛡️",
      sources: "📚",
      packages: "📦",
      auditLog: "📋",
      appSettings: "⚙️",
      bookmarks: "⭐",
      questions: "❓"
    },

    /* =====================================================
       3. MEDICAL FIELD LABELS
       ===================================================== */

    FIELD_LABELS: {

      /* ---------- Basic identification ---------- */

      id: "المعرف",
      uid: "المعرف الفريد",
      uuid: "المعرف الفريد",
      code: "الرمز",
      slug: "المعرف النصي",
      name: "الاسم",
      nameAr: "الاسم العربي",
      nameEn: "الاسم الإنجليزي",
      title: "العنوان",
      titleAr: "العنوان العربي",
      titleEn: "العنوان الإنجليزي",
      description: "الوصف",
      descriptionAr: "الوصف العربي",
      descriptionEn: "الوصف الإنجليزي",
      abbreviation: "الاختصار",
      abbreviations: "الاختصارات",
      synonyms: "المرادفات",
      aliases: "الأسماء البديلة",

      /* ---------- Classification ---------- */

      category: "التصنيف",
      subcategory: "التصنيف الفرعي",
      group: "المجموعة",
      subgroup: "المجموعة الفرعية",
      type: "النوع",
      subtype: "النوع الفرعي",
      classification: "التصنيف الطبي",
      system: "الجهاز الحيوي",
      bodySystem: "جهاز الجسم",
      specialty: "التخصص الطبي",
      specialtyId: "معرف التخصص",
      organ: "العضو",
      anatomy: "التشريح",
      etiology: "المسببات",
      mechanism: "الآلية المرضية",
      pathophysiology: "الفيزيولوجيا المرضية",
      inheritance: "نمط الوراثة",
      geneticFactors: "العوامل الوراثية",
      riskFactors: "عوامل الخطورة",

      /* ---------- Disease fields ---------- */

      definition: "التعريف",
      overview: "نظرة عامة",
      epidemiology: "الوبائيات",
      prevalence: "معدل الانتشار",
      incidence: "معدل الحدوث",
      ageGroup: "الفئة العمرية",
      affectedPopulation: "الفئة المتأثرة",
      gender: "الجنس",
      onset: "بداية المرض",
      duration: "المدة",
      progression: "تطور المرض",
      prognosis: "الإنذار المرضي",
      diseaseStage: "مرحلة المرض",
      severity: "شدة المرض",
      diseaseCourse: "مسار المرض",
      complications: "المضاعفات",
      differentialDiagnosis: "التشخيص التفريقي",
      differentialDiagnoses: "التشخيصات التفريقية",
      diagnosis: "التشخيص",
      diagnosticCriteria: "معايير التشخيص",
      diagnosticApproach: "النهج التشخيصي",
      clinicalFeatures: "السمات السريرية",
      symptoms: "الأعراض",
      signs: "العلامات السريرية",
      clinicalPresentation: "الصورة السريرية",
      physicalExamination: "الفحص السريري",
      examination: "الفحص",
      history: "التاريخ المرضي",
      medicalHistory: "التاريخ الطبي",
      familyHistory: "التاريخ العائلي",

      /* ---------- Drug fields ---------- */

      genericName: "الاسم العلمي",
      brandName: "الاسم التجاري",
      brandNames: "الأسماء التجارية الشائعة",
      pharmacologicalClass: "الفئة الدوائية",
      therapeuticClass: "الفئة العلاجية",
      drugClass: "تصنيف الدواء",
      mechanismOfAction: "آلية العمل",
      pharmacodynamics: "الديناميكا الدوائية",
      pharmacokinetics: "الحركية الدوائية",
      absorption: "الامتصاص",
      distribution: "التوزيع",
      metabolism: "الاستقلاب",
      excretion: "الإطراح",
      halfLife: "عمر النصف",
      bioavailability: "التوافر الحيوي",
      indications: "دواعي الاستعمال والإجراء",
      indication: "دواعي الاستعمال",
      uses: "الاستخدامات",
      adultDose: "جرعة البالغين",
      pediatricDose: "جرعة الأطفال",
      neonatalDose: "جرعة حديثي الولادة",
      geriatricDose: "جرعة كبار السن",
      loadingDose: "الجرعة التحميلية",
      maintenanceDose: "جرعة المداومة",
      maximumDose: "الجرعة القصوى",
      minimumDose: "الجرعة الدنيا",
      dose: "الجرعة",
      dosage: "نظام الجرعات",
      dosageForm: "الشكل الصيدلاني",
      route: "طريق الإعطاء",
      administration: "طريقة الإعطاء",
      frequency: "تكرار الجرعة",
      durationOfTreatment: "مدة العلاج",
      contraindications: "موانع الاستعمال والإجراء",
      precautions: "الاحتياطات",
      warnings: "التحذيرات",
      sideEffects: "الآثار الجانبية",
      adverseEffects: "التفاعلات الضارة",
      adverseReactions: "التأثيرات الدوائية الضارة",
      drugInteractions: "التداخلات الدوائية",
      foodInteractions: "التداخلات مع الطعام",
      monitoring: "المراقبة أثناء العلاج",
      pregnancy: "الاستخدام أثناء الحمل",
      lactation: "الاستخدام أثناء الرضاعة",
      renalAdjustment: "تعديل الجرعة في القصور الكلوي",
      hepaticAdjustment: "تعديل الجرعة في القصور الكبدي",
      storage: "ظروف التخزين",
      comparisonNotes: "الميزات والعيوب (المقارنة الدوائية)",

      /* ---------- Drug interaction fields ---------- */

      drugA: "الدواء الأول",
      drugB: "الدواء الثاني",
      interactingDrugs: "الأدوية المتداخلة",
      interactionType: "نوع التداخل",
      interactionSeverity: "شدة التداخل",
      interactionMechanism: "آلية التداخل",
      clinicalEffect: "التأثير السريري",
      management: "التدبير العلاجي",
      recommendation: "التوصية",
      evidenceLevel: "مستوى الدليل",

      /* ---------- Symptoms ---------- */

      symptom: "العرض",
      symptomName: "اسم العرض",
      onsetTime: "وقت البداية",
      location: "الموقع",
      character: "طبيعة العرض",
      intensity: "شدة العرض",
      aggravatingFactors: "العوامل المفاقمة",
      relievingFactors: "العوامل المخففة",
      associatedSymptoms: "الأعراض المصاحبة",

      /* ---------- Laboratory tests ---------- */

      testId: "معرف الفحص",
      testName: "اسم الفحص",
      specimen: "العينة",
      specimenType: "نوع العينة",
      clinicalPurpose: "الغرض السريري",
      clinicalUse: "الاستخدام السريري",
      preparation: "التحضير",
      collectionMethod: "طريقة جمع العينة",
      interpretation: "التفسير",
      interpretationNote: "ملاحظات التفسير",
      referenceRange: "المجال المرجعي",
      normalRange: "المجال الطبيعي",
      criticalValue: "القيمة الحرجة",
      units: "الوحدات",
      unit: "الوحدة",
      result: "النتيجة",
      results: "النتائج",
      sensitivity: "الحساسية",
      specificity: "النوعية",
      accuracy: "الدقة",
      limitations: "القيود",
      falsePositive: "إيجابي كاذب",
      falseNegative: "سلبي كاذب",
      abnormalFindings: "النتائج غير الطبيعية",
      interpretationCriteria: "معايير التفسير",
      clinicalCorrelation: "الارتباط السريري",

      /* ---------- Imaging ---------- */

      modality: "وسيلة التصوير",
      imagingType: "نوع التصوير",
      imagingModality: "طريقة التصوير",
      bodyRegion: "منطقة الجسم",
      anatomicalRegion: "المنطقة التشريحية",
      views: "وضعيات التصوير",
      contrast: "المادة الظليلة",
      contrastAgent: "عامل التباين",
      findings: "النتائج التصويرية",
      radiologicalFindings: "النتائج الشعاعية",
      impression: "الانطباع التشخيصي",
      radiationDose: "جرعة الإشعاع",
      radiationExposure: "التعرض للإشعاع",
      imagingIndications: "دواعي التصوير",
      imagingLimitations: "قيود التصوير",

      /* ---------- Procedures ---------- */

      procedureName: "اسم الإجراء",
      procedureType: "نوع الإجراء",
      procedurePurpose: "الغرض من الإجراء",
      technique: "التقنية",
      steps: "خطوات الإجراء",
      equipment: "الأدوات والمعدات",
      anesthesia: "التخدير",
      postProcedureCare: "الرعاية بعد الإجراء",
      informedConsent: "الموافقة المستنيرة",

      /* ---------- Clinical safety ---------- */

      redFlags: "علامات الخطر",
      warningSigns: "العلامات التحذيرية",
      emergencySigns: "علامات الطوارئ",
      urgency: "درجة الاستعجال",
      triageLevel: "مستوى الفرز الطبي",
      emergencyManagement: "التدبير الإسعافي",
      safetyRules: "قواعد السلامة",
      safetyWarnings: "تحذيرات السلامة",
      contraindication: "مانع الاستعمال",
      allergy: "الحساسية",
      allergies: "الحساسيات",
      pregnancyStatus: "حالة الحمل",
      breastfeedingStatus: "حالة الرضاعة",
      renalFunction: "وظائف الكلى",
      hepaticFunction: "وظائف الكبد",
      egfr: "معدل الترشيح الكبيبي",
      creatinine: "الكرياتينين",
      bodyWeight: "وزن الجسم",
      height: "الطول",
      bodySurfaceArea: "مساحة سطح الجسم",
      age: "العمر",
      vitalSigns: "العلامات الحيوية",
      bloodPressure: "ضغط الدم",
      heartRate: "معدل ضربات القلب",
      respiratoryRate: "معدل التنفس",
      temperature: "درجة الحرارة",
      oxygenSaturation: "تشبع الأكسجين",
      bloodGlucose: "سكر الدم",
      riskAssessment: "تقييم المخاطر",
      patientSafety: "سلامة المريض",

      /* ---------- Clinical decision support ---------- */

      clinicalCase: "الحالة السريرية",
      caseSummary: "ملخص الحالة",
      clinicalAssessment: "التقييم السريري",
      clinicalReasoning: "الاستدلال السريري",
      possibleDiagnoses: "التشخيصات المحتملة",
      recommendedTests: "الفحوصات الموصى بها",
      treatmentPlan: "الخطة العلاجية",
      treatment: "العلاج",
      treatmentOptions: "الخيارات العلاجية",
      firstLineTreatment: "العلاج من الخط الأول",
      alternativeTreatment: "العلاج البديل",
      supportiveCare: "العلاج الداعم",
      prevention: "الوقاية",
      followUp: "المتابعة",
      followUpPlan: "خطة المتابعة",
      referral: "الإحالة الطبية",
      clinicalDecision: "القرار السريري",
      decisionSupport: "دعم القرار الطبي",
      confidence: "درجة الثقة",
      uncertainty: "درجة عدم اليقين",

      /* ---------- Evidence and references ---------- */

      sources: "المصادر العلمية",
      source: "المصدر العلمي",
      sourceId: "معرف المصدر",
      sourceTitle: "عنوان المصدر",
      sourceUrl: "رابط المصدر",
      citation: "الاستشهاد العلمي",
      citations: "الاستشهادات العلمية",
      bibliography: "المراجع",
      references: "المراجع العلمية",
      publicationYear: "سنة النشر",
      publicationDate: "تاريخ النشر",
      authors: "المؤلفون",
      organization: "الجهة العلمية",
      guideline: "الإرشادات الطبية",
      guidelineVersion: "إصدار الإرشادات",
      evidence: "الدليل العلمي",
      evidenceStatus: "حالة الدليل",
      evidenceQuality: "جودة الدليل",
      evidenceGrade: "درجة الدليل",
      reviewStatus: "حالة المراجعة",
      clinicalStatus: "الحالة السريرية",
      verifiedBy: "تم التحقق بواسطة",
      verifiedAt: "تاريخ التحقق",
      reviewedBy: "المراجع",
      reviewedAt: "تاريخ المراجعة",
      lastUpdated: "آخر تحديث",
      updatedAt: "تاريخ التحديث",
      createdAt: "تاريخ الإنشاء",

      /* ---------- Package management ---------- */

      packageId: "معرف الحزمة",
      packageName: "اسم الحزمة",
      packageVersion: "إصدار الحزمة",
      packageType: "نوع الحزمة",
      packageDescription: "وصف الحزمة",
      importedAt: "تاريخ الاستيراد",
      importedBy: "تم الاستيراد بواسطة",
      exportDate: "تاريخ التصدير",
      importStatus: "حالة الاستيراد",
      validationStatus: "حالة التحقق",
      validationErrors: "أخطاء التحقق",
      schemaVersion: "إصدار المخطط",
      schemaId: "معرف المخطط",
      recordCount: "عدد السجلات",
      checksum: "بصمة التحقق",
      dependencies: "الاعتماديات",
      integrityStatus: "حالة سلامة البيانات",

      /* ---------- Audit and application ---------- */

      action: "العملية",
      actionType: "نوع العملية",
      entity: "العنصر",
      entityId: "معرف العنصر",
      oldValue: "القيمة السابقة",
      newValue: "القيمة الجديدة",
      changedBy: "تم التعديل بواسطة",
      changedAt: "تاريخ التعديل",
      timestamp: "الطابع الزمني",
      status: "الحالة",
      enabled: "مفعّل",
      disabled: "معطّل",
      settings: "الإعدادات",
      language: "اللغة",
      theme: "المظهر",
      version: "الإصدار",

      /* ---------- Existing Arabic field aliases ---------- */

      "التخصص": "التخصص المسؤول",
      "الأعراض": "الأعراض المرتبطة",
      "الفحوصات": "الفحوصات المطلوبة",
      "الأدوية": "الأدوية المقترحة",
      "علامات الخطر": "علامات الخطر (طوارئ)"
    },

    /* =====================================================
       4. TEST TRANSLATIONS
       Original IDs and translations preserved.
       ===================================================== */

    TEST_TRANSLATIONS: {

      "test-cbc": "تعداد دم كامل (CBC)",
      "test-esr": "سرعة ترسيب (ESR)",
      "test-crp": "بروتين سي التفاعلي (CRP)",
      "test-ferritin": "فيريتين (حديد)",
      "test-hb-electrophoresis": "رحلان الهيموغلوبين",
      "test-g6pd": "إنزيم G6PD",
      "test-pt-inr": "زمن البروثرومبين (PT/INR)",
      "test-aptt": "زمن الثرومبوبلاستين (aPTT)",
      "test-d-dimer": "دي-دايمر (D-Dimer)",
      "test-blood-smear": "مسحة دم محيطي",
      "test-blood-culture": "مزرعة دم",
      "test-urine-culture": "مزرعة بول",
      "test-stool-analysis": "تحليل براز",
      "test-stool-culture": "مزرعة براز",
      "test-sputum": "تحليل بلغم",
      "test-throat-swab": "مسحة حلق",
      "test-mantoux": "اختبار مانتو",
      "test-igra": "اختبار IGRA",
      "test-pcr": "تفاعل البوليميراز (PCR)",
      "test-igm": "أجسام مضادة IgM",
      "test-igg": "أجسام مضادة IgG",
      "test-ige": "أجسام مضادة IgE",
      "test-aso": "تحليل ASO",
      "test-rf": "عامل الروماتويد (RF)",
      "test-ana": "الأجسام المضادة للنواة (ANA)",
      "test-brucella-serology": "مصل البروسيلا",
      "test-hbsag": "مستضد كبد B (HBsAg)",
      "test-hiv-elisa": "فحص HIV (ELISA)",
      "test-direct-coombs": "اختبار كومبس المباشر",

      "test-glucose": "سكر الدم",
      "test-hba1c": "السكر التراكمي (HbA1c)",
      "test-blood-ketones": "كيتونات الدم",
      "test-lipid": "دهون الدم (كوليسترول)",
      "test-renal-function": "وظائف الكلى",
      "test-lft": "وظائف الكبد",
      "test-thyroid-function": "وظائف الغدة الدرقية",
      "test-electrolytes": "شوارد الدم",
      "test-calcium": "كالسيوم",
      "test-vitamin-d": "فيتامين د",
      "test-vitamin-b12": "فيتامين ب12",
      "test-albumin": "ألبومين",
      "test-bilirubin": "بيليروبين",
      "test-troponin": "تروبونين (قلب)",
      "test-bnp": "BNP (قلب)",
      "test-lactate": "لاكتات",
      "test-cortisol": "كورتيزول",
      "test-17-oh-progesterone": "17-هيدروكسي بروجسترون",
      "test-lh-fsh": "هرمونات LH و FSH",
      "test-testosterone": "تستوستيرون",
      "test-gh": "هرمون النمو",
      "test-amylase": "أميليز",
      "test-lipase": "ليباز",
      "test-ck": "كرياتين كيناز (CK)",
      "test-urinalysis": "تحليل بول عام",
      "test-24h-urine": "بروتين البول (24 ساعة)",
      "test-blood-gas": "غازات الدم الشرياني (ABG)",
      "test-pregnancy-test": "اختبار الحمل",
      "test-drug-screen": "فحص المخدرات",
      "test-cohgb": "فحص أول أكسيد الكربون",
      "test-blood-lead-level": "مستوى الرصاص في الدم",
      "test-sweat-chloride": "اختبار التعرق (تليف كيسي)",
      "test-genetic": "فحص جيني",
      "test-karyotype": "تحليل الكروموسومات",
      "test-afp": "ألفا فيتوبروتين (AFP)",
      "test-bone-age": "عمر العظام",
      "test-factor-levels": "مستويات عوامل التخثر",
      "test-vcug": "تصوير المسالك (VCUG)",

      "test-chest-xray": "أشعة سينية للصدر",
      "test-xray-abdomen": "أشعة سينية للبطن",
      "test-xray-skeletal": "أشعة سينية للعظام",
      "test-ct-head": "أشعة مقطعية للدماغ",
      "test-ct-abdomen": "أشعة مقطعية للبطن",
      "test-ct-angiography": "أشعة مقطعية للأوعية",
      "test-ct-pulmonary-angiography": "أشعة مقطعية للشريان الرئوي",
      "test-mri": "رنين مغناطيسي (MRI)",
      "test-mri-brain": "رنين مغناطيسي للدماغ",
      "test-mri-spine": "رنين مغناطيسي للعمود الفقري",
      "test-ultrasound": "سونار (Ultrasound)",
      "test-doppler": "دوبلر",
      "test-carotid-doppler": "دوبلر الشريان السباتي",
      "test-lateral-neck": "أشعة جانبية للرقبة",
      "test-upper-gi-series": "تصوير الجهاز الهضمي العلوي",
      "test-barium-enema": "حقنة باريوم",
      "test-mibg-scan": "مسح MIBG",
      "test-vq-scan": "مسح V/Q",

      "test-ecg": "تخطيط القلب (ECG)",
      "test-echo": "إيكو القلب",
      "test-holter": "هولتر (تخطيط 24 ساعة)",
      "test-echo-stress": "إيكو الإجهاد",
      "test-eeg": "تخطيط الدماغ (EEG)",
      "test-emg": "تخطيط العضلات (EMG)",
      "test-polysomnography": "دراسة النوم",
      "test-lumbar-puncture": "بزل قطني (سائل شوكي)",
      "test-gcs": "مقياس غلاسكو للوعي (GCS)",
      "test-spirometry": "وظائف الرئة (Spirometry)",
      "test-laryngoscopy": "تنظير الحنجرة",
      "test-bronchoscopy": "تنظير القصبات",
      "test-endoscopy": "تنظير الجهاز الهضمي العلوي",
      "test-colonoscopy": "تنظير القولون",
      "test-joint-aspiration": "سحب سائل المفصل",
      "test-bone-marrow": "خزعة نخاع العظم",
      "test-biopsy-rectum": "خزعة المستقيم",
      "test-biopsy-intestine": "خزعة الأمعاء",
      "test-otoscopy": "تنظير الأذن (Otoscopy)",
      "test-ophthalmology": "فحص العيون",
      "test-skin-prick": "اختبار وخز الجلد (حساسية)",
      "test-phq9": "استبيان الاكتئاب (PHQ-9)",
      "test-gad7": "استبيان القلق (GAD-7)",
      "test-lithium-level": "مستوى الليثيوم في الدم",
      "test-clinical": "فحص سريري",
      "test-clinical-exam": "فحص سريري",

      /* ---------- Additional common laboratory tests ---------- */

      "test-urea": "اليوريا في الدم",
      "test-bun": "نيتروجين اليوريا في الدم (BUN)",
      "test-creatinine": "كرياتينين الدم",
      "test-egfr": "معدل الترشيح الكبيبي (eGFR)",
      "test-sodium": "صوديوم الدم",
      "test-potassium": "بوتاسيوم الدم",
      "test-chloride": "كلوريد الدم",
      "test-magnesium": "مغنيسيوم الدم",
      "test-phosphate": "فوسفات الدم",
      "test-uric-acid": "حمض اليوريك",
      "test-reticulocyte": "العد الشبكي",
      "test-procalcitonin": "بروكالسيتونين",
      "test-fibrinogen": "الفيبرينوجين",
      "test-thrombin-time": "زمن الثرومبين",
      "test-ldh": "نازعة هيدروجين اللاكتات (LDH)",
      "test-ck-mb": "إنزيم CK-MB",
      "test-alkaline-phosphatase": "الفوسفاتاز القلوي (ALP)",
      "test-ast": "إنزيم AST",
      "test-alt": "إنزيم ALT",
      "test-ggt": "إنزيم GGT",
      "test-total-protein": "البروتين الكلي",
      "test-tsh": "الهرمون المنبه للدرقية (TSH)",
      "test-free-t4": "الثيروكسين الحر (FT4)",
      "test-free-t3": "ثلاثي يودوثيرونين الحر (FT3)",
      "test-prolactin": "هرمون البرولاكتين",
      "test-progesterone": "هرمون البروجسترون",
      "test-estradiol": "الإستراديول",
      "test-psa": "مستضد البروستاتا النوعي (PSA)",
      "test-urine-albumin": "ألبومين البول",
      "test-albumin-creatinine-ratio": "نسبة ألبومين البول إلى الكرياتينين",
      "test-occult-blood": "الدم الخفي في البراز",
      "test-h-pylori": "فحص جرثومة المعدة",
      "test-h-pylori-antigen": "مستضد جرثومة المعدة في البراز",
      "test-celiac-antibodies": "أجسام مضادة للداء الزلاقي",
      "test-complement-c3": "المتممة C3",
      "test-complement-c4": "المتممة C4",
      "test-hiv": "فحص فيروس نقص المناعة البشرية",
      "test-hcv": "فحص التهاب الكبد C",
      "test-hbv": "فحص التهاب الكبد B",
      "test-vdrl": "اختبار الزهري (VDRL)",
      "test-rpr": "اختبار RPR للزهري"
    },

    /* =====================================================
       5. RED FLAG TRANSLATIONS
       Original IDs and translations preserved.
       ===================================================== */

    REDFLAG_TRANSLATIONS: {

      "rf-cyanosis": "زراق (ازرقاق)",
      "rf-dyspnea-severe": "ضيق نفس شديد",
      "rf-chest-pain-malignant": "ألم صدري خطير",
      "rf-shock": "صدمة",
      "rf-sepsis": "إنتان (تسمم دم)",
      "rf-dehydration": "جفاف شديد",
      "rf-bleeding-severe": "نزيف شديد",
      "rf-meningitis": "التهاب سحايا",
      "rf-seizure": "تشنج",
      "rf-rectal-bleeding": "نزيف شرجي",
      "rf-increased-icp": "ارتفاع ضغط الدماغ",
      "rf-hypoglycemia": "نقص سكر الدم",
      "rf-dka": "حماض كيتوني",
      "rf-neutropenia": "قلة عدلات",
      "rf-respiratory-failure": "فشل تنفسي",
      "rf-stroke": "سكتة دماغية",
      "rf-cardiac-arrest": "توقف قلب",
      "rf-anaphylaxis": "تحسس مفرط",
      "rf-hyperthermia": "فرط حرارة",
      "rf-withdrawal": "انسحاب",
      "rf-delirium": "هذيان",
      "rf-suicide": "أفكار انتحارية",
      "rf-self-harm": "إيذاء ذاتي",
      "rf-homicide": "أفكار عدوانية",
      "rf-psychosis": "ذهان",
      "rf-severe-malnutrition": "سوء تغذية شديد",
      "rf-catatonia": "جمود",
      "rf-hypothermia": "انخفاض حرارة",
      "rf-poisoning": "تسمم",
      "rf-testicular-torsion": "التواء الخصية",
      "rf-vision-loss": "فقدان بصر",

      /* ---------- Additional emergency indicators ---------- */

      "rf-altered-consciousness": "تغير مستوى الوعي",
      "rf-unconsciousness": "فقدان الوعي",
      "rf-sudden-paralysis": "شلل مفاجئ",
      "rf-facial-drooping": "تدلي مفاجئ في الوجه",
      "rf-speech-difficulty": "صعوبة مفاجئة في الكلام",
      "rf-sudden-severe-headache": "صداع شديد مفاجئ",
      "rf-sudden-blindness": "فقدان مفاجئ للبصر",
      "rf-acute-abdomen": "بطن حاد",
      "rf-acute-chest-pain": "ألم صدري حاد",
      "rf-hematemesis": "قيء دموي",
      "rf-melena": "براز أسود قطراني",
      "rf-hemoptysis": "نفث دموي",
      "rf-ectopic-pregnancy": "اشتباه حمل خارج الرحم",
      "rf-severe-preeclampsia": "ما قبل تسمم الحمل الشديد",
      "rf-eclampsia": "الإرجاج",
      "rf-postpartum-hemorrhage": "نزيف ما بعد الولادة",
      "rf-severe-allergic-reaction": "تفاعل تحسسي شديد",
      "rf-airway-obstruction": "انسداد مجرى التنفس",
      "rf-foreign-body-aspiration": "استنشاق جسم غريب",
      "rf-severe-hypotension": "انخفاض شديد في ضغط الدم",
      "rf-severe-hypertension": "ارتفاع شديد في ضغط الدم",
      "rf-arrhythmia": "اضطراب خطير في نظم القلب",
      "rf-acute-heart-failure": "فشل قلبي حاد",
      "rf-pulmonary-embolism": "انصمام رئوي",
      "rf-pneumothorax": "استرواح الصدر",
      "rf-severe-hypoxia": "نقص أكسجة شديد",
      "rf-acute-kidney-injury": "إصابة كلوية حادة",
      "rf-severe-electrolyte-disturbance": "اضطراب شديد في شوارد الدم",
      "rf-spinal-cord-compression": "انضغاط الحبل الشوكي",
      "rf-cauda-equina": "متلازمة ذيل الفرس",
      "rf-necrotizing-infection": "عدوى ناخرة",
      "rf-compartment-syndrome": "متلازمة الحيز",
      "rf-acute-glaucoma": "زرق حاد",
      "rf-retinal-detachment": "انفصال الشبكية",
      "rf-severe-anemia": "فقر دم شديد",
      "rf-sickle-cell-crisis": "أزمة الخلايا المنجلية",
      "rf-diabetic-hypoglycemia": "نقص سكر خطير لدى مريض السكري",
      "rf-hyperosmolar-state": "حالة فرط الأسمولية",
      "rf-status-epilepticus": "حالة صرعية مستمرة",
      "rf-neonatal-distress": "ضائقة حديثي الولادة",
      "rf-severe-pediatric-dehydration": "جفاف شديد لدى الأطفال",
      "rf-child-abuse": "اشتباه إساءة معاملة طفل"
    }

  };

  /* =====================================================
     6. SAFE BACKWARD COMPATIBILITY
     -----------------------------------------------------
     - Previous extension keys are preserved.
     - New definitions always take priority.
     - Nested maps are merged safely.
     - Unsafe property names are ignored.
     ===================================================== */

  function isPlainObject(value) {
    if (!value || typeof value !== "object") {
      return false;
    }

    var proto = Object.getPrototypeOf(value);

    return (
      proto === Object.prototype ||
      proto === null
    );
  }

  function isSafeKey(key) {
    return (
      key !== "__proto__" &&
      key !== "prototype" &&
      key !== "constructor"
    );
  }

  function defineSafe(target, key, value) {
    if (!isSafeKey(key)) return;

    Object.defineProperty(target, key, {
      value: value,
      enumerable: true,
      configurable: true,
      writable: true
    });
  }

  function copySafe(source) {
    var result = {};

    if (!isPlainObject(source)) {
      return result;
    }

    Object.keys(source).forEach(function (key) {
      if (!isSafeKey(key)) return;

      defineSafe(result, key, source[key]);
    });

    return result;
  }

  function mergeMaps(oldMap, newMap) {
    var result = copySafe(oldMap);

    if (!isPlainObject(newMap)) {
      return result;
    }

    Object.keys(newMap).forEach(function (key) {
      if (!isSafeKey(key)) return;

      defineSafe(result, key, newMap[key]);
    });

    return result;
  }

  if (isPlainObject(previous)) {

    Object.keys(previous).forEach(function (key) {

      if (!isSafeKey(key)) return;

      var oldValue = previous[key];
      var newValue = constants[key];

      if (
        isPlainObject(oldValue) &&
        isPlainObject(newValue)
      ) {
        constants[key] = mergeMaps(
          oldValue,
          newValue
        );

        return;
      }

      if (typeof newValue === "undefined") {
        defineSafe(constants, key, oldValue);
      }

    });

  }

  /* =====================================================
     7. FINAL REGISTRATION
     ===================================================== */

  window.App.constants = constants;

})();
