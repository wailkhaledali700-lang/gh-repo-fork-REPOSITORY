
/* =========================================================
   MEDICAL REFERENCE
   Record & Disease Detail Renderer V7.3.2 - V3.9 Compatible
   Better Edition - Based on V7.2 + V7.0 + Compatible with App V3.9
   ---------------------------------------------------------
   - Preserves original database records, IDs, and relations
   - Hides raw technical field names & raw IDs from end-user view
   - Renders only sections/fields that contain real data
   - Disease card: hero image + 3 quick facts + intro + 5 sections
   - Drug card: full detail from V7.0 but in visual card style
   - Clickable linked records (disease -> drug, drug -> disease)
   - Favorite star with localStorage
   - Fixed focus viewport bug from V7.2 (no stuck hidden bars)
   - Compatible with existing App.renderRecordDetail(index)
   - Adds App._renderRecordPage compatibility bridge
   - ES5 + Android WebView compatible
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";
  var App = window.App;
  var hasOwn = Object.prototype.hasOwnProperty;
  var STYLE_ID = "detailCardV731Styles";
  var FAV_KEY = "med_fav_v73";

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function isObject(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function isEmpty(v) {
    if (v === null || v === undefined) return true;
    if (typeof v === "string") return v.trim() === "";
    if (Array.isArray(v)) {
      if (!v.length) return true;
      for (var i = 0; i < v.length; i++) { if (!isEmpty(v[i])) return false; }
      return true;
    }
    if (isObject(v)) {
      var keys = Object.keys(v);
      if (!keys.length) return true;
      for (var j = 0; j < keys.length; j++) { if (!isEmpty(v[keys[j]])) return false; }
      return true;
    }
    return false;
  }
  function hasValue(v) { return !isEmpty(v); }
  function normalizeText(v) {
    return String(v == null ? "" : v).trim().toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ـ/g, "")
      .replace(/[\u064B-\u065F\u0670]/g, "");
  }
  function normalizeFieldName(v) { return normalizeText(v).replace(/[\s_\-\.\/\\]+/g, ""); }
  function flattenArrays(values, output) {
    output = output || [];
    if (!Array.isArray(values)) { if (hasValue(values)) output.push(values); return output; }
    values.forEach(function (item) {
      if (Array.isArray(item)) flattenArrays(item, output);
      else if (hasValue(item)) output.push(item);
    });
    return output;
  }
  function formatValue(value, depth, stack) {
    depth = depth || 0; stack = stack || [];
    if (!hasValue(value)) return "";
    if (depth > 10) return "بيانات متداخلة";
    if (typeof value === "boolean") return value ? "نعم" : "لا";
    if (typeof value === "number") return String(value);
    if (typeof value === "string") return value.trim();
    if (Array.isArray(value)) {
      if (stack.indexOf(value) !== -1) return "بيانات مترابطة";
      var na = stack.concat([value]);
      return value.map(function (it) { return formatValue(it, depth + 1, na); }).filter(Boolean).join("، ");
    }
    if (isObject(value)) {
      if (stack.indexOf(value) !== -1) return "بيانات مترابطة";
      var no = stack.concat([value]);
      return Object.keys(value).map(function (k) {
        var f = formatValue(value[k], depth + 1, no);
        return f ? k + ": " + f : "";
      }).filter(Boolean).join(" — ");
    }
    return String(value);
  }
  function resolveFieldKeys(record, aliases) {
    if (!isObject(record)) return [];
    var recordKeys = Object.keys(record);
    var result = []; var used = Object.create(null);
    aliases.forEach(function (alias) {
      if (hasOwn.call(record, alias) && hasValue(record[alias]) && !hasOwn.call(used, alias)) {
        used[alias] = true; result.push(alias);
      }
    });
    var na = aliases.map(normalizeFieldName);
    recordKeys.forEach(function (key) {
      if (hasOwn.call(used, key) || !hasValue(record[key])) return;
      if (na.indexOf(normalizeFieldName(key)) !== -1) { used[key] = true; result.push(key); }
    });
    return result;
  }
  function getField(record, aliases) {
    var keys = resolveFieldKeys(record, aliases);
    if (!keys.length) return null;
    var values = [];
    keys.forEach(function (key) {
      var val = record[key];
      if (Array.isArray(val)) flattenArrays(val, values);
      else if (hasValue(val)) values.push(val);
    });
    if (!values.length) return null;
    return { keys: keys, value: values.length === 1 ? values[0] : values };
  }
  function truncatePreview(text, max) {
    max = max || 110;
    var t = String(text || "").trim();
    if (t.length <= max) return t;
    return t.slice(0, max).trim() + "…";
  }

  /* ---------- LOOKUP ---------- */
  function findRecordById(targetStore, rawId) {
    if (rawId === null || rawId === undefined) return null;
    var idStr = String(rawId).trim(); if (!idStr) return null;
    var S = App.state || {}; var pools = [];
    if (Array.isArray(S.globalData)) {
      S.globalData.forEach(function (entry) {
        if (!entry) return;
        if (!targetStore || entry.store === targetStore) {
          if (entry.record && isObject(entry.record)) pools.push(entry.record);
        }
      });
    }
    var catalog = window.MedicalPackageCatalog;
    if (catalog && isObject(catalog)) {
      var list = targetStore && Array.isArray(catalog[targetStore]) ? catalog[targetStore] : [];
      list.forEach(function (rec) { if (isObject(rec)) pools.push(rec); });
    }
    if (Array.isArray(S.currentStoreRecords)) {
      S.currentStoreRecords.forEach(function (rec) { if (isObject(rec)) pools.push(rec); });
    }
    for (var i = 0; i < pools.length; i++) {
      var rec = pools[i];
      var cid = rec.id != null ? String(rec.id).trim() : "";
      if (cid && cid === idStr) return rec;
    }
    return null;
  }
  // v17.8: تسميات عربية لمفاتيح إنجليزية شائعة كانت تظهر خامّة في «بيانات إضافية»
  var FIELD_LABELS_AR = {
    comparisonNotes: "ملاحظات المقارنة",
    generalNotes: "ملاحظات عامة",
    clinicalNotes: "ملاحظات سريرية",
    nursingConsiderations: "اعتبارات التمريض",
    patientEducation: "تثقيف المريض",
    drugInteractions: "التداخلات الدوائية",
    foodInteractions: "التداخلات الغذائية",
    pregnancyCategory: "فئة الحمل",
    onsetOfAction: "بداية التأثير",
    durationOfAction: "مدة التأثير",
    halfLife: "عمر النصف",
    proteinBinding: "الارتباط بالبروتين",
    metabolism: "الاستقلاب",
    excretion: "الإطراح",
    route: "طريق الإعطاء",
    dosageForms: "الأشكال الدوائية",
    storage: "التخزين",
    overdose: "الجرعة الزائدة",
    antidote: "الترياق",
    cost: "التكلفة",
    availability: "التوفر"
  };
  function humanizeIdFallback(rawId) {
    var s = String(rawId == null ? "" : rawId).trim(); if (!s) return "";
    if (hasOwn.call(FIELD_LABELS_AR, s)) return FIELD_LABELS_AR[s];
    var cleaned = s.replace(/^(dis|sym|test|drug|rf|spec|proc|img)[-_]+/i, "").replace(/[-_]+/g, " ").trim();
    // مفتاح لاتيني بصيغة camelCase بلا تسمية عربية: لا نعرضه خاماً
    if (/^[a-zA-Z][a-zA-Z0-9]*$/.test(cleaned) && /[A-Z]/.test(cleaned)) return "";
    return cleaned || s;
  }
  function resolveLinkedList(value, targetStore) {
    var list = Array.isArray(value) ? value : [value];
    var items = []; var seen = Object.create(null);
    list.forEach(function (entry) {
      if (!hasValue(entry)) return;
      var text = ""; var id = ""; var rec = null;
      if (isObject(entry)) {
        text = formatValue(entry.nameAr || entry.arabicName || entry.name || entry.title || entry.label || "");
        id = entry.id != null ? String(entry.id) : "";
        if (id) rec = findRecordById(targetStore, id) || entry;
      } else {
        var str = String(entry).trim();
        var matched = findRecordById(targetStore, str);
        if (matched) {
          rec = matched;
          id = matched.id != null ? String(matched.id) : str;
          var ar = formatValue(matched.arabicName || matched.nameAr || matched.name || matched.title || "");
          var en = formatValue(matched.englishName || matched.nameEn || "");
          text = ar && en && ar !== en ? ar + " (" + en + ")" : (ar || en || humanizeIdFallback(str));
        } else { text = humanizeIdFallback(str); id = ""; }
      }
      if (!text) return;
      var nk = normalizeText(text); if (hasOwn.call(seen, nk)) return; seen[nk] = true;
      items.push({ text: text, id: id, store: targetStore, record: rec });
    });
    return items;
  }
  function resolveSpecialtyLabel(rawValue) {
    if (!hasValue(rawValue)) return "";
    if (isObject(rawValue)) return formatValue(rawValue.nameAr || rawValue.arabicName || rawValue.name || rawValue.title || "");
    var str = String(rawValue).trim();
    var matched = findRecordById("specialties", str);
    if (matched) return formatValue(matched.arabicName || matched.nameAr || matched.name || matched.title || "");
    var map = {
      "spec-neurology": "الجهاز العصبي والأعصاب",
      "spec-cardiology": "القلب والأوعية الدموية",
      "spec-respiratory": "الجهاز التنفسي",
      "spec-gastroenterology": "الجهاز الهضمي والكبد",
      "spec-endocrine": "الغدد الصماء والسكري",
      "spec-nephrology": "الكلى والمسالك البولية",
      "spec-rheumatology": "العظام والمفاصل والروماتيزم",
      "spec-dermatology": "الجلد",
      "spec-psychiatry": "الطب النفسي",
      "spec-hematology": "أمراض الدم",
      "spec-infectious": "الأمراض المعدية"
    };
    var lower = str.toLowerCase();
    if (hasOwn.call(map, lower)) return map[lower];
    return humanizeIdFallback(str);
  }
  function isDiseaseLikeRecord(record, storeName) {
    if (storeName === "diseases") return true;
    if (!isObject(record)) return false;
    var id = String(record.id || "").toLowerCase();
    if (id.indexOf("dis-") === 0) return true;
    var hasDrugFields = !!(hasValue(record.activeIngredient) || hasValue(record.brandNames) || hasValue(record.dosageForm) || hasValue(record.pharmacologicalClass) || hasValue(record.adultDose));
    if (hasDrugFields) return false;
    return !!(hasValue(record.definition) || hasValue(record.treatmentSummary) || hasValue(record.symptomIds) || hasValue(record.testIds) || hasValue(record.redFlagIds) || hasValue(record.specialtyId));
  }
  function getImageUrl(record) {
    var f = getField(record, ["image", "imageUrl", "image_url", "photo", "photoUrl", "cover", "coverImage", "picture"]);
    if (!f) return "";
    var v = formatValue(f.value); return v || "";
  }
  function getFavIds() {
    try {
      var raw = window.localStorage ? window.localStorage.getItem(FAV_KEY) : "";
      if (!raw) return [];
      var arr = JSON.parse(raw); return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function isFav(id) { return getFavIds().indexOf(String(id)) !== -1; }
  function toggleFav(id) {
    var ids = getFavIds(); var sid = String(id); var idx = ids.indexOf(sid);
    if (idx === -1) ids.push(sid); else ids.splice(idx, 1);
    try { if (window.localStorage) window.localStorage.setItem(FAV_KEY, JSON.stringify(ids)); } catch (e) {}
    return idx === -1;
  }

  /* ---------- STYLES ---------- */
  function installDetailStyles() {
    if (!document || document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style"); style.id = STYLE_ID;
    style.textContent = [
      ".med-card-shell{background:#f4f7f7;color:#0f172a;border-radius:16px;padding:12px;border:1px solid #d6e2e0;}",
      ".med-card-hero{background:linear-gradient(135deg,#0f766e 0%,#115e59 100%);color:#fff;border-radius:16px;padding:16px;margin-bottom:12px;box-shadow:0 4px 14px rgba(15,118,110,.16);position:relative;overflow:hidden;}",
      ".med-hero-with-image{padding:0;}",
      ".med-hero-media{width:100%;height:210px;overflow:hidden;background:#0f766e;}",
      ".med-hero-media img{width:100%;height:100%;object-fit:cover;display:block;}",
      ".med-hero-content{padding:16px;}",
      ".med-card-topbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;}",
      ".med-card-back{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.28);border-radius:10px;padding:8px 14px;font-size:14px;font-weight:700;cursor:pointer;min-height:44px;}",
      ".med-card-top-actions{display:flex;gap:8px;align-items:center;}",
      ".med-card-fav{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.28);border-radius:10px;width:44px;height:44px;font-size:20px;cursor:pointer;line-height:1;}",
      ".med-card-fav.active{background:#facc15;color:#92400e;border-color:#facc15;}",
      ".med-card-badge{background:rgba(255,255,255,.18);color:#f0fdfa;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;}",
      ".med-card-title-ar{margin:0 0 4px;font-size:24px;line-height:1.35;font-weight:800;color:#fff;}",
      ".med-card-title-en{margin:0 0 10px;font-size:15px;line-height:1.4;color:#ccfbf1;direction:ltr;text-align:right;}",
      ".med-card-chips{display:flex;flex-wrap:wrap;gap:6px;}",
      ".med-card-chip{background:#fff;color:#0f766e;border-radius:999px;padding:4px 11px;font-size:12px;font-weight:700;}",
      ".med-quick-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px;}",
      "@media(max-width:560px){.med-quick-grid{grid-template-columns:1fr;}}",
      ".med-quick-card{background:#fff;border:1px solid #dbe6e4;border-radius:14px;padding:12px;text-align:center;}",
      ".med-quick-card.pink{background:#fdf2f8;border-color:#fbcfe8;}",
      ".med-quick-card.blue{background:#eff6ff;border-color:#bfdbfe;}",
      ".med-quick-card.green{background:#f0fdf4;border-color:#bbf7d0;}",
      ".med-quick-icon{font-size:22px;display:block;margin-bottom:6px;}",
      ".med-quick-label{font-size:13px;font-weight:800;color:#0f766e;margin-bottom:4px;}",
      ".med-quick-value{font-size:14px;line-height:1.5;color:#1e293b;font-weight:700;}",
      ".med-intro{background:#fff;border:1px solid #bae6fd;border-radius:14px;margin-bottom:10px;overflow:hidden;}",
      ".med-intro-head{background:#0e4a5e;color:#fff;padding:12px 14px;font-size:16px;font-weight:800;display:flex;justify-content:space-between;align-items:center;}",
      ".med-intro-body{padding:14px;font-size:15px;line-height:1.75;color:#1e293b;}",
      ".med-card-box{background:#fff;border:1px solid #dbe6e4;border-radius:14px;padding:14px;margin-bottom:10px;box-shadow:0 1px 4px rgba(15,23,42,.04);}",
      ".med-card-box-title{margin:0 0 8px;font-size:16px;font-weight:800;color:#0f766e;display:flex;align-items:center;gap:8px;}",
      ".med-card-box-text{margin:0;font-size:15px;line-height:1.7;color:#1e293b;}",
      ".med-card-acc{background:#fff;border:1px solid #cbd5e1;border-radius:14px;margin-bottom:10px;overflow:hidden;}",
      ".med-card-acc>summary{list-style:none;cursor:pointer;padding:14px;font-size:15px;font-weight:800;color:#0f172a;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:56px;background:#eff6ff;}",
      ".med-card-acc>summary::-webkit-details-marker{display:none;}",
      ".med-acc-title{flex:1;text-align:right;}",
      ".med-acc-preview{display:block;font-size:13px;font-weight:400;color:#475569;margin-top:4px;line-height:1.6;}",
      ".med-acc-icon{font-size:20px;flex-shrink:0;}",
      ".med-card-acc-body{padding:12px 14px 14px;border-top:1px solid #e2e8f0;background:#fff;}",
      ".med-card-list{margin:0;padding:0 18px 0 0;display:flex;flex-direction:column;gap:8px;}",
      ".med-card-list li{font-size:15px;line-height:1.65;color:#1e293b;}",
      ".med-linked-btn{background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af;border-radius:999px;padding:6px 12px;font-size:14px;font-weight:700;cursor:pointer;text-align:right;width:100%;}",
      ".med-linked-btn:active{background:#dbeafe;}",
      ".med-card-alert{background:#fef2f2;border:1px solid #fecaca;border-right:5px solid #dc2626;border-radius:14px;padding:14px;margin-bottom:10px;}",
      ".med-card-alert-title{margin:0 0 6px;font-size:16px;font-weight:800;color:#991b1b;}",
      ".med-card-alert-text{margin:0;font-size:15px;line-height:1.65;color:#7f1d1d;}",
      ".med-card-note{background:#ecfdf5;border:1px solid #a7f3d0;border-right:5px solid #059669;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.65;color:#065f46;}",
      ".med-chip-row{display:flex;flex-wrap:wrap;gap:6px;}",
      ".med-chip{background:#ecfeff;border:1px solid #a5f3fc;color:#155e75;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;}"
    ].join("");
    document.head.appendChild(style);
  }

  /* ---------- RENDER HELPERS ---------- */
  function renderCollapsibleListLinked(title, icon, items, openByDefault) {
    if (!items || !items.length) return "";
    var lis = items.map(function (it) {
      if (it.id) {
        return "<li><button type=\"button\" class=\"med-linked-btn\" data-action=\"open-linked\" data-store=\"" + esc(it.store || "") + "\" data-id=\"" + esc(it.id) + "\">" + esc(it.text) + "  ›</button></li>";
      }
      return "<li>" + esc(it.text) + "</li>";
    }).join("");
    var preview = items.slice(0, 2).map(function (x) { return x.text; }).join("، ");
    return '<details class="med-card-acc"' + (openByDefault ? " open" : "") + ">" +
      "<summary><span class=\"med-acc-icon\">" + esc(icon) + "</span><span class=\"med-acc-title\">" + esc(title) +
      (preview ? "<span class=\"med-acc-preview\">" + esc(truncatePreview(preview, 110)) + "</span>" : "") +
      "</span><span>▾</span></summary>" +
      '<div class="med-card-acc-body"><ul class="med-card-list">' + lis + "</ul></div></details>";
  }
  function renderCollapsibleText(title, icon, text, openByDefault) {
    if (!text) return "";
    return '<details class="med-card-acc"' + (openByDefault ? " open" : "") + ">" +
      "<summary><span class=\"med-acc-icon\">" + esc(icon) + "</span><span class=\"med-acc-title\">" + esc(title) +
      "<span class=\"med-acc-preview\">" + esc(truncatePreview(text, 110)) + "</span></span><span>▾</span></summary>" +
      '<div class="med-card-acc-body"><p class="med-card-box-text">' + esc(text) + "</p></div></details>";
  }
  function renderQuickFacts(cards) {
    var valid = cards.filter(function (c) { return c && c.value; });
    if (!valid.length) return "";
    var html = valid.map(function (c) {
      return '<div class="med-quick-card ' + esc(c.cls || "") + '"><span class="med-quick-icon">' + esc(c.icon) + "</span><div class=\"med-quick-label\">" + esc(c.label) + "</div><div class=\"med-quick-value\">" + esc(c.value) + "</div></div>";
    }).join("");
    return '<div class="med-quick-grid">' + html + "</div>";
  }

  /* ---------- NAV + FOCUS (FIXED) ---------- */
  function ensureStack() { if (!Array.isArray(App._detailNavStack)) App._detailNavStack = []; return App._detailNavStack; }
  App.setFocusViewportMode = function (enabled) {
    var selectors = ["#searchBar", ".search-bar", ".search-box", ".search-container", "#phaseBar", ".phase-bar", "#phaseLabel", "#statusBar", ".status-bar", "#systemStatus"];
    var targets = [];
    selectors.forEach(function (sel) {
      var nodes = document.querySelectorAll(sel);
      for (var i = 0; i < nodes.length; i++) { if (targets.indexOf(nodes[i]) === -1) targets.push(nodes[i]); }
    });
    targets.forEach(function (el) {
      if (!el || !el.style) return;
      if (enabled) {
        if (el.getAttribute("data-prev-display") === null) el.setAttribute("data-prev-display", el.style.display || "");
        el.style.display = "none";
      } else {
        var prev = el.getAttribute("data-prev-display");
        if (prev !== null) { el.style.display = prev; el.removeAttribute("data-prev-display"); }
      }
    });
  };
  function bindBackButton(mainEl, storeName) {
    var backBtn = mainEl.querySelector('[data-action="back"]');
    if (!backBtn) return;
    backBtn.addEventListener("click", function () {
      var stack = ensureStack();
      if (stack.length) {
        var prev = stack.pop();
        var S = App.state || {};
        S.filteredRecords = prev.filteredRecords;
        S.currentStoreName = prev.currentStoreName;
        if (stack.length === 0 && typeof App.setFocusViewportMode === "function") App.setFocusViewportMode(false);
        App.renderRecordDetail(prev.index || 0);
        return;
      }
      if (typeof App.setFocusViewportMode === "function") App.setFocusViewportMode(false);
      if (window.history && window.history.length > 1) { window.history.back(); }
      else if (typeof App.renderStore === "function") { App.renderStore(storeName || "diseases", false); }
    });
  }
  function bindInteractions(mainEl, record, storeName, currentIndex) {
    var favBtn = mainEl.querySelector('[data-action="fav"]');
    if (favBtn) {
      favBtn.addEventListener("click", function () {
        var id = record.id != null ? String(record.id) : "";
        if (!id) return;
        var nowFav = toggleFav(id);
        favBtn.textContent = nowFav ? "★" : "☆";
        if (nowFav) favBtn.classList.add("active"); else favBtn.classList.remove("active");
      });
    }
    var linked = mainEl.querySelectorAll('[data-action="open-linked"]');
    for (var i = 0; i < linked.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var targetStore = btn.getAttribute("data-store") || "";
          var targetId = btn.getAttribute("data-id") || "";
          if (!targetId) return;
          var found = findRecordById(targetStore, targetId);
          if (!found) return;
          var S = App.state || {};
          var stack = ensureStack();
          stack.push({ filteredRecords: S.filteredRecords, currentStoreName: S.currentStoreName, index: currentIndex || 0 });
          S.currentStoreName = targetStore;
          S.filteredRecords = [found];
          App.renderRecordDetail(0);
        });
      })(linked[i]);
    }
    bindBackButton(mainEl, storeName);
  }

  /* ---------- DISEASE VIEW ---------- */
  function renderDiseaseCardView(record, mainEl, storeName, currentIndex) {
    installDetailStyles();
    var nameField = getField(record, ["arabicName", "nameAr", "name_ar", "arabic_name", "name", "title"]);
    var enField = getField(record, ["englishName", "nameEn", "name_en", "english_name"]);
    var specField = getField(record, ["specialtyId", "specialty_id", "specialty", "system_ar", "systemAr", "system", "category"]);
    var defField = getField(record, ["definition", "descriptionAr", "description", "summaryAr", "summary"]);
    var symField = getField(record, ["symptomIds", "symptom_ids", "symptoms"]);
    var testField = getField(record, ["testIds", "test_ids", "tests"]);
    var drugField = getField(record, ["drugIds", "drug_ids", "drugs"]);
    var redField = getField(record, ["redFlagIds", "red_flag_ids", "redFlags", "red_flags"]);
    var treatField = getField(record, ["treatmentSummary", "treatment_summary", "treatment", "treatmentOptions"]);
    var causeField = getField(record, ["causes", "cause", "etiology", "riskFactors", "risk_factors", "causesAndRiskFactors"]);
    var diagField = getField(record, ["diagnosis", "diagnosticCriteria", "howDiagnosed", "diagnosisMethod", "diagnosticApproach"]);
    var prevField = getField(record, ["prevention", "preventiveMeasures", "preventionAndControl", "prophylaxis"]);
    var prevRateField = getField(record, ["prevalence", "prevalenceRate", "epidemiology", "howCommon"]);
    var ageField = getField(record, ["mostCommonAge", "commonAge", "ageGroup", "typicalAge", "ageRange", "mostAffectedAge"]);
    var genderField = getField(record, ["mostAffectedGender", "mostAffectedGroup", "affectedGroup", "gender"]);

    var titleAr = nameField ? formatValue(nameField.value) : "بطاقة مرضية";
    var titleEn = enField ? formatValue(enField.value) : "";
    var specialtyText = specField ? resolveSpecialtyLabel(specField.value) : "";
    var definitionText = defField ? formatValue(defField.value) : "";
    var treatmentText = treatField ? formatValue(treatField.value) : "";
    var causesText = causeField ? formatValue(causeField.value) : "";
    var diagText = diagField ? formatValue(diagField.value) : "";
    var prevText = prevField ? formatValue(prevField.value) : "";
    var imageUrl = getImageUrl(record);
    var recId = record.id != null ? String(record.id) : "";
    var favActive = recId ? isFav(recId) : false;

    var symptomsList = symField ? resolveLinkedList(symField.value, "symptoms") : [];
    var testsList = testField ? resolveLinkedList(testField.value, "tests") : [];
    var drugsList = drugField ? resolveLinkedList(drugField.value, "drugs") : [];
    var redFlagsList = redField ? resolveLinkedList(redField.value, "redFlags") : [];

    var quickHtml = renderQuickFacts([
      { label: "العمر الأكثر شيوعا", value: ageField ? formatValue(ageField.value) : "", icon: "📅", cls: "pink" },
      { label: "الفئة الأكثر إصابة", value: genderField ? formatValue(genderField.value) : "", icon: "👥", cls: "blue" },
      { label: "الانتشار", value: prevRateField ? formatValue(prevRateField.value) : "", icon: "🎯", cls: "green" }
    ]);

    var html = '<section class="med-card-shell" data-store="' + esc(storeName || "diseases") + '">';
    var heroCls = imageUrl ? "med-card-hero med-hero-with-image" : "med-card-hero";
    html += '<div class="' + heroCls + '">';
    if (imageUrl) html += '<div class="med-hero-media"><img src="' + esc(imageUrl) + '" alt="' + esc(titleAr) + '"></div>';
    html += '<div class="med-hero-content"><div class="med-card-topbar"><button type="button" class="med-card-back" data-action="back">← رجوع</button><div class="med-card-top-actions"><button type="button" class="med-card-fav' + (favActive ? " active" : "") + '" data-action="fav">' + (favActive ? "★" : "☆") + '</button><span class="med-card-badge">بطاقة مرضية</span></div></div>';
    html += '<h1 class="med-card-title-ar">' + esc(titleAr) + "</h1>";
    if (titleEn) html += '<p class="med-card-title-en">' + esc(titleEn) + "</p>";
    if (specialtyText) html += '<div class="med-card-chips"><span class="med-card-chip">' + esc(specialtyText) + "</span></div>";
    html += "</div></div>";

    html += quickHtml;

    if (definitionText) {
      html += '<div class="med-intro"><div class="med-intro-head"><span>ما هو ' + esc(titleAr) + "؟</span><span>؟</span></div><div class=\"med-intro-body\">" + esc(definitionText) + "</div></div>";
    }

    html += renderCollapsibleListLinked("الأعراض الرئيسية", "🤕", symptomsList, symptomsList.length > 0);
    html += renderCollapsibleText("الأسباب وعوامل الخطر", "⚙️", causesText, false);
    html += renderCollapsibleText("كيفية التشخيص", "🔍", diagText, false);
    html += renderCollapsibleText("العلاج", "💊", treatmentText, false);
    html += renderCollapsibleText("الوقاية", "🛡️", prevText, false);
    if (testsList.length) html += renderCollapsibleListLinked("الفحوصات المقترحة", "🧪", testsList, false);
    html += renderCollapsibleListLinked("الأدوية المرتبطة", "💊", drugsList, false);

    if (redFlagsList.length) {
      var redLis = redFlagsList.map(function (it) {
        if (it.id) return "<li><button type=\"button\" class=\"med-linked-btn\" data-action=\"open-linked\" data-store=\"" + esc(it.store || "") + "\" data-id=\"" + esc(it.id) + "\">" + esc(it.text) + "</button></li>";
        return "<li>" + esc(it.text) + "</li>";
      }).join("");
      html += '<div class="med-card-alert"><h2 class="med-card-alert-title">⚠️ متى تراجع الطبيب؟</h2><ul class="med-card-list">' + redLis + "</ul></div>";
    } else {
      html += '<div class="med-card-alert"><h2 class="med-card-alert-title">⚠️ متى تراجع الطبيب؟</h2><p class="med-card-alert-text">إذا زادت شدة النوبات أو تغير نمطها أو لم تستجب للعلاج، يُنصح بمراجعة الطبيب لتقييم الحالة سريرياً.</p></div>';
    }

    html += '<div class="med-card-note"><strong>معلومة مهمة:</strong> هذه المعلومات تعليمية لدعم القرار ولا تغني عن الفحص والتقييم الطبي المباشر، وعدم ظهور معلومة في السجل لا يعني نفيها طبياً.</div>';
    html += "</section>";
    mainEl.innerHTML = html;
    bindInteractions(mainEl, record, storeName || "diseases", currentIndex);
  }

  /* ---------- DRUG VIEW (V7.0 detail in V7.3 card) ---------- */
  function fieldBox(label, value) {
    if (!hasValue(value)) return "";
    var formatted = formatValue(value); if (!formatted) return "";
    return '<div class="med-card-box"><div class="med-card-box-title">' + esc(label) + '</div><p class="med-card-box-text">' + esc(formatted) + "</p></div>";
  }
  function renderDrugCardView(record, mainEl, storeName, currentIndex) {
    installDetailStyles();
    var nameField = getField(record, ["arabicName", "nameAr", "name_ar", "arabic_name", "name", "title"]);
    var enField = getField(record, ["englishName", "nameEn", "name_en", "english_name"]);
    var genericField = getField(record, ["activeIngredient", "activeIngredients", "genericName", "scientificName"]);
    var brandField = getField(record, ["brandNames", "brands", "tradeNames", "commercialNames"]);
    var formField = getField(record, ["dosageForm", "form", "strength", "concentration"]);
    var classField = getField(record, ["pharmacologicalClass", "drugClass", "therapeuticClass", "category"]);
    var maxField = getField(record, ["maxDose", "maximumDose", "max_dose"]);
    var imageUrl = getImageUrl(record);
    var titleAr = nameField ? formatValue(nameField.value) : "بطاقة دوائية";
    var titleEn = enField ? formatValue(enField.value) : "";
    var recId = record.id != null ? String(record.id) : "";
    var favActive = recId ? isFav(recId) : false;

    var sectionsMap = [
      ["المادة الفعالة", ["activeIngredient", "activeIngredients", "genericName", "scientificName"], "💊"],
      ["دواعي الاستعمال", ["indications", "uses", "indication", "medicalUses"], "🎯"],
      ["الجرعات وطريقة الاستخدام", ["adultDose", "adult_dose", "usualDose", "maxDose", "pediatricDose", "route", "frequency", "usageInstructions", "dosage"], "⏰"],
      ["موانع الاستعمال والتحذيرات", ["contraindications", "precautions", "warnings", "cautions"], "⚠️"],
      ["الآثار الجانبية", ["sideEffects", "adverseEffects", "side_effects", "adverseReactions"], "⚡"],
      ["التداخلات الدوائية", ["drugInteractions", "interactions", "drug_interactions"], "🔄"],
      ["الفئات الخاصة", ["pregnancy", "lactation", "pediatricUse", "renalUse", "hepaticUse"], "👶"],
      ["المراقبة والمتابعة", ["monitoringTests", "monitoring", "followUp"], "🧪"],
      ["المصادر والمراجعة", ["references", "sources", "guidelines", "lastUpdated"], "📚"]
    ];
    var used = Object.create(null);
    var accHtml = "";
    var criticalText = "";
    sectionsMap.forEach(function (def) {
      var found = getField(record, def[1]); if (!found) return;
      found.keys.forEach(function (k) { used[k] = true; });
      var txt = formatValue(found.value);
      // v17.8: القسم الحرج يُعرض مرة واحدة في تنبيه أعلى البطاقة،
      // فلا نكرّره داخل الأقسام القابلة للطي.
      if (def[0].indexOf("موانع") !== -1 || def[0].indexOf("تحذير") !== -1) { criticalText = txt; return; }
      accHtml += renderCollapsibleText(def[0], def[2], txt, def[0].indexOf("الجرعات") !== -1);
    });
    var skipKeys = { id: true, drugId: true, drug_id: true, identifier: true, arabicName: true, nameAr: true, name_ar: true, arabic_name: true, name: true, title: true, englishName: true, nameEn: true, name_en: true, english_name: true, _packageId: true, _packagePath: true, sourceGroup: true, image: true, imageUrl: true, image_url: true, photo: true, photoUrl: true, cover: true, coverImage: true, picture: true,
      // v17.8: مفاتيح تقنية/تصنيفية لا تُعرض للقارئ في «بيانات إضافية»
      category: true, categoryAr: true, subcategory: true, system: true, bodySystem: true, displaySystem: true, displaySubcategory: true, mainGroup: true, subgroup: true, subGroup: true, subGroupAr: true, pharmacologicalClass: true, mechanismOfAction: true, therapeuticAxis: true, classificationSource: true, sourceClassificationId: true, classificationVersion: true, classificationEmbedded: true, reviewStatus: true, approvedBatch: true, reference: true, referenceUrl: true, referenceType: true, packageType: true, mergeNotes: true, pharmacistEdits: true, pharmacistNotes: true, _originalCategory: true, _originalSubcategory: true, brandNames: true };
    var extraHtml = "";
    Object.keys(record).forEach(function (key) {
      if (hasOwn.call(used, key) || hasOwn.call(skipKeys, key)) return;
      if (!hasValue(record[key])) return;
      var extraLabel = humanizeIdFallback(key);
      if (!extraLabel) return; // مفتاح تقني بلا تسمية عربية → لا نعرضه
      extraHtml += fieldBox(extraLabel, record[key]);
    });

    var quickHtml = renderQuickFacts([
      { label: "الحد الأقصى", value: maxField ? formatValue(maxField.value) : "", icon: "⚖️", cls: "pink" },
      { label: "الشكل الدوائي", value: formField ? formatValue(formField.value) : "", icon: "💊", cls: "blue" },
      { label: "الفئة", value: classField ? formatValue(classField.value) : "", icon: "🏷️", cls: "green" }
    ]);

    var html = '<section class="med-card-shell" data-store="' + esc(storeName || "drugs") + '">';
    var heroCls = imageUrl ? "med-card-hero med-hero-with-image" : "med-card-hero";
    html += '<div class="' + heroCls + '">';
    if (imageUrl) html += '<div class="med-hero-media"><img src="' + esc(imageUrl) + '" alt="' + esc(titleAr) + '"></div>';
    html += '<div class="med-hero-content"><div class="med-card-topbar"><button type="button" class="med-card-back" data-action="back">← رجوع</button><div class="med-card-top-actions"><button type="button" class="med-card-fav' + (favActive ? " active" : "") + '" data-action="fav">' + (favActive ? "★" : "☆") + '</button><span class="med-card-badge">بطاقة دوائية</span></div></div>';
    html += '<h1 class="med-card-title-ar">' + esc(titleAr) + "</h1>";
    if (titleEn) html += '<p class="med-card-title-en">' + esc(titleEn) + "</p>";
    var chips = [];
    if (genericField) chips.push(formatValue(genericField.value));
    if (classField) chips.push(formatValue(classField.value));
    if (chips.length) html += '<div class="med-card-chips">' + chips.map(function (c) { return '<span class="med-card-chip">' + esc(c) + "</span>"; }).join("") + "</div>";
    if (brandField) {
      var brands = formatValue(brandField.value);
      if (brands) html += '<div style="margin-top:8px;"><div class="med-chip-row"><span style="font-size:12px;opacity:.9;">الأسماء التجارية:</span> ' + esc(brands) + "</div></div>";
    }
    html += "</div></div>";
    html += quickHtml;
    if (criticalText) {
      html += '<div class="med-card-alert"><h2 class="med-card-alert-title">⚠️ تحذيرات حرجة</h2><p class="med-card-alert-text">' + esc(criticalText) + "</p></div>";
    }
    html += accHtml;
    if (extraHtml) html += '<div class="med-card-box"><div class="med-card-box-title">بيانات إضافية</div>' + extraHtml + "</div>";
    html += '<div class="med-card-note"><strong>معلومة مهمة:</strong> هذه المعلومات تعليمية ولا تغني عن التقييم الطبي أو الرجوع إلى النشرات والمراجع الدوائية المعتمدة.</div>';
    html += "</section>";
    mainEl.innerHTML = html;
    bindInteractions(mainEl, record, storeName || "drugs", currentIndex);
  }

  /* ---------- DISPATCHER (FIXED FOCUS) ---------- */
  App.renderRecordDetail = function (index) {
    var S = App.state || {};
    var records = S.filteredRecords || [];
    var mainEl = S.mainEl || document.getElementById("mainContent");
    if (!mainEl) return;
    if (!Array.isArray(records)) return;
    var record = records[index];
    if (!record || !isObject(record)) {
      installDetailStyles();
      if (typeof App.setFocusViewportMode === "function") App.setFocusViewportMode(false);
      mainEl.innerHTML = '<section class="med-card-shell"><div class="med-card-alert"><h2 class="med-card-alert-title">لم يتم العثور على السجل المطلوب</h2></div></section>';
      return;
    }
    if (typeof App.setFocusViewportMode === "function") App.setFocusViewportMode(true);
    S._lastDetailIndex = index;
    var storeName = S.currentStoreName || "";
    if (isDiseaseLikeRecord(record, storeName)) {
      renderDiseaseCardView(record, mainEl, storeName, index);
    } else {
      renderDrugCardView(record, mainEl, storeName, index);
    }
    if (typeof mainEl.scrollIntoView === "function") {
      try { mainEl.scrollIntoView({ behavior: "instant", block: "start" }); } catch (e) { mainEl.scrollIntoView(); }
    }
  };

  /* ---------- V3.9 COMPAT: App.navigate("detail") support ---------- */
  (function installDetailNavigatePatch() {
    if (typeof App.navigate !== "function" || App._detailNavigatePatched) return;
    var originalNavigate = App.navigate;
    App._detailNavigatePatched = true;
    var patched = function (screen, params, options) {
      if (screen === "detail") {
        params = params || {};
        var S = App.state || {};
        if (params.storeName) S.currentStoreName = params.storeName;
        var idx = typeof params.detailIndex === "number" ? params.detailIndex : (typeof params.index === "number" ? params.index : 0);
        if (params.record && isObject(params.record)) {
          S.filteredRecords = [params.record];
          idx = 0;
        }
        App.renderRecordDetail(idx);
        if (!options || options.push !== false) {
          try {
            var st = { screen: "detail", storeName: S.currentStoreName, detailIndex: idx };
            if (JSON.stringify(window.history.state || {}) !== JSON.stringify(st)) {
              window.history.pushState(st, "", window.location.href);
            }
          } catch (e) {}
        }
        return true;
      }
      return originalNavigate.apply(App, [screen, params, options]);
    };
    App.navigate = patched;
    App.navigateTo = patched;
  })();

  /* =========================================================
     V3.9.9 COMPATIBILITY BRIDGE
     App._renderRecordPage(storeName, recordKey, record)
     ========================================================= */
  App._renderRecordPage = function (storeName, recordKey, record) {
    var S = App.state || {};
    var targetStore = storeName || S.currentStoreName || "";
    var targetRecord = null;

    if (isObject(record)) {
      targetRecord = record;
    } else if (
      recordKey !== null &&
      recordKey !== undefined &&
      String(recordKey).trim() !== ""
    ) {
      targetRecord = findRecordById(targetStore, recordKey);
    }

    if (!isObject(targetRecord)) {
      return false;
    }

    var mainEl = S.mainEl || document.getElementById("mainContent");
    if (!mainEl) {
      return false;
    }

    var hadFilteredRecords = hasOwn.call(S, "filteredRecords");
    var oldFilteredRecords = S.filteredRecords;

    var hadStoreName = hasOwn.call(S, "currentStoreName");
    var oldStoreName = S.currentStoreName;

    var hadLastIndex = hasOwn.call(S, "_lastDetailIndex");
    var oldLastIndex = S._lastDetailIndex;

    var rendered = false;

    try {
      S.currentStoreName = targetStore;
      S.filteredRecords = [targetRecord];
      S.mainEl = mainEl;

      App.renderRecordDetail(0);

      rendered = typeof mainEl.querySelector === "function" &&
        mainEl.querySelector(".med-card-shell") !== null;

    } catch (error) {
      rendered = false;

      if (window.console && typeof console.error === "function") {
        console.error(
          "[Medical Reference] Detail bridge error:",
          error
        );
      }

    } finally {
      if (hadFilteredRecords) {
        S.filteredRecords = oldFilteredRecords;
      } else {
        delete S.filteredRecords;
      }

      if (hadStoreName) {
        S.currentStoreName = oldStoreName;
      } else {
        delete S.currentStoreName;
      }

      if (hadLastIndex) {
        S._lastDetailIndex = oldLastIndex;
      } else {
        delete S._lastDetailIndex;
      }

      S.mainEl = mainEl;
    }

    return rendered;
  };

  App.DRUG_DETAIL_RENDERER_VERSION = "7.3.2";
})();
