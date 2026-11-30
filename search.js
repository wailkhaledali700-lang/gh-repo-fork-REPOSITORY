/* =========================================================
   search.js — V5.0 (Smart Medical Search + Full Cross-Linking)
   ---------------------------------------------------------
   مبني على V4.5 + كل التقييمات الشاملة (19 + 50 + التقييم الشامل)
   تم تطبيق كل ما ينفع من التقييمات:

   P0:
   - اصلاح انهيار التفاصيل: توحيد كائن العنصر، حل العنصر الكامل من الفهرس بـ uid قبل حساب الارتباط، مع حراسة الحقول
   - دمج MedicalPackageCatalog بفحص دفاعي لشكله، مع منع تكرار حقيقي
   - التفاصيل عبر renderRecordDetail الاصلي، مع Fallback آمن لو غير موجود
   - استبدال savedMainHTML بحفظ DOM الحقيقي في DocumentFragment + replaceChildren
   - الكاش يبطل مع الفهرس معا، وعدم تعديل كائن الكاش مباشرة
   - searchToken + detailsToken لحماية المهام غير المتزامنة
   - JSON.stringify داخل try/catch
   - تنبيه طبي: روابط آلية للاستكشاف فقط، المحتوى معلوماتي لا يغني عن الطبيب

   P1:
   - detectType لكل الاقسام: مرض، دواء، حزمة، سؤال، عرض، فحص، تصوير، اجراء، ارشاد
   - دمج searchIndex مع globalData، منع تكرار عبر id + title
   - تطبيع عربي: NFKC، تشكيل، همزات، ؤ ئ، ارقام عربية وفارسية، حروف فارسية
   - flexiblePattern موسع: ا ه ي و ك ة
   - الربط: حد 20، وزن تصنيف 8، علاقات صريحة relatedIds اولوية
   - مطابقة جزئية تظهر دائما بعد الصارمة مع تمييز واضح
   - event delegation، حذف MutationObserver، حفظ scrollY والتركيز، سلوك Escape، اصلاح سباق pendingQuery
   - فهرس معكوس للكلمات، بناء بحد للكلمات، استماع لتحديث البيانات عبر invalidate

   P2:
   - زر مسح، اقتراحات عند الفراغ وعدم وجود نتائج، عرض "يتم عرض X من Y"
   - aria-live و aria-pressed و aria-label، تنقل بالاسهم
   - اخفاء معلومات الاداء عن المستخدم، console.debug فقط
   - ادارة اخطاء برسالة للمستخدم

   الحفاظ على البنية:
   - نفس الدوال العامة: openSearchPage, closeSearchPage, runSearch, clearSearchCache, invalidateSearchIndex
   - نفس مصادر البيانات: App.state.globalData + searchIndex + MEDICAL_DB + PACKAGES + globalQuestions + MedicalPackageCatalog
   - ملف واحد جاهز للاستبدال، بدون تغيير شكل قاعدة البيانات
   ========================================================= */

