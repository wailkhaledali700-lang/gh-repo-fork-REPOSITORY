window.App = window.App || {};
(function () {
  "use strict";
  var S = window.App.state, U = window.App.utils;
  var esc = U.esc;

  function getStoreRecords(storeName) {
    if (Array.isArray(S.globalData) && S.globalData.length) {
      var globalRecords = S.globalData.filter(function(i) {
        return i && i.store === storeName && i.record;
      }).map(function(i) { return i.record; });
      if (globalRecords.length) return globalRecords;
    }
    if (window.App && typeof window.App.getStorePackageRecords === "function") {
      var records = window.App.getStorePackageRecords(storeName);
      if (Array.isArray(records) && records.length) return records.slice();
    }
    var catalog = window.MedicalPackageCatalog || {};
    var key = storeName === "redFlags" ? "redflags" : storeName;
    return Array.isArray(catalog[key]) ? catalog[key].slice() : [];
  }

  window.App.renderSymptomChecker = function (pushState) {
    if (pushState === undefined) pushState = true;
    if (pushState) history.pushState({ screen: 'symptom_checker' }, '');
    var all = getStoreRecords("symptoms");
    all.sort(function(a, b) { return (a.nameAr || '').localeCompare(b.nameAr || '', 'ar'); });
    
    var grouped = {};
    all.forEach(function(s) {
      var cat = s.category || "أعراض أخرى (Other)";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(s);
    });

    var hasQ = S.globalQuestions.length > 0;
    var html = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأدوات</button><h1>🩺 فاحص الأعراض</h1></div>';
    html += '<p class="hint" style="margin-bottom:10px; color:#6d28d9; font-weight:bold;">اختر الأعراض، ثم اضغط بدء التشخيص.</p>';
    html += '<div style="max-height:400px; overflow-y:auto; border:1px solid var(--border); border-radius:8px; padding:10px; background:var(--bg);">';
    
    Object.keys(grouped).sort().forEach(function(catName) {
      html += '<details style="margin-bottom:8px; background:var(--card); border:1px solid var(--border); border-radius:6px; padding:6px;"><summary style="font-weight:bold; cursor:pointer; padding:5px; color:var(--primary);">' + esc(catName) + ' (' + grouped[catName].length + ')</summary><div style="padding:5px 10px;">';
      grouped[catName].forEach(function(s) {
        html += '<label style="display:flex; align-items:center; gap:10px; padding:6px 0; border-bottom:1px solid var(--bg); cursor:pointer;"><input type="checkbox" class="symptom-checkbox" value="' + esc(s.id) + '" style="width:18px; height:18px;"><span style="font-size:13px; font-weight:bold;">' + esc(s.nameAr) + ' <small style="color:var(--muted); font-weight:normal;">(' + esc(s.nameEn) + ')</small></span></label>';
      });
      html += '</div></details>';
    });
    
    html += '</div><button class="secondary-button" id="startDiagBtn" style="width:100%; margin-top:15px; background:#6d28d9; color:white; border:0; padding:15px; font-size:16px; font-weight:bold;">' + (hasQ ? '🔍 بدء التشخيص التفريقي' : '🔍 بحث عن الأمراض') + '</button></section>';
    S.mainEl.innerHTML = html;
    
    document.getElementById("startDiagBtn").onclick = function() {
      var ids = Array.from(document.querySelectorAll(".symptom-checkbox:checked")).map(function(cb) { return cb.value; });
      if (ids.length === 0) { alert("اختر عرضاً واحداً على الأقل."); return; }
      if (hasQ) window.App.renderDiagnosisWizard(ids);
      else window.App._renderSimpleDiagnosis(ids);
    };
  };

  window.App._renderSimpleDiagnosis = function (selected) {
    var dis = getStoreRecords("diseases");
    var m = [];
    dis.forEach(function(d) {
      if (d.symptomIds && Array.isArray(d.symptomIds)) {
        var c = d.symptomIds.filter(function(s) { return selected.indexOf(s) !== -1; }).length;
        if (c > 0) m.push({ d: d, c: c });
      }
    });
    m.sort(function(a, b) { return b.c - a.c; });
    var html = '<section class="panel"><div class="page-top"><button type="button" class="back-button" onclick="history.back()">← الأعراض</button><h1>النتائج</h1></div>';
    if (m.length === 0) {
      html += '<div class="error-box">لا توجد أمراض مطابقة.</div>';
    } else {
      html += '<h3 style="color:#6d28d9;">الأمراض المحتملة (' + m.length + '):</h3>';
      m.forEach(function(x) {
        html += '<button type="button" data-simple-disease="' + esc(x.d.id) + '" style="display:block;width:100%;text-align:right;background:#f3e8ff;padding:12px;margin-bottom:10px;border:0;border-radius:8px;cursor:pointer;"><strong>' + esc(x.d.nameAr) + '</strong> (تطابق ' + x.c + ')</button>';
      });
    }
    S.mainEl.innerHTML = html + '</section>';
    Array.prototype.forEach.call(
      S.mainEl.querySelectorAll("[data-simple-disease]"),
      function(button) {
        button.addEventListener("click", function() {
          var id = button.getAttribute("data-simple-disease");
          if (!id) return;
          if (typeof window._openLinkedRecord === "function") {
            window._openLinkedRecord("diseases", id);
          } else if (typeof window.App._renderRecordPage === "function") {
            var opened = window.App._renderRecordPage("diseases", id);
            if (opened === false && typeof window.App.renderStore === "function") {
              window.App.renderStore("diseases", true, null, { viewMode: "records", focusKey: id });
            }
          } else if (typeof window.App.renderStore === "function") {
            window.App.renderStore("diseases", true, null, { viewMode: "records", focusKey: id });
          }
        });
      }
    );
  };
})();