(function () {
  "use strict";

  var MAX_CACHE_SIZE = 80;
  var DEFAULT_PAGE_SIZE = 20;
  var MIN_STRICT_RESULTS = 10;
  var MAX_RELATED_ITEMS = 8;
  var RELATED_MIN_SCORE = 20;
  var MAX_DESC_CHARS = 220;
  var MAX_EXTRA_CHARS = 900;
  var MAX_KEYWORDS_PER_ITEM = 40;

  var searchState = {
    query: "",
    filter: "all",
    results: [],
    isOpen: false,
    lastQuery: "",
    lastFilter: "",
    isSearching: false,
    searchTime: 0,
    cacheHits: 0,
    source: "",
    currentPage: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalResults: 0,
    detailsOpen: false,
    lastOpenedId: "",
    lastOpenedType: "",
    hasPending: false,
    pendingQuery: "",
    pendingFilter: "all",
    searchToken: 0,
    detailsToken: 0,
    cacheVersion: 0,
    savedScrollY: 0,
    savedFocusUid: "",
    savedSearchScrollY: 0
  };

  var debounceTimer = null;
  var rafId = null;
  var idleId = null;
  var resultCache = new Map();
  var cachedItems = null;
  var itemLookupMap = null;
  var keywordIndex = null;
  var intersectionObs = null;
  var globalTriggerBound = false;
  var savedMainFragment = null;
  var savedSearchFragment = null;

  var STOP_WORDS = Object.create(null);
  [
    "في", "من", "الى", "على", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
    "او", "و", "ثم", "ما", "لا", "لم", "لن", "قد", "كان", "يكون", "بين", "بعد",
    "قبل", "عند", "كل", "بعض", "غير", "سوى", "حول", "دون", "ضد", "علاج", "مرض",
    "دواء", "سؤال", "حزمة", "طبي", "طبية", "اعراض", "سبب", "اسباب", "تشخيص",
    "the", "and", "for", "with", "from", "that", "this", "are", "was", "were"
  ].forEach(function (w) { STOP_WORDS[w] = true; });

  function getMain() { return document.getElementById("mainContent"); }

  function escapeHTML(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(text) {
    return escapeHTML(text).replace(/`/g, "&#96;").replace(/=/g, "&#61;");
  }

  function normalize(text) {
    if (!text) return "";
    try {
      var s = String(text);
      if (typeof s.normalize === "function") { s = s.normalize("NFKC"); }
      s = s.toLowerCase();
      s = s.replace(/[\u0660-\u0669]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0660); });
      s = s.replace(/[\u06F0-\u06F9]/g, function (ch) { return String(ch.charCodeAt(0) - 0x06F0); });
      return s
        .replace(/[\u064B-\u0652\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g, "")
        .replace(/[\u0622\u0623\u0625\u0671]/g, "ا")
        .replace(/\u0624/g, "و")
        .replace(/\u0626/g, "ي")
        .replace(/\u0649/g, "ي")
        .replace(/\u0629/g, "ه")
        .replace(/\u06A9/g, "ك")
        .replace(/\u06CC/g, "ي")
        .replace(/\u06BE/g, "ه")
        .replace(/\u0640/g, "")
        .replace(/\s+/g, " ")
        .trim();
    } catch (e) {
      return String(text).toLowerCase().trim();
    }
  }

  function extractKeywords(text) {
    var norm = normalize(text);
    if (!norm) return [];
    var parts = norm.split(/[^a-z0-9\u0621-\u064a\u0660-\u0669]+/);
    var out = [];
    var seen = Object.create(null);
    for (var i = 0; i < parts.length; i++) {
      var token = parts[i];
      if (!token || token.length < 3 || STOP_WORDS[token] || seen[token]) continue;
      if (out.length >= MAX_KEYWORDS_PER_ITEM) break;
      seen[token] = true;
      out.push(token);
    }
    return out;
  }

  function flexiblePattern(term) {
    var map = { "ا": "[اأإآٱ]", "ه": "[هة]", "ي": "[يىئ]", "و": "[وؤ]", "ك": "[كک]" };
    var out = "";
    for (var i = 0; i < term.length; i++) {
      var ch = term[i];
      out += (map[ch] || escapeRegExp(ch)) + "[ً-ْٰ]*";
    }
    return out;
  }

  function escapeRegExp(str) { return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  function createHighlightedFragment(rawText, rawQuery) {
    var frag = document.createDocumentFragment();
    var text = String(rawText == null ? "" : rawText);
    if (!text) return frag;
    var q = normalize(rawQuery);
    if (!q) { frag.appendChild(document.createTextNode(text)); return frag; }
    var terms = q.split(" ").filter(function (t) { return t.length >= 2; });
    if (!terms.length) { frag.appendChild(document.createTextNode(text)); return frag; }
    terms.sort(function (a, b) { return b.length - a.length; });
    var pattern;
    try { pattern = new RegExp("(" + terms.map(flexiblePattern).join("|") + ")", "gi"); }
    catch (e) { frag.appendChild(document.createTextNode(text)); return frag; }
    var lastIndex = 0, m;
    while ((m = pattern.exec(text)) !== null) {
      if (m.index > lastIndex) frag.appendChild(document.createTextNode(text.slice(lastIndex, m.index)));
      if (m[0].length) {
        var mark = document.createElement("mark");
        mark.className = "search-mark";
        mark.textContent = m[0];
        frag.appendChild(mark);
        lastIndex = m.index + m[0].length;
      } else { pattern.lastIndex++; }
      if (pattern.lastIndex > text.length) break;
    }
    if (lastIndex < text.length) frag.appendChild(document.createTextNode(text.slice(lastIndex)));
    return frag;
  }

  function getTypeLabel(type) {
    switch (type) {
      case "medicine": return "دواء";
      case "package": return "حزمة";
      case "question": return "سؤال";
      case "symptom": return "عرض";
      case "test": return "فحص";
      case "imaging": return "تصوير";
      case "procedure": return "إجراء";
      case "guideline": return "إرشاد";
      case "disease": return "مرض / سجل";
      default: return "سجل";
    }
  }

  function detectType(category, storeName, explicitType) {
    if (explicitType) {
      var ex = normalize(explicitType);
      var exRaw = String(explicitType).toLowerCase().trim();
      if (exRaw === "medicine" || exRaw === "drug" || ex === "دواء" || ex === "عقار") return "medicine";
      if (exRaw === "package" || exRaw === "pkg" || ex === "حزمه" || ex === "باقه") return "package";
      if (exRaw === "question" || ex === "سوال") return "question";
      if (exRaw === "symptom" || ex === "عرض" || ex === "اعراض") return "symptom";
      if (exRaw === "test" || exRaw === "lab" || ex === "فحص" || ex === "تحليل" || ex === "مختبر") return "test";
      if (exRaw === "imaging" || ex === "تصوير" || ex === "اشعه") return "imaging";
      if (exRaw === "procedure" || ex === "اجراء" || ex === "عمليه") return "procedure";
      if (exRaw === "guideline" || ex === "ارشاد" || ex === "دليل") return "guideline";
      if (exRaw === "disease" || ex === "مرض") return "disease";
    }
    var cat = normalize(category);
    var st = normalize(storeName);
    var combined = cat + " " + st;
    if (combined.indexOf("دواء") !== -1 || combined.indexOf("عقار") !== -1 || st.indexOf("drug") !== -1 || st.indexOf("pharm") !== -1 || isDrugStoreName(st)) return "medicine";
    if (combined.indexOf("حزمه") !== -1 || combined.indexOf("باقه") !== -1 || st.indexOf("package") !== -1 || st.indexOf("pkg") !== -1) return "package";
    if (combined.indexOf("سوال") !== -1 || st.indexOf("question") !== -1) return "question";
    if (combined.indexOf("اعراض") !== -1 || combined.indexOf("عرض") !== -1 || st.indexOf("symptom") !== -1) return "symptom";
    if (combined.indexOf("فحص") !== -1 || combined.indexOf("تحليل") !== -1 || combined.indexOf("مختبر") !== -1 || st.indexOf("test") !== -1 || st.indexOf("lab") !== -1) return "test";
    if (combined.indexOf("تصوير") !== -1 || combined.indexOf("اشعه") !== -1 || combined.indexOf("سونار") !== -1 || st.indexOf("imaging") !== -1 || st.indexOf("xray") !== -1 || st.indexOf("mri") !== -1) return "imaging";
    if (combined.indexOf("اجراء") !== -1 || combined.indexOf("عمليه") !== -1 || combined.indexOf("جراحه") !== -1 || st.indexOf("procedure") !== -1) return "procedure";
    if (combined.indexOf("ارشاد") !== -1 || combined.indexOf("دليل") !== -1 || st.indexOf("guideline") !== -1) return "guideline";
    return "disease";
  }
  function isDrugStoreName(value) {
    var s = normalize(value);
    return s === "drugs" || s === "drug" || s === "medicine" || s === "medicines" || s.indexOf("دواء") !== -1 || s.indexOf("ادويه") !== -1;
  }

  function extractExtraSearchText(record, primaryDesc, depth, seen) {
    if (!record || typeof record !== "object") return String(primaryDesc || "");
    if (depth == null) depth = 0;
    if (depth > 2) return "";
    if (!seen) { try { seen = new WeakSet(); } catch (e) { seen = null; } }
    if (seen) { try { if (seen.has(record)) return ""; seen.add(record); } catch (e) {} }
    var BLOCKED = { id: true, _id: true, key: true, store: true, _fromIndex: true, _score: true, _partial: true, uid: true, normTitle: true, normSub: true, normDesc: true, keywords: true,
      // v13.10.2: مفاتيح تقنية/تصنيفية لا تُدرج في نص البحث/الوصف
      packageId: true, packagePath: true, classificationSource: true, classificationEmbedded: true,
      classification_source: true, source_path: true, system_code: true, classificationSystemCode: true,
      sourceClassificationId: true, classificationVersion: true, approvedBatch: true, packageType: true,
      _originalCategory: true, _originalSubcategory: true, _originalMainGroup: true, legacy_ids: true,
      mergedFromPackage: true, ruleType: true, normalizationReason: true, sourceSystem: true,
      referenceUrl: true, referenceType: true, url: true, needs_review: true, confidence: true,
      reviewStatus: true, mergeNotes: true, pharmacistEdits: true, pharmacistNotes: true,
      classificationReviewRequired: true, subcategory_ar_old: true, taxonomy: true, embedded: true,
      fixed: true, legacyGroup: true, displaySystem: true, displaySubcategory: true, categoryAr: true,
      recordKind: true, contentNote: true };
    var parts = [];
    if (primaryDesc) parts.push(String(primaryDesc));
    var keys = Object.keys(record);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (BLOCKED[k] || k === "__proto__" || k === "constructor" || k === "prototype") continue;
      var v = record[k];
      if (typeof v === "string" && v.trim()) parts.push(v.trim());
      else if (typeof v === "number" && isFinite(v)) parts.push(String(v));
      else if (Array.isArray(v)) {
        for (var j = 0; j < v.length; j++) {
          var it = v[j];
          if (typeof it === "string" && it.trim()) parts.push(it.trim());
          else if (it && typeof it === "object" && depth < 2) {
            var sub = extractExtraSearchText(it, "", depth + 1, seen);
            if (sub) parts.push(sub);
          }
          if (parts.join(" ").length > MAX_EXTRA_CHARS) break;
        }
      } else if (v && typeof v === "object" && depth < 2) {
        var nested = extractExtraSearchText(v, "", depth + 1, seen);
        if (nested) parts.push(nested);
      }
      if (parts.join(" ").length > MAX_EXTRA_CHARS) break;
    }
    var joined = parts.join(" ");
    return joined.length > MAX_EXTRA_CHARS ? joined.slice(0, MAX_EXTRA_CHARS) : joined;
  }

  function getMedicalPackageCatalogItems() {
    var cat = window.MedicalPackageCatalog;
    if (!cat) return [];
    try {
      if (typeof cat === "function") {
        var res = cat();
        if (Array.isArray(res)) return res;
        if (res && Array.isArray(res.packages)) return res.packages;
        if (res && Array.isArray(res.items)) return res.items;
        return [];
      }
      if (Array.isArray(cat)) return cat;
      if (cat && typeof cat === "object") {
        if (Array.isArray(cat.packages)) return cat.packages;
        if (Array.isArray(cat.items)) return cat.items;
        if (Array.isArray(cat.records)) return cat.records;
        if (Array.isArray(cat.data)) return cat.data;
        if (Array.isArray(cat.catalog)) return cat.catalog;
        var out = [];
        var keys = Object.keys(cat);
        for (var i = 0; i < keys.length; i++) {
          var v = cat[keys[i]];
          if (Array.isArray(v)) { for (var j = 0; j < v.length; j++) out.push(v[j]); }
        }
        return out;
      }
    } catch (e) { try { console.error("[Search V5.0] MedicalPackageCatalog read failed", e); } catch (_) {} }
    return [];
  }

  function buildUnifiedItems() {
    var items = [];
    var seenUid = Object.create(null);
    var seenIdTitle = Object.create(null);
    var lookup = Object.create(null);
    var kwIndex = Object.create(null);

    function pushNormalized(source, type, id, title, subtitle, description, raw, storeName, recordKey, explicitType) {
      var cleanTitle = String(title || "").trim();
      var cleanDesc = String(description || "").trim();
      var searchableExtra = "";
      try { searchableExtra = extractExtraSearchText(raw, cleanDesc); } catch (e) { searchableExtra = cleanDesc; }
      if (!cleanTitle && !searchableExtra) return;
      var rawId = (id != null && id !== "") ? String(id) : cleanTitle;
      var cleanId = rawId.slice(0, 80);
      var uid = source + "::" + String(storeName || "") + "::" + type + "::" + cleanId;
      if (seenUid[uid]) return;
      var fallbackTitle = cleanTitle ? "" : (sanitizeRelationText(cleanDesc) || sanitizeRelationText(searchableExtra));
      var finalTitle = cleanTitle || fallbackTitle.slice(0, 70);
      if (!finalTitle) { return; }
      var normTitle = normalize(finalTitle);
      var idTitleKey = type + "::" + cleanId + "::" + normTitle;
      if (seenIdTitle[idTitleKey]) return;
      seenUid[uid] = true;
      seenIdTitle[idTitleKey] = true;
      var normSub = normalize(subtitle);
      var normDesc = normalize(searchableExtra);
      var keywords = extractKeywords(finalTitle + " " + subtitle + " " + searchableExtra);
      var entryObj = {
        uid: uid, type: type, id: cleanId, title: finalTitle,
        subtitle: String(subtitle || "").trim(),
        description: cleanDesc || searchableExtra.slice(0, MAX_DESC_CHARS),
        normTitle: normTitle, normSub: normSub, normDesc: normDesc, keywords: keywords,
        store: storeName || source, key: recordKey != null ? recordKey : id, data: raw
      };
      items.push(entryObj);
      lookup[uid] = entryObj;
      if (!lookup[type + "::" + cleanId]) lookup[type + "::" + cleanId] = entryObj;
      for (var k = 0; k < keywords.length; k++) {
        var kw = keywords[k];
        if (!kwIndex[kw]) kwIndex[kw] = [];
        kwIndex[kw].push(uid);
      }
    }

    function altTitle(rec) {
      var alt = rec.altName;
      if (Array.isArray(alt)) return " (" + alt.filter(function (x) { return typeof x === "string" && x.trim(); }).join(" / ") + ")";
      if (typeof alt === "string" && alt.trim()) return " (" + alt.trim() + ")";
      return "";
    }

    try {
      var appState = (window.App && window.App.state) || null;
      var globalData = (appState && Array.isArray(appState.globalData)) ? appState.globalData : [];
      for (var i = 0; i < globalData.length; i++) {
        var entry = globalData[i] || {};
        var rec = (entry && entry.record) || entry || {};
        var storeName = (entry && entry.store) || rec.store || "";
        // الأدوية مصدرها v3.36 في MedicalPackageCatalog؛ لا نفهرس نسخة IndexedDB القديمة.
        if (isDrugStoreName(storeName) && window.MedicalPackageCatalog && Array.isArray(window.MedicalPackageCatalog.drugs)) continue;
        var title = rec.name || rec.title || rec.arabic_name || rec.arabicName || rec.disease_name || rec.drug_name || rec.question || "";
        var subtitle = rec.category || rec.section || storeName || "";
        var desc = rec.summary || rec.description || rec.overview || rec.notes || rec.answer || "";
        var id = (rec.id != null && rec.id !== "") ? rec.id : ((rec._id != null && rec._id !== "") ? rec._id : ((rec.packageId != null) ? rec.packageId : ((rec.code != null) ? rec.code : i)));
        pushNormalized("globalData", detectType(subtitle, storeName, rec.type), id, String(title) + altTitle(rec), subtitle, desc, rec, storeName, (entry && entry.key != null) ? entry.key : id, rec.type);
      }

      var searchIndex = (appState && Array.isArray(appState.searchIndex)) ? appState.searchIndex : [];
      for (var si = 0; si < searchIndex.length; si++) {
        var card = searchIndex[si] || {};
        if (isDrugStoreName(card.store) && window.MedicalPackageCatalog && Array.isArray(window.MedicalPackageCatalog.drugs)) continue;
        pushNormalized("searchIndex", detectType(card.category || card.store, card.store, card.type), (card.key != null ? card.key : si), card.title || "", card.category || card.store || "", card.snippet || card.text || "", { _fromIndex: true, store: card.store, key: card.key }, card.store || "", card.key, card.type);
      }

      if (appState && Array.isArray(appState.globalQuestions)) {
        for (var qIdx = 0; qIdx < appState.globalQuestions.length; qIdx++) {
          var qItem = appState.globalQuestions[qIdx] || {};
          pushNormalized("globalQuestions", "question", (qItem.id != null ? qItem.id : "q_" + qIdx), qItem.question || qItem.title || qItem.name || "", "سؤال طبي", qItem.answer || qItem.summary || qItem.description || "", qItem, "questions", (qItem.id != null ? qItem.id : "q_" + qIdx), "question");
        }
      }

      var db = Array.isArray(window.MEDICAL_DB) ? window.MEDICAL_DB : [];
      for (var j = 0; j < db.length; j++) {
        var d = db[j] || {};
        var dCat = d.category || "";
        pushNormalized("MEDICAL_DB", detectType(dCat, "MEDICAL_DB", d.type), (d.id != null ? d.id : "db_" + j), String(d.name || d.title || "") + altTitle(d), dCat, d.summary || d.description || "", d, "MEDICAL_DB", (d.id != null ? d.id : "db_" + j), d.type);
      }

      var pkgs = Array.isArray(window.PACKAGES) ? window.PACKAGES : [];
      for (var k = 0; k < pkgs.length; k++) {
        var p = pkgs[k] || {};
        var pId = (p.id != null && p.id !== "") ? p.id : ((p.packageId != null) ? p.packageId : ((p._id != null) ? p._id : "pkg_" + k));
        pushNormalized("PACKAGES", "package", pId, p.title || p.name || "", p.category || "حزمة", p.description || p.summary || "", p, "PACKAGES", pId, "package");
      }

      var catalogItems = getMedicalPackageCatalogItems();
      for (var c = 0; c < catalogItems.length; c++) {
        var ci = catalogItems[c] || {};
        // تُضاف سجلات الأدوية v3.36 في المسار المتخصص أدناه، لا كحزم عامة.
        if (ci && (ci.packageType === "drugs" || (ci.mainGroup && ci.category && ci.nameAr))) continue;
        var cId = (ci.id != null && ci.id !== "") ? ci.id : ((ci.packageId != null) ? ci.packageId : ((ci._id != null) ? ci._id : ((ci.code != null) ? ci.code : "catalog_" + c)));
        var cTitle = ci.title || ci.name || ci.nameAr || ci.arabicName || ci.name_ar || ci.nameEn || ci.drug_name || "";
        var cDesc = ci.description || ci.summary || ci.details || ci.definition || ci.overview || ci.notes || "";
        pushNormalized("MedicalPackageCatalog", "package", cId, cTitle, ci.category || ci.section || "حزمة", cDesc, ci, "MedicalPackageCatalog", cId, "package");
      }
      var catalogDrugs = window.MedicalPackageCatalog && Array.isArray(window.MedicalPackageCatalog.drugs) ? window.MedicalPackageCatalog.drugs : [];
      for (var di = 0; di < catalogDrugs.length; di++) {
        var drug = catalogDrugs[di] || {};
        var drugId = (drug.id != null && drug.id !== "") ? drug.id : "catalog_drug_" + di;
        var drugTitle = drug.nameAr || drug.name || drug.title || drug.drug_name || drug.nameEn || "";
        var drugSubtitle = drug.category || drug.system || drug.mainGroup || "الأدوية";
        var drugDescription = drug.summary || drug.description || drug.mechanismOfAction || drug.pharmacologicalClass || "";
        pushNormalized("MedicalPackageCatalog", "medicine", drugId, drugTitle, drugSubtitle, drugDescription, drug, "drugs", drugId, "medicine");
      }
    } catch (e) {
      try { console.error("[Search V5.0] buildUnifiedItems failed", e); } catch (_) {}
    }

    itemLookupMap = lookup;
    keywordIndex = kwIndex;
    return items;
  }

  function getUnifiedItems() {
    if (cachedItems) return cachedItems;
    cachedItems = buildUnifiedItems();
    return cachedItems;
  }

  function invalidateIndex() {
    cachedItems = null;
    itemLookupMap = null;
    keywordIndex = null;
    resultCache.clear();
    searchState.cacheVersion++;
    searchState.cacheHits = 0;
  }

  function clearCache() { invalidateIndex(); }

  function resolveToUnified(item) {
    if (!item) return null;
    if (item.normTitle != null && item.normDesc != null && item.keywords) return item;
    if (item.uid && itemLookupMap && itemLookupMap[item.uid]) return itemLookupMap[item.uid];
    if (item.type && item.id && itemLookupMap && itemLookupMap[item.type + "::" + item.id]) return itemLookupMap[item.type + "::" + item.id];
    return item;
  }

  function getExplicitRelatedIds(data) {
    var out = [];
    if (!data || typeof data !== "object") return out;
    var fields = ["relatedIds", "related_ids", "relatedDiseases", "relatedMedicines", "relatedPackages", "relatedQuestions", "related", "links"];
    for (var i = 0; i < fields.length; i++) {
      var v = data[fields[i]];
      if (Array.isArray(v)) { for (var j = 0; j < v.length; j++) { if (v[j] != null) out.push(String(v[j])); } }
      else if (typeof v === "string" && v.trim()) out.push(v.trim());
    }
    return out;
  }

  function computeRelationScore(sourceItem, candidateItem) {
    var src = resolveToUnified(sourceItem);
    var cand = candidateItem;
    if (!src || !cand || src.uid === cand.uid) return { score: 0, reason: "" };
    var sTitle = src.normTitle || "";
    var sDesc = src.normDesc || "";
    var sSub = src.normSub || "";
    var sKw = src.keywords || [];
    var cTitle = cand.normTitle || "";
    var cDesc = cand.normDesc || "";
    var cSub = cand.normSub || "";
    var cKw = cand.keywords || [];
    var relScore = 0;
    var reasons = [];

    var srcIds = getExplicitRelatedIds(src.data);
    var candIds = getExplicitRelatedIds(cand.data);
    var hasExplicit = false;
    for (var ei = 0; ei < srcIds.length; ei++) { if (srcIds[ei] === String(cand.id) || srcIds[ei] === cand.uid) { hasExplicit = true; break; } }
    if (!hasExplicit) { for (var ej = 0; ej < candIds.length; ej++) { if (candIds[ej] === String(src.id) || candIds[ej] === src.uid) { hasExplicit = true; break; } } }
    if (hasExplicit) { relScore += 60; reasons.push("علاقة صريحة"); }

    if (sTitle && sTitle.length >= 3) {
      if (cDesc.indexOf(sTitle) !== -1 || cTitle.indexOf(sTitle) !== -1) { relScore += 45; reasons.push("مرتبط بالاسم"); }
    }
    if (cTitle && cTitle.length >= 3) {
      if (sDesc.indexOf(cTitle) !== -1 || sTitle.indexOf(cTitle) !== -1) { relScore += 45; reasons.push("مذكور في المحتوى"); }
    }
    if (sSub && cSub && sSub === cSub) { relScore += 8; reasons.push(cand.subtitle || getTypeLabel(cand.type)); }
    else if (src.store && cand.store && normalize(src.store) === normalize(cand.store) && src.store !== cand.store) { relScore += 6; reasons.push(getTypeLabel(cand.type)); }
    if (src.type !== cand.type) relScore += 4;
    if (sKw.length && cKw.length) {
      var candSet = Object.create(null);
      for (var i = 0; i < cKw.length; i++) candSet[cKw[i]] = true;
      var shared = 0;
      for (var j = 0; j < sKw.length; j++) { if (candSet[sKw[j]]) shared++; }
      if (shared > 0) {
        relScore += Math.min(shared * 6, 30);
        if (!reasons.length) reasons.push(shared + " كلمات مشتركة");
      }
    }
    return { score: relScore, reason: reasons.length ? reasons[0] : getTypeLabel(cand.type) };
  }

  function findRelatedItems(targetItem) {
    var src = resolveToUnified(targetItem);
    if (!src) return [];
    var allItems = getUnifiedItems();
    var ranked = [];
    for (var i = 0; i < allItems.length; i++) {
      var cand = allItems[i];
      var res = computeRelationScore(src, cand);
      if (res && res.score >= RELATED_MIN_SCORE) ranked.push({ item: cand, score: res.score, reason: res.reason });
    }
    ranked.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      var t = a.item.title.localeCompare(b.item.title, "ar");
      if (t !== 0) return t;
      return String(a.item.uid).localeCompare(String(b.item.uid));
    });
    return ranked.slice(0, MAX_RELATED_ITEMS);
  }

  function scoreItem(item, normQuery, terms, allowPartial) {
    var score = 0;
    var t = item.normTitle || "";
    var s = item.normSub || "";
    var d = item.normDesc || "";
    if (!t && !s && !d) return { score: 0, partial: false };
    if (t === normQuery) score += 120;
    else if (t.indexOf(normQuery) === 0) score += 85;
    else if (t.indexOf(normQuery) !== -1) score += 60;
    if (s.indexOf(normQuery) !== -1) score += 25;
    if (d.indexOf(normQuery) !== -1) score += 20;
    var matched = 0;
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      var inTitle = t.indexOf(term) !== -1;
      var inSub = s.indexOf(term) !== -1;
      var inDesc = d.indexOf(term) !== -1;
      if (inTitle || inSub || inDesc) {
        matched++;
        if (inTitle) score += 18;
        if (inSub) score += 8;
        if (inDesc) score += 5;
      } else if (!allowPartial) return { score: 0, partial: false };
    }
    if (allowPartial && terms.length > 1) {
      if (matched === 0) return { score: 0, partial: false };
      if (matched < terms.length) {
        score = Math.max(1, Math.floor(score * 0.45)) + matched * 4;
        return { score: score, partial: true };
      }
    }
    return { score: score, partial: false };
  }

  function executeSearch(normQuery, filterType) {
    var allItems = getUnifiedItems();
    var terms = normQuery.split(" ").filter(function (w) { return w.length > 0; });
    var strictMatched = [];
    var seenIds = Object.create(null);
    function toResult(item, res) {
      return { uid: item.uid, type: item.type, id: item.id, title: item.title, subtitle: item.subtitle, description: item.description, store: item.store, key: item.key, data: item.data, _score: res.score, _partial: !!res.partial };
    }
    function scoreList(list, allowPartial, target) {
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (!item) continue;
        if (filterType !== "all" && item.type !== filterType) continue;
        if (seenIds[item.uid]) continue;
        var res = scoreItem(item, normQuery, terms, allowPartial);
        if (res.score > 0) { seenIds[item.uid] = true; target.push(toResult(item, res)); }
      }
    }
    var candidateList = allItems;
    try {
      if (keywordIndex && terms.length) {
        var candUids = Object.create(null);
        var candItems = [];
        for (var ti = 0; ti < terms.length; ti++) {
          var postings = keywordIndex[terms[ti]];
          if (postings) { for (var pi = 0; pi < postings.length; pi++) { var u = postings[pi]; if (!candUids[u]) { candUids[u] = true; if (itemLookupMap && itemLookupMap[u]) candItems.push(itemLookupMap[u]); } } }
        }
        if (candItems.length && candItems.length < allItems.length) candidateList = candItems;
      }
    } catch (e) { candidateList = allItems; }
    scoreList(candidateList, false, strictMatched);
    if (strictMatched.length < MIN_STRICT_RESULTS) {
      var rest = [];
      for (var ri = 0; ri < allItems.length; ri++) { if (!seenIds[allItems[ri].uid]) rest.push(allItems[ri]); }
      scoreList(rest, false, strictMatched);
    }
    strictMatched.sort(function (a, b) {
      if (b._score !== a._score) return b._score - a._score;
      var t = a.title.localeCompare(b.title, "ar");
      if (t !== 0) return t;
      return String(a.uid).localeCompare(String(b.uid));
    });
    var partialMatched = [];
    if (terms.length > 1) {
      scoreList(allItems, true, partialMatched);
      partialMatched.sort(function (a, b) {
        if (b._score !== a._score) return b._score - a._score;
        var t2 = a.title.localeCompare(b.title, "ar");
        if (t2 !== 0) return t2;
        return String(a.uid).localeCompare(String(b.uid));
      });
    }
    return strictMatched.concat(partialMatched);
  }

  function cacheKey(query, filter) { return searchState.cacheVersion + "|" + query + "|" + filter; }
  function getCachedResults(key) {
    if (!resultCache.has(key)) return null;
    var val = resultCache.get(key);
    resultCache.delete(key);
    resultCache.set(key, val);
    return val;
  }
  function setCachedResults(key, results) {
    if (resultCache.has(key)) resultCache.delete(key);
    else if (resultCache.size >= MAX_CACHE_SIZE) { var oldest = resultCache.keys().next().value; resultCache.delete(oldest); }
    resultCache.set(key, results);
  }

  function disconnectObservers() {
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (_) {} rafId = null; }
    if (intersectionObs) { try { intersectionObs.disconnect(); } catch (_) {} intersectionObs = null; }
  }
  function cancelIdleTask() {
    if (!idleId) return;
    try { if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId); else clearTimeout(idleId); } catch (_) {}
    idleId = null;
  }
  function logSearchInfo() {
    try { console.debug("[Search V5.0] query=" + searchState.query + " | filter=" + searchState.filter + " | count=" + searchState.results.length + " | source=" + searchState.source + " | time=" + searchState.searchTime.toFixed(2) + "ms | cacheHits=" + searchState.cacheHits); } catch (_) {}
  }

  function saveMainNodes() {
    var main = getMain();
    if (!main) return;
    var frag = document.createDocumentFragment();
    while (main.firstChild) frag.appendChild(main.firstChild);
    savedMainFragment = frag;
    searchState.savedScrollY = window.scrollY || 0;
  }
  function restoreMainNodes() {
    var main = getMain();
    if (!main || !savedMainFragment) return;
    try { main.replaceChildren(savedMainFragment); } catch (e) { while (savedMainFragment.firstChild) main.appendChild(savedMainFragment.firstChild); }
    var y = searchState.savedScrollY || 0;
    savedMainFragment = null;
    try { window.scrollTo(0, y); } catch (_) {}
  }
  function saveSearchPageNodes() {
    var main = getMain();
    if (!main) return;
    if (savedSearchFragment) return;
    var frag = document.createDocumentFragment();
    while (main.firstChild) frag.appendChild(main.firstChild);
    savedSearchFragment = frag;
    searchState.savedSearchScrollY = window.scrollY || 0;
  }
  function restoreSearchPageNodes() {
    var main = getMain();
    if (!main || !savedSearchFragment) return false;
    try { main.replaceChildren(savedSearchFragment); } catch (e) { while (savedSearchFragment.firstChild) main.appendChild(savedSearchFragment.firstChild); }
    savedSearchFragment = null;
    var y = searchState.savedSearchScrollY || 0;
    try { window.scrollTo(0, y); } catch (_) {}
    try { setupObservers(); } catch (_) {}
    var uid = searchState.savedFocusUid;
    if (uid) {
      try {
        var row = main.querySelector('[data-uid="' + escapeAttr(uid) + '"]');
        if (row) row.focus({ preventScroll: true });
        else { var inp = document.getElementById("globalSearchInput"); if (inp) inp.focus({ preventScroll: true }); }
      } catch (_) {}
    }
    return true;
  }

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }

  function buildSearchPageDOM() {
    var page = el("div", "search-page");
    var header = el("div", "search-header");
    var backBtn = el("button", "back-btn", "← رجوع");
    backBtn.type = "button";
    backBtn.id = "searchBackBtn";
    backBtn.setAttribute("aria-label", "رجوع وإغلاق البحث");
    backBtn.addEventListener("click", closeSearchPage);
    var title = el("h2", "search-title", "بحث ذكي");
    header.appendChild(backBtn);
    header.appendChild(title);
    page.appendChild(header);

    var wrap = el("div", "search-input-wrap");
    var input = document.createElement("input");
    input.id = "globalSearchInput";
    input.className = "search-input";
    input.type = "search";
    input.setAttribute("placeholder", "ابحث عن مرض أو دواء أو حزمة أو سؤال...");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("aria-label", "حقل البحث");
    input.value = searchState.query || "";
    var clearBtn = el("button", "clear-search-btn", "×");
    clearBtn.type = "button";
    clearBtn.id = "clearSearchBtn";
    clearBtn.setAttribute("aria-label", "مسح البحث");
    clearBtn.title = "مسح البحث";
    clearBtn.addEventListener("click", function () {
      searchState.query = "";
      searchState.lastQuery = "";
      searchState.lastFilter = "";
      var inp = document.getElementById("globalSearchInput");
      if (inp) { inp.value = ""; try { inp.focus(); } catch (_) {} }
      runSearch();
    });
    wrap.appendChild(input);
    wrap.appendChild(clearBtn);
    page.appendChild(wrap);

    var filters = el("div", "search-filters");
    filters.id = "globalSearchFilters";
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "فلاتر البحث");
    filters.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(".filter-btn") : null;
      if (!btn) return;
      var nextFilter = btn.getAttribute("data-filter") || "all";
      if (searchState.filter === nextFilter) return;
      searchState.filter = nextFilter;
      searchState.currentPage = 1;
      renderFilters();
      runSearch();
    });
    page.appendChild(filters);

    var results = el("div", "search-results");
    results.id = "globalSearchResults";
    results.setAttribute("aria-live", "polite");
    results.addEventListener("click", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest(".record-row") : null;
      if (!row) {
        var more = ev.target && ev.target.closest ? ev.target.closest("#loadMoreBtn") : null;
        if (more) { searchState.currentPage++; renderResults(); }
        return;
      }
      var uidAttr = row.getAttribute("data-uid");
      var resultId = row.getAttribute("data-id");
      var resultType = row.getAttribute("data-type");
      var chosen = findResultById(resultId, resultType, uidAttr);
      if (chosen) openResultDetails(chosen);
    });
    results.addEventListener("keydown", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest(".record-row") : null;
      if (!row) return;
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); row.click(); }
      else if (ev.key === "ArrowDown") { ev.preventDefault(); var next = row.nextElementSibling; while (next && !next.classList.contains("record-row")) next = next.nextElementSibling; if (next) next.focus({ preventScroll: false }); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); var prev = row.previousElementSibling; while (prev && !prev.classList.contains("record-row")) prev = prev.previousElementSibling; if (prev) prev.focus({ preventScroll: false }); }
    });
    page.appendChild(results);

    var disc = el("div", "medical-disclaimer", "المحتوى معلوماتي فقط ولا يغني عن استشارة الطبيب أو الصيدلي. الروابط المرتبطة آلية للاستكشاف فقط ولا تعني توصية علاجية.");
    page.appendChild(disc);
    return page;
  }

  function openSearchPage(params) {
    if (typeof params === "string") params = { query: params };
    else if (params && typeof params.preventDefault === "function" && params.target) params = {};
    params = params || {};
    var main = getMain();
    if (!main) return false;

    if (searchState.isOpen && !searchState.detailsOpen && !params.force) {
      if (params.query != null && String(params.query) !== searchState.query) {
        searchState.query = String(params.query);
        var existingInput = document.getElementById("globalSearchInput");
        if (existingInput) existingInput.value = searchState.query;
        searchState.lastQuery = "";
        searchState.lastFilter = "";
        runSearch();
      } else {
        var focusInput = document.getElementById("globalSearchInput");
        if (focusInput) { try { focusInput.focus(); } catch (_) {} }
      }
      return true;
    }

    if (searchState.isOpen && searchState.detailsOpen) {
      searchState.detailsOpen = false;
      searchState.detailsToken++;
      var detailQueryChanged = params.query != null && String(params.query) !== searchState.query;
      if (detailQueryChanged) {
        searchState.query = String(params.query);
        searchState.lastQuery = "";
        searchState.lastFilter = "";
      }
      if (restoreSearchPageNodes()) {
        var restoredInput = document.getElementById("globalSearchInput");
        if (restoredInput) restoredInput.value = searchState.query;
        renderFilters();
        renderResults();
        if (detailQueryChanged) runSearch();
        return true;
      }
    }

    if (params.query != null) searchState.query = String(params.query);
    if (!searchState.isOpen) { saveMainNodes(); searchState.isOpen = true; }
    searchState.detailsOpen = false;

    while (main.firstChild) main.removeChild(main.firstChild);
    main.appendChild(buildSearchPageDOM());
    var input = document.getElementById("globalSearchInput");
    if (input) {
      input.addEventListener("input", function () { searchState.query = input.value; scheduleSearch(); });
      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") { event.preventDefault(); clearTimeout(debounceTimer); searchState.lastQuery = ""; searchState.lastFilter = ""; runSearch(); }
        else if (event.key === "Escape") {
          if (searchState.query) { input.value = ""; searchState.query = ""; searchState.lastQuery = ""; searchState.lastFilter = ""; runSearch(); }
          else closeSearchPage();
        }
      });
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(function () { requestAnimationFrame(function () { try { input.focus(); } catch (_) {} }); });
      }
    }
    renderFilters();
    renderResults();
    setupObservers();
    try { window.scrollTo(0, 0); } catch (_) {}
    try { if (window.history && window.history.pushState && !window.history.state) window.history.pushState({ searchV5: true }, ""); } catch (_) {}
    return true;
  }

  function closeSearchPage() {
    var main = getMain();
    disconnectObservers();
    cancelIdleTask();
    clearTimeout(debounceTimer);
    searchState.searchToken++;
    searchState.detailsToken++;
    if (main) {
      if (savedMainFragment && savedMainFragment.childNodes.length) restoreMainNodes();
      else if (savedSearchFragment) { savedSearchFragment = null; }
    }
    searchState.isOpen = false;
    searchState.query = "";
    searchState.filter = "all";
    searchState.results = [];
    searchState.lastQuery = "";
    searchState.lastFilter = "";
    searchState.currentPage = 1;
    searchState.detailsOpen = false;
    searchState.isSearching = false;
    searchState.hasPending = false;
    searchState.pendingQuery = "";
    searchState.pendingFilter = "all";
    savedSearchFragment = null;
  }

  function scheduleSearch() { clearTimeout(debounceTimer); debounceTimer = setTimeout(runSearch, 160); }

  function runPendingSearch() {
    if (!searchState.hasPending) return;
    var pendingQuery = searchState.pendingQuery;
    var pendingFilter = searchState.pendingFilter;
    searchState.hasPending = false;
    searchState.pendingQuery = "";
    searchState.pendingFilter = "all";
    var pendingInput = document.getElementById("globalSearchInput");
    if (pendingInput && pendingInput.value !== pendingQuery) pendingQuery = pendingInput.value;
    searchState.query = pendingQuery;
    searchState.filter = pendingFilter;
    searchState.lastQuery = "";
    searchState.lastFilter = "";
    if (pendingInput && pendingInput.value !== pendingQuery) pendingInput.value = pendingQuery;
    renderFilters();
    runSearch();
  }

  function runSearch() {
    if (!searchState.isOpen) return;
    var normQuery = normalize(searchState.query);
    var searchFilter = searchState.filter;
    if (searchState.isSearching) {
      searchState.hasPending = true;
      searchState.pendingQuery = searchState.query;
      searchState.pendingFilter = searchState.filter;
      return;
    }
    var myToken = ++searchState.searchToken;
    if (normQuery === searchState.lastQuery && searchFilter === searchState.lastFilter) return;
    searchState.lastQuery = normQuery;
    searchState.lastFilter = searchFilter;
    searchState.currentPage = 1;
    if (!normQuery) {
      searchState.results = [];
      searchState.totalResults = 0;
      searchState.source = "";
      searchState.searchTime = 0;
      renderResults();
      return;
    }
    var key = cacheKey(normQuery, searchFilter);
    var cached = getCachedResults(key);
    if (cached) {
      searchState.cacheHits++;
      searchState.results = cached;
      searchState.totalResults = cached.length;
      searchState.source = "cache";
      searchState.searchTime = 0;
      searchState.isSearching = false;
      renderResults();
      logSearchInfo();
      return;
    }
    searchState.isSearching = true;
    renderResults();
    var start = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    var task = function () {
      idleId = null;
      if (myToken !== searchState.searchToken || !searchState.isOpen) { searchState.isSearching = false; return; }
      var filtered = [];
      try { filtered = executeSearch(normQuery, searchFilter); }
      catch (e) {
        try { console.error("[Search V5.0] executeSearch failed", e); } catch (_) {}
        var box = document.getElementById("globalSearchResults");
        if (box) { var err = el("div", "empty-state", "تعذر إتمام البحث، حاول مرة أخرى."); box.replaceChildren(err); }
        searchState.results = [];
        searchState.totalResults = 0;
        searchState.isSearching = false;
        runPendingSearch();
        return;
      }
      searchState.results = filtered;
      searchState.totalResults = filtered.length;
      searchState.searchTime = ((typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()) - start;
      searchState.source = "index";
      searchState.isSearching = false;
      try { setCachedResults(key, filtered); } catch (_) {}
      renderResults();
      logSearchInfo();
      runPendingSearch();
    };
    if (typeof window.requestIdleCallback === "function") { idleId = window.requestIdleCallback(task, { timeout: 180 }); }
    else idleId = setTimeout(task, 0);
  }

  function renderFilters() {
    var box = document.getElementById("globalSearchFilters");
    if (!box) return;
    var filters = [
      { id: "all", label: "الكل" }, { id: "disease", label: "الأمراض" }, { id: "medicine", label: "الأدوية" },
      { id: "package", label: "الحزم" }, { id: "question", label: "الأسئلة" }, { id: "symptom", label: "الأعراض" },
      { id: "test", label: "الفحوصات" }, { id: "imaging", label: "التصوير" }, { id: "procedure", label: "الإجراءات" },
      { id: "guideline", label: "الإرشادات" }
    ];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < filters.length; i++) {
      var f = filters[i];
      var btn = el("button", "filter-btn" + (searchState.filter === f.id ? " active" : ""), f.label);
      btn.type = "button";
      btn.setAttribute("data-filter", f.id);
      btn.setAttribute("aria-pressed", searchState.filter === f.id ? "true" : "false");
      frag.appendChild(btn);
    }
    box.replaceChildren(frag);
  }

  /*
   * بعض السجلات لا تحتوي وصفاً نصياً، فيُبنى الوصف من كل الحقول
   * ومنها معرّفات العلاقات (spec-... / sym-... / test-... / drug-...).
   * عرضها في بطاقة النتيجة يجعل البطاقة تبدو مشوّهة وغير مفهومة للمستخدم،
   * لذلك نستبعد الرموز الشبيهة بالمعرّفات ونُبقي النص الطبي فقط.
   */
  var RELATION_ID_RE = /^(?:spec|sym|symptom|test|drug|dis|disease|rf|redflag|img|imaging|proc|procedure|pkg|package|q|src|source|link|icd)[-_][a-z0-9][a-z0-9_-]*$/i;

  function sanitizeRelationText(text) {
    var value = String(text == null ? "" : text);

    if (!value) {
      return "";
    }

    var tokens = value.split(/\s+/);
    var kept = [];

    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i].replace(/^[,;،؛.]+|[,;،؛.]+$/g, "");

      if (!token) {
        continue;
      }

      if (RELATION_ID_RE.test(token)) {
        continue;
      }

      kept.push(tokens[i]);
    }

    return kept.join(" ").replace(/\s{2,}/g, " ").trim();
  }

  function renderResults() {
    var box = document.getElementById("globalSearchResults");
    if (!box) return;
    var normQuery = normalize(searchState.query);
    if (searchState.isSearching) { box.replaceChildren(el("div", "loading-state", "جارٍ البحث في السجلات...")); return; }
    if (!normQuery) {
      var emptyWrap = el("div", "empty-state");
      emptyWrap.appendChild(document.createTextNode("اكتب كلمة للبحث عن مرض أو دواء أو حزمة أو سؤال طبي."));
      var sugg = el("div", "search-suggestions");
      var suggLabels = ["الأمراض", "الأدوية", "الحزم", "الأسئلة"];
      var suggFilters = ["disease", "medicine", "package", "question"];
      for (var si = 0; si < suggLabels.length; si++) {
        (function (lbl, flt) {
          var b = el("button", "suggestion-btn", lbl);
          b.type = "button";
          b.addEventListener("click", function () { searchState.filter = flt; renderFilters(); var inp = document.getElementById("globalSearchInput"); if (inp) { try { inp.focus(); } catch (_) {} } });
          sugg.appendChild(b);
        })(suggLabels[si], suggFilters[si]);
      }
      emptyWrap.appendChild(sugg);
      box.replaceChildren(emptyWrap);
      return;
    }
    if (!searchState.results.length) {
      var noRes = el("div", "empty-state", "لا توجد نتائج مطابقة لـ «" + searchState.query.trim() + "». جرب كلمة أقصر، أو احذف كلمة من البحث، أو ابحث في تصنيف آخر.");
      box.replaceChildren(noRes);
      return;
    }
    var maxVisible = searchState.currentPage * searchState.pageSize;
    var visible = searchState.results.slice(0, maxVisible);
    var frag = document.createDocumentFragment();
    var count = el("div", "results-count", "يتم عرض " + visible.length + " من " + searchState.results.length + " نتيجة");
    frag.appendChild(count);
    for (var i = 0; i < visible.length; i++) {
      var item = visible[i];
      var row = el("div", "record-row");
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.setAttribute("data-uid", escapeAttr(item.uid || ""));
      row.setAttribute("data-id", escapeAttr(String(item.id)));
      row.setAttribute("data-type", escapeAttr(item.type));
      row.setAttribute("aria-label", item.title);
      var titleDiv = el("div", "record-title");
      titleDiv.appendChild(createHighlightedFragment(item.title, searchState.query));
      row.appendChild(titleDiv);
      var subLabel = item.subtitle ? sanitizeRelationText(item.subtitle) : "";
      if (item._partial) subLabel = (subLabel ? subLabel + " · " : "") + "مطابقة جزئية";
      if (subLabel) { var sub = el("div", "record-subtitle", subLabel); row.appendChild(sub); }
      var cleanDescription = item.description ? sanitizeRelationText(String(item.description).slice(0, 250)) : "";
      if (cleanDescription) { var desc = el("div", "record-desc"); desc.appendChild(createHighlightedFragment(cleanDescription, searchState.query)); row.appendChild(desc); }
      frag.appendChild(row);
    }
    if (maxVisible < searchState.results.length) {
      var remaining = searchState.results.length - maxVisible;
      var more = el("button", "load-more-btn", "عرض المزيد (" + remaining + " متبقية)");
      more.type = "button";
      more.id = "loadMoreBtn";
      frag.appendChild(more);
    }
    box.replaceChildren(frag);
    setupObservers();
  }

  function findResultById(resultId, resultType, uidAttr) {
    for (var i = 0; i < searchState.results.length; i++) {
      var item = searchState.results[i];
      if (uidAttr && item.uid === uidAttr) return item;
      if (String(item.id) === String(resultId) && item.type === resultType) return item;
    }
    if (uidAttr && itemLookupMap && itemLookupMap[uidAttr]) return itemLookupMap[uidAttr];
    return null;
  }

  function setupObservers() {
    var box = document.getElementById("globalSearchResults");
    disconnectObservers();
    if (!box) return;
    if (typeof IntersectionObserver === "function") {
      try {
        intersectionObs = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) { if (entries[i].isIntersecting) entries[i].target.classList.add("visible"); }
        }, { rootMargin: "100px" });
        var rows = box.querySelectorAll(".record-row");
        for (var j = 0; j < rows.length; j++) intersectionObs.observe(rows[j]);
      } catch (e) { intersectionObs = null; }
    }
  }

  function buildRelatedSectionElement(targetItem) {
    var related = findRelatedItems(targetItem);
    if (!related.length) return null;
    var section = el("div", "audit-section related-section");
    var title = el("div", "detail-section-title", "معلومات وسجلات مرتبطة (" + related.length + ")");
    section.appendChild(title);
    var note = el("div", "related-note", "روابط آلية للاستكشاف فقط، ولا تعني توصية علاجية.");
    section.appendChild(note);
    var list = el("div", "record-list");
    for (var i = 0; i < related.length; i++) {
      var rel = related[i].item;
      var row = el("div", "record-row related-row");
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.setAttribute("data-rel-uid", escapeAttr(rel.uid));
      row.setAttribute("aria-label", rel.title);
      var t = el("div", "record-title", rel.title);
      var sub = el("div", "record-subtitle", getTypeLabel(rel.type) + " · " + related[i].reason);
      row.appendChild(t);
      row.appendChild(sub);
      if (rel.description) { var d = el("div", "record-desc", String(rel.description).slice(0, 140)); row.appendChild(d); }
      list.appendChild(row);
    }
    section.appendChild(list);
    return section;
  }


  // v13.10.1: تسميات عربية لحقول السجلات — كانت تظهر مفاتيح إنجليزية خامّة
  var DETAIL_FIELD_LABELS_AR = {
    nameAr: "الاسم العربي", nameEn: "الاسم الإنجليزي", name: "الاسم",
    arabicName: "الاسم العربي", englishName: "الاسم الإنجليزي", title: "العنوان",
    category: "التصنيف", categoryAr: "التصنيف", system: "الجهاز", bodySystem: "جهاز الجسم",
    subcategory: "التصنيف الفرعي", displaySystem: "الجهاز", displaySubcategory: "التصنيف الفرعي",
    system_ar: "الجهاز", system_en: "الجهاز (إنجليزي)", subcategory_ar: "التصنيف الفرعي",
    subcategory_en: "التصنيف الفرعي (إنجليزي)", subcategory_ar_old: "التصنيف الفرعي (قديم)",
    system_code: "رمز الجهاز", classificationSystemCode: "رمز نظام التصنيف",
    classificationSource: "مصدر التصنيف", classification_source: "مصدر التصنيف",
    classificationEmbedded: "التصنيف المضمّن", classificationVersion: "إصدار التصنيف",
    classificationReviewRequired: "يحتاج مراجعة تصنيف", sourceClassificationId: "معرّف التصنيف المصدر",
    specialtyId: "التخصص", definition: "التعريف", description: "الوصف",
    treatmentSummary: "ملخص العلاج", pharmacologicalClass: "الصنف الدوائي",
    mechanismOfAction: "آلية العمل", mechanism: "الآلية", indications: "دواعي الاستخدام",
    adultDose: "جرعة البالغين", pediatricDose: "جرعة الأطفال",
    contraindications: "محاذير الاستخدام", sideEffects: "الآثار الجانبية",
    comparisonNotes: "ملاحظات المقارنة", brandNames: "الأسماء التجارية",
    reviewStatus: "حالة المراجعة", ingredients: "المكوّنات", isCombination: "دواء مركّب",
    mainGroup: "المجموعة الرئيسية", subgroup: "المجموعة الفرعية", group: "المجموعة",
    reference: "المرجع", referenceUrl: "رابط المرجع", referenceType: "نوع المرجع",
    contentNote: "ملاحظة المحتوى", therapeuticAxis: "المحور العلاجي",
    referenceRanges: "المديات المرجعية", referenceRange: "المدى المرجعي",
    referenceRangeNote: "ملاحظة المدى المرجعي", rangeVariation: "اختلاف المدى",
    mergeNotes: "ملاحظات الدمج", pharmacistEdits: "تعديلات الصيدلي",
    therapeuticAxis: "المحور العلاجي", pharmacistNotes: "ملاحظات الصيدلي",
    abbreviation: "الاختصار", abbreviations: "الاختصارات", clinicalPurpose: "الغرض السريري",
    preparation: "التحضير", sampleType: "نوع العينة", specimen: "العينة",
    specimenTypes: "أنواع العينات", turnaroundTime: "زمن ظهور النتيجة",
    linkedDiseases: "الأمراض المرتبطة", linkedSymptoms: "الأعراض المرتبطة",
    limitations: "القيود", questionAr: "السؤال", questionEn: "السؤال (إنجليزي)",
    onYes: "عند الإجابة بنعم", sources: "المصادر", severity: "درجة الشدة",
    interpretationNote: "ملاحظة التفسير", clinicalStatus: "الحالة السريرية",
    diagnosis: "التشخيص", treatment: "العلاج", management: "التدبير",
    clinicalPearls: "لآلئ سريرية", relatedTests: "الفحوصات المرتبطة",
    equipment: "المعدات", equipmentBrands: "ماركات المعدات",
    equipmentPrinciple: "مبدأ عمل المعدات", equipmentAdvantages: "مزايا المعدات",
    equipmentLimitations: "قيود المعدات", safetyNotes: "ملاحظات السلامة",
    interpretation: "التفسير", components: "المكوّنات", falseResults: "النتائج الكاذبة",
    commonMistakes: "الأخطاء الشائعة", clinicalUse: "الاستخدام السريري",
    urgency: "درجة الإلحاح", modality: "طريقة التصوير", type: "النوع",
    confidence: "درجة الثقة", needs_review: "يحتاج مراجعة",
    source_path: "مسار المصدر", sourceSystem: "النظام المصدر",
    normalizationReason: "سبب التطبيع", drug1Id: "الدواء الأول", drug2Id: "الدواء الثاني",
    approvedBatch: "دفعة الاعتماد", packageType: "نوع الحزمة",
    legacy_ids: "المعرّفات القديمة", mergedFromPackage: "مدموج من حزمة",
    ruleType: "نوع القاعدة", url: "الرابط",
    _originalCategory: "التصنيف الأصلي", _originalSubcategory: "التصنيف الفرعي الأصلي",
    _originalMainGroup: "المجموعة الأصلية",
    "الجرعة المعتادة": "جرعة البالغين", "الجرعه المعتاده": "جرعة البالغين",
    "محاذير الاستخدام": "محاذير الاستخدام"
  };
  // v13.10.6: حقول الإشارات (معرّفات فقط) تُعرض في قسم «سجلات مرتبطة» بأسمائها،
  // فلا نكرّرها هنا كمعرّفات خامّة مثل "dis-hepatitis-b".
  var DETAIL_REF_LIST_KEYS = { linkedDiseases: true, relatedDiseases: true, linkedSymptoms: true,
    linkedTests: true, linkedDrugs: true, relatedTests: true, prioritizeDiseases: true,
    testIds: true, symptomIds: true, drugIds: true, redFlagIds: true, diseaseIds: true,
    relatedDiseaseIds: true, relatedTestIds: true, relatedSymptomIds: true, relatedDrugIds: true };
  var DETAIL_BLOCKED_KEYS = { id: true, _id: true, _fromIndex: true, store: true, key: true,
    _score: true, _partial: true, uid: true, normTitle: true, normSub: true, normDesc: true,
    keywords: true, __proto__: true, constructor: true, prototype: true,
    // v13.10.1: حقول تقنية داخلية لا تُعرض للمستخدم
    packageId: true, packagePath: true, classificationEmbedded: true, classificationSource: true,
    classification_source: true, source_path: true, system_code: true, classificationSystemCode: true,
    sourceClassificationId: true, classificationVersion: true, approvedBatch: true, packageType: true,
    _originalCategory: true, _originalSubcategory: true, _originalMainGroup: true,
    legacy_ids: true, mergedFromPackage: true, ruleType: true, normalizationReason: true,
    sourceSystem: true, referenceUrl: true, referenceType: true, url: true,
    needs_review: true, confidence: true, reviewStatus: true, mergeNotes: true,
    pharmacistEdits: true, pharmacistNotes: true, classificationReviewRequired: true,
    subcategory_ar_old: true, taxonomy: true, embedded: true, fixed: true, legacyGroup: true,
    // v13.10.2: بيانات وصفية داخلية لا تُعرض
    recordKind: true, contentNote: true
  };
  // v13.10.1: خريطة التخصصات لعرض الاسم العربي بدل المعرّف
  var DETAIL_SPECIALTY_AR = {
    "spec-pulmonology": "الأمراض الصدرية والتنفسية",
    "spec-internal-medicine": "الطب الباطني",
    "spec-general-surgery": "الجراحة العامة",
    "spec-obstetrics-gynecology": "النساء والتوليد",
    "spec-neurology": "طب الأعصاب",
    "spec-neurosurgery": "جراحة المخ والأعصاب",
    "spec-orthopedics": "جراحة العظام",
    "spec-dermatology": "الأمراض الجلدية",
    "spec-ophthalmology": "طب وجراحة العيون",
    "spec-otorhinolaryngology": "الأنف والأذن والحنجرة",
    "spec-emergency-medicine": "طب الطوارئ",
    "spec-family-medicine": "طب الأسرة",
    "spec-anesthesiology": "التخدير والعناية حول الجراحة",
    "spec-critical-care": "العناية المركزة",
    "spec-radiology": "الأشعة والتصوير الطبي",
    "spec-pathology": "علم الأمراض",
    "spec-laboratory-medicine": "طب المختبرات",
    "spec-gastroenterology": "أمراض الجهاز الهضمي والكبد",
    "spec-endocrinology": "الغدد الصماء والسكري",
    "spec-infectious-disease": "الأمراض المعدية",
    "spec-cardiology": "أمراض القلب",
    "spec-nephrology": "أمراض الكلى",
    "spec-urology": "المسالك البولية",
    "spec-hematology": "أمراض الدم",
    "spec-oncology": "الأورام",
    "spec-pediatrics": "طب الأطفال",
    "spec-psychiatry": "الطب النفسي",
    "spec-rheumatology": "الروماتيزم",
    "spec-dentistry": "طب الأسنان"
  };
  function detailFieldValue(k, v) {
    if ((k === "specialtyId" || k === "specialty" || k === "specialtyCode") && typeof v === "string") {
      return DETAIL_SPECIALTY_AR[v] || v;
    }
    return formatFieldValue(v);
  }
  function detailFieldLabel(rawKey) {
    var k = String(rawKey == null ? "" : rawKey).replace(/[\u200e\u200f\u202a-\u202e]/g, "").trim().replace(/\s+/g, " ");
    if (!k) return "";
    if (Object.prototype.hasOwnProperty.call(DETAIL_FIELD_LABELS_AR, k)) return DETAIL_FIELD_LABELS_AR[k];
    // v13.10.2: أي مفتاح غير معروف لا يحتوي حروفًا عربية = مفتاح تقني داخلي → لا نعرضه خامًا
    // (يشمل المفاتيح المشوّهة بمسافات مثل "packageId " أو "taxonomy fixed")
    if (!/[\u0600-\u06FF]/.test(k)) return "";
    var cleaned = k.replace(/^(dis|sym|test|drug|rf|spec|proc|img)[-_]+/i, "").replace(/[-_]+/g, " ").trim();
    return cleaned || "";
  }

  // v13.10.7: عرض الحقول المركّبة (قواميس/قوائم كائنات) كنصّ مقروء
  // بدل JSON خام مثل {"hemoglobin_Hb":"13.5-17.5"}.
  function _prettySubKey(k) {
    var s = String(k == null ? "" : k).replace(/[_\-]+/g, " ").trim();
    return s;
  }
  function _formatScalar(x) {
    if (x == null) return "";
    if (typeof x === "string") return x;
    if (typeof x === "number" || typeof x === "boolean") return String(x);
    return "";
  }
  function _formatObjectFlat(o) {
    var parts = [];
    var ks = Object.keys(o);
    for (var i = 0; i < ks.length; i++) {
      var kk = ks[i];
      var vv = o[kk];
      if (vv == null || vv === "" || (Array.isArray(vv) && !vv.length)) continue;
      var s = "";
      if (Array.isArray(vv)) {
        var tmp = [];
        for (var j = 0; j < vv.length; j++) {
          var it = vv[j];
          if (it && typeof it === "object") tmp.push(_formatObjectFlat(it));
          else { var sc = _formatScalar(it); if (sc) tmp.push(sc); }
        }
        s = tmp.join(" ، ");
      } else if (typeof vv === "object") {
        s = _formatObjectFlat(vv);
      } else {
        s = _formatScalar(vv);
      }
      if (s) parts.push(_prettySubKey(kk) + ": " + s);
    }
    return parts.join(" ، ");
  }
  function formatFieldValue(v) {
    if (v == null) return "";
    if (Array.isArray(v)) {
      var parts = [];
      for (var i = 0; i < v.length; i++) {
        var x = v[i];
        if (typeof x === "string") parts.push(x);
        else if (typeof x === "number" || typeof x === "boolean") parts.push(String(x));
        else if (x && typeof x === "object") {
          var one = _formatObjectFlat(x);
          if (one) parts.push(one);
        }
      }
      return parts.join(" ، ");
    }
    if (typeof v === "object") {
      var flat = _formatObjectFlat(v);
      return flat || "[قيمة مركبة غير قابلة للعرض]";
    }
    return String(v);
  }

  function renderDetailsFallback(resultObj, rawData, isPartial) {
    var main = getMain();
    if (!main || !resultObj) return;
    var raw = (rawData && typeof rawData === "object") ? rawData : {};
    var wrapper = el("div", "details-page panel");
    var actions = el("div", "audit-actions");
    var back = el("button", "back-btn", "← رجوع للنتائج");
    back.type = "button";
    back.id = "detailsBackBtn";
    back.addEventListener("click", function () { searchState.detailsOpen = false; searchState.detailsToken++; if (restoreSearchPageNodes()) { renderFilters(); renderResults(); } else { openSearchPage({}); } });
    actions.appendChild(back);
    if (resultObj.subtitle) {
      var catBtn = el("button", "secondary-button", "بحث في القسم: " + resultObj.subtitle);
      catBtn.type = "button";
      catBtn.id = "searchByCategoryBtn";
      (function (sub) { catBtn.addEventListener("click", function () { searchState.detailsOpen = false; savedSearchFragment = null; openSearchPage({ query: sub, force: true }); runSearch(); }); })(resultObj.subtitle);
      actions.appendChild(catBtn);
    }
    wrapper.appendChild(actions);
    if (isPartial) wrapper.appendChild(el("div", "partial-note", "السجل الكامل غير متاح حاليا، المعروض مقتطف من الفهرس."));
    wrapper.appendChild(el("h2", "", resultObj.title));
    wrapper.appendChild(el("div", "detail-chip", getTypeLabel(resultObj.type) + (resultObj.subtitle ? " · " + resultObj.subtitle : "")));
    // v13.10.2: نعرض الوصف فقط إذا كان السجل يحتوي حقلًا وصفيًا حقيقيًا (وليس حشد كلمات مفتاحية)
    var _descKeys = ["definition", "description", "summary", "overview", "notes", "mechanismOfAction", "indications", "uses", "pharmacology", "answer", "details"];
    var _realDesc = "";
    for (var _di = 0; _di < _descKeys.length; _di++) {
      var _dv = raw[_descKeys[_di]];
      if (typeof _dv === "string" && _dv.trim().length > 2) { _realDesc = _dv.trim(); break; }
    }
    // v13.10.2: نتذكّر الحقل الوصفي المستخدم في الفقرة العليا لمنع تكراره في قائمة الحقول
    var _descUsedKey = "";
    if (_realDesc) {
      for (var _dj = 0; _dj < _descKeys.length; _dj++) {
        var _dvj = raw[_descKeys[_dj]];
        if (typeof _dvj === "string" && _dvj.trim() === _realDesc) { _descUsedKey = _descKeys[_dj]; break; }
      }
      wrapper.appendChild(el("p", "", _realDesc));
    }
    // v13.10.2: تنبيه السجلات التصنيفية (صنف عام / محتوى مختصر) — بدل اختلاق بيانات طبية
    if (raw.contentNote && typeof raw.contentNote === "string") {
      var _note = el("div", "content-note", raw.contentNote);
      wrapper.appendChild(_note);
    }
    var fields = el("div", "detail-fields");
    var keys = Object.keys(raw);
    var hasFields = false;
    var _seenField = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (DETAIL_BLOCKED_KEYS[k]) continue;
      if (DETAIL_REF_LIST_KEYS[k]) continue; // v13.10.6: تُعرض في «سجلات مرتبطة» بالأسماء
      if (_descUsedKey && k === _descUsedKey) continue; // v13.10.2: لا نكرّر الحقل الوصفي المعروض أعلى البطاقة
      var v = raw[k];
      if (v == null || v === "") continue;
      if (Array.isArray(v) && !v.length) continue;
      var labelAr = detailFieldLabel(k);
      if (!labelAr) continue;
      var _valStr = detailFieldValue(k, v);
      var _sig = labelAr + "\u0001" + _valStr;
      if (_seenField[_sig]) continue;
      _seenField[_sig] = true;
      var item = el("div", "detail-object-item");
      item.appendChild(el("span", "detail-label", labelAr));
      item.appendChild(el("span", "detail-value", _valStr));
      fields.appendChild(item);
      hasFields = true;
    }
    if (hasFields) wrapper.appendChild(fields);
    var related = buildRelatedSectionElement(resultObj);
    if (related) wrapper.appendChild(related);
    wrapper.appendChild(el("div", "medical-disclaimer", "المحتوى معلوماتي فقط ولا يغني عن استشارة الطبيب أو الصيدلي. الروابط المرتبطة آلية للاستكشاف فقط ولا تعني توصية علاجية."));
    while (main.firstChild) main.removeChild(main.firstChild);
    main.appendChild(wrapper);
    try { window.scrollTo(0, 0); } catch (_) {}
    wrapper.addEventListener("click", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest(".related-row") : null;
      if (!row) return;
      var rUid = row.getAttribute("data-rel-uid");
      if (rUid && itemLookupMap && itemLookupMap[rUid]) openResultDetails(itemLookupMap[rUid]);
    });
    wrapper.addEventListener("keydown", function (ev) {
      var row = ev.target && ev.target.closest ? ev.target.closest(".related-row") : null;
      if (!row) return;
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); row.click(); }
    });
  }

  function renderDetailsViaOriginal(resultObj, fullRec, isPartial) {
    var main = getMain();
    if (!main) return;
    var fn = null;
    try { fn = (window.App && window.App.renderRecordDetail) || window.renderRecordDetail || null; } catch (_) { fn = null; }
    // The legacy App.renderRecordDetail(index) API cannot accept a record object.
    // Search results already contain the record, so use the safe fallback for
    // one-argument implementations instead of producing a false "not found".
    if (typeof fn !== "function" || fn.length < 2) { renderDetailsFallback(resultObj, fullRec, isPartial); return; }
    var record = (fullRec && typeof fullRec === "object") ? fullRec : (resultObj.data || {});
    var wrapper = el("div", "details-page panel");
    var back = el("button", "back-btn", "← رجوع للنتائج");
    back.type = "button";
    back.id = "detailsBackBtn";
    back.addEventListener("click", function () { searchState.detailsOpen = false; searchState.detailsToken++; if (restoreSearchPageNodes()) { renderFilters(); renderResults(); } else { openSearchPage({}); } });
    wrapper.appendChild(back);
    if (isPartial) wrapper.appendChild(el("div", "partial-note", "السجل الكامل غير متاح حاليا، المعروض مقتطف من الفهرس."));
    while (main.firstChild) main.removeChild(main.firstChild);
    main.appendChild(wrapper);
    var beforeHTML = main.innerHTML;
    var returned = null;
    try {
      if (fn.length >= 3) returned = fn(resultObj.store, resultObj.key, record);
      else if (fn.length === 2) returned = fn(record, wrapper);
      else returned = fn(record);
    } catch (e) {
      try { console.error("[Search V5.0] renderRecordDetail failed, fallback", e); } catch (_) {}
      renderDetailsFallback(resultObj, record, isPartial);
      return;
    }
    try {
      if (returned && returned.nodeType === 1) { wrapper.appendChild(returned); }
      else if (typeof returned === "string" && returned.trim()) {
        var tmp = document.createElement("div");
        tmp.innerHTML = returned;
        while (tmp.firstChild) wrapper.appendChild(tmp.firstChild);
      } else if (main.innerHTML === beforeHTML) {
        renderDetailsFallback(resultObj, record, isPartial);
        return;
      }
      if (!main.querySelector("#detailsBackBtn")) {
        var b2 = el("button", "back-btn", "← رجوع للنتائج");
        b2.type = "button";
        b2.addEventListener("click", function () { searchState.detailsOpen = false; if (restoreSearchPageNodes()) { renderFilters(); renderResults(); } else { openSearchPage({}); } });
        main.insertBefore(b2, main.firstChild);
      }
      var related = buildRelatedSectionElement(resultObj);
      if (related) main.appendChild(related);
      main.appendChild(el("div", "medical-disclaimer", "المحتوى معلوماتي فقط ولا يغني عن استشارة الطبيب أو الصيدلي. الروابط المرتبطة آلية للاستكشاف فقط ولا تعني توصية علاجية."));
      if (!main.__medicalSearchRelatedClickBound) {
        main.__medicalSearchRelatedClickBound = true;
        main.addEventListener("click", function (ev) {
          var row = ev.target && ev.target.closest ? ev.target.closest(".related-row") : null;
          if (!row) return;
          var rUid = row.getAttribute("data-rel-uid");
          if (rUid && itemLookupMap && itemLookupMap[rUid]) openResultDetails(itemLookupMap[rUid]);
        });
      }
      try { window.scrollTo(0, 0); } catch (_) {}
    } catch (e) {
      try { console.error("[Search V5.0] details post-process failed", e); } catch (_) {}
    }
  }

  function openResultDetails(resultObj) {
    var main = getMain();
    if (!main || !resultObj) return;
    var detailsToken = ++searchState.detailsToken;
    searchState.detailsOpen = true;
    searchState.lastOpenedId = resultObj.id;
    searchState.lastOpenedType = resultObj.type;
    searchState.savedFocusUid = resultObj.uid || "";
    disconnectObservers();
    saveSearchPageNodes();
    var raw = resultObj.data;
    var clone = {};
    try { clone = Object.assign({}, resultObj); } catch (e) { clone = resultObj; }
    if (raw && typeof raw === "object" && raw._fromIndex && window.App && typeof window.App.getRecord === "function") {
      var loading = el("div", "details-page panel");
      var lb = el("button", "back-btn", "← رجوع للنتائج");
      lb.type = "button";
      lb.addEventListener("click", function () { searchState.detailsOpen = false; searchState.detailsToken++; if (restoreSearchPageNodes()) { renderFilters(); renderResults(); } else { openSearchPage({}); } });
      loading.appendChild(lb);
      loading.appendChild(el("h2", "", resultObj.title));
      loading.appendChild(el("div", "loading-state", "جارٍ تحميل السجل الكامل والروابط المرتبطة..."));
      while (main.firstChild) main.removeChild(main.firstChild);
      main.appendChild(loading);
      var getRecordFn = window.App.getRecord;
      var promise = null;
      try { promise = getRecordFn(raw.store, raw.key); } catch (e) { promise = null; }
      if (!promise || typeof promise.then !== "function") {
        if (detailsToken !== searchState.detailsToken) return;
        renderDetailsViaOriginal(clone, raw, true);
        return;
      }
      promise.then(function (fullRec) {
        if (detailsToken !== searchState.detailsToken || !searchState.detailsOpen || searchState.lastOpenedId !== resultObj.id) return;
        var merged = (fullRec && typeof fullRec === "object") ? fullRec : {};
        var safeClone = {};
        try { safeClone = Object.assign({}, clone); } catch (e) { safeClone = clone; }
        safeClone.data = merged;
        if (!safeClone.description) { try { safeClone.description = extractExtraSearchText(merged, ""); } catch (_) {} }
        try { safeClone.normDesc = normalize((safeClone.description || "") + " " + extractExtraSearchText(merged, "")); safeClone.keywords = extractKeywords(safeClone.title + " " + safeClone.subtitle + " " + safeClone.normDesc); } catch (_) {}
        renderDetailsViaOriginal(safeClone, merged, false);
      }).catch(function () {
        if (detailsToken !== searchState.detailsToken || !searchState.detailsOpen || searchState.lastOpenedId !== resultObj.id) return;
        renderDetailsViaOriginal(clone, raw, true);
      });
      return;
    }
    renderDetailsViaOriginal(clone, raw, false);
  }

  function init() {
    if (globalTriggerBound) return;
    globalTriggerBound = true;
    document.addEventListener("click", function (event) {
      var elNode = event.target;
      while (elNode && elNode !== document) {
        if (elNode.nodeType !== 1) { elNode = elNode.parentNode; continue; }
        if (elNode.id === "searchBtn" || (elNode.classList && elNode.classList.contains("search-btn")) || (typeof elNode.getAttribute === "function" && elNode.getAttribute("data-action") === "search")) {
          event.preventDefault();
          event.stopPropagation();
          openSearchPage();
          return;
        }
        elNode = elNode.parentNode;
      }
    });
    try {
      window.addEventListener("popstate", function () {
        if (!searchState.isOpen) return;
        if (searchState.detailsOpen) {
          searchState.detailsOpen = false;
          searchState.detailsToken++;
          if (restoreSearchPageNodes()) { renderFilters(); renderResults(); }
        } else {
          closeSearchPage();
        }
      });
    } catch (_) {}
    document.addEventListener("medical-data-updated", function () { invalidateIndex(); if (searchState.isOpen && !searchState.detailsOpen && searchState.query) { searchState.lastQuery = ""; searchState.lastFilter = ""; runSearch(); } });
    document.addEventListener("app-data-updated", function () { invalidateIndex(); });
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init, { once: true }); }
  else { init(); }

  window.openSearchPage = openSearchPage;
  window.closeSearchPage = closeSearchPage;
  window.runSearch = runSearch;
  window.clearSearchCache = clearCache;
  window.invalidateSearchIndex = invalidateIndex;
  window.setSearchDataSource = function (data) {
    try {
      if (data && window.App && window.App.state) {
        if (Array.isArray(data.globalData)) window.App.state.globalData = data.globalData;
        if (Array.isArray(data.searchIndex)) window.App.state.searchIndex = data.searchIndex;
      }
    } catch (_) {}
    invalidateIndex();
  };

  try {
    var AppRef = window.App || (window.App = {});
    AppRef.searchNormalize = normalize;
    AppRef.extractRecordSearchText = extractExtraSearchText;
  } catch (e) {
    console.warn("[Search] تعذر تصدير دوال البحث:", e);
  }
})();
