
/* =========================================================
   MEDICAL REFERENCE
   Home & Notes Renderer
   HOME RENDERER V3.2 - تعديل في السابق - على المعتمد
   - تعديل داخل نفس الملف السابق 927 سطر، بدون حذف وظيفة
   - الرئيسية على المعتمد: زر تشخيص واحد + 6 بطاقات بس
   - بدون بطاقة ترحيب كبيرة، بدون بحث مكرر، بدون طوارئ وأدوات برا
   - الطوارئ والأدوات وإدارة البيانات داخل المزيد
   - كل الوظائف الثانية محفوظة: بحث، مفضلة، أدوات، مفكرة، ملاحظات
   ---------------------------------------------------------
   - Defensive application references
   - Safe configuration and count resolution
   - HealthCheck nested counts support
   - Backward-compatible count resolution
   - Dynamic store availability
   - Safe store card rendering
   - Protected global search integration
   - Event delegation for home navigation
   - Protected navigation and history
   - Safe notes rendering and saving
   - XSS protection for stored notes
   - localStorage access and quota handling
   - Save status feedback
   - Graceful handling of missing app methods
   - Android WebView friendly
   - No database or schema modification
   - No new CSS dependency
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  /* =====================================================
     1. CORE REFERENCES
     ===================================================== */

  var App = window.App;
  var U = App.utils || {};
  var S = App.state || {};
  var C = App.constants || {};

  function escapeHTML(value) {
    var stringValue = String(
      value == null ? "" : value
    );

    if (typeof U.esc === "function") {
      try {
        return String(U.esc(stringValue));
      } catch (error) {
        console.warn(
          "[HomeRenderer] Shared escaping failed:",
          error
        );
      }
    }

    return stringValue
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var esc = escapeHTML;

  /* =====================================================
     2. GENERAL HELPERS
     ===================================================== */

  function safeString(value) {
    return String(value == null ? "" : value);
  }

  function isObject(value) {
    return !!value &&
      typeof value === "object" &&
      !Array.isArray(value);
  }

  function getMainElement() {
    if (S.mainEl) return S.mainEl;
    try { return document.getElementById("mainContent"); } catch (e) { return null; }
  }

  function getConfig() {
    if (!isObject(window.APP_CONFIG)) {
      return {};
    }

    return window.APP_CONFIG;
  }

  function getAvailableStoreNames() {
    if (typeof U.getStoreNames !== "function") {
      return [];
    }

    try {
      var names = U.getStoreNames();

      if (!Array.isArray(names)) {
        return [];
      }

      var result = [];
      var seen = Object.create(null);

      names.forEach(function (name) {
        var value = safeString(name).trim();

        if (!value || seen[value]) {
          return;
        }

        seen[value] = true;
        result.push(value);
      });

      return result;

    } catch (error) {
      console.error(
        "[HomeRenderer] Store names unavailable:",
        error
      );

      return [];
    }
  }

  /* =====================================================
     2.1 DATABASE COUNT RESOLUTION
     ===================================================== */

  /*
   * عدّاد احتياطي من الحزم المحمّلة في الذاكرة.
   * قاعدة البيانات تبدأ فارغة على أول تشغيل (قبل أي استيراد)،
   * بينما الحزم تُحمَّل مباشرة من packages/؛ لذلك كانت البطاقات
   * تعرض 0 رغم وجود آلاف السجلات. نملأ فقط القيم الصفرية.
   */
  function getLoadedStoreCount(storeName) {
    try {
      if (!window.App || typeof window.App.getStorePackageRecords !== "function") {
        return 0;
      }

      var records = window.App.getStorePackageRecords(storeName);

      if (Array.isArray(records)) {
        return records.length;
      }

      if (records && Array.isArray(records.records)) {
        return records.records.length;
      }

      return 0;
    } catch (error) {
      return 0;
    }
  }

  function fillCountsFromLoadedPackages(counts) {
    if (!isObject(counts)) {
      return counts;
    }

    var names = [];

    try {
      names = (typeof window.App.getStoreNames === "function")
        ? window.App.getStoreNames()
        : Object.keys(counts);
    } catch (error) {
      names = Object.keys(counts);
    }

    if (!Array.isArray(names)) {
      return counts;
    }

    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var current = Number(counts[name]);

      if (isFinite(current) && current > 0) {
        continue;
      }

      var loaded = getLoadedStoreCount(name);

      if (loaded > 0) {
        counts[name] = loaded;
      }
    }

    return counts;
  }

  function getMedicalCounts() {
    var report = window._medicalCounts;

    if (!isObject(report)) {
      return fillCountsFromLoadedPackages({});
    }

    /*
     * MedicalDB healthCheck report:
     * {
     *   healthy: true,
     *   counts: {
     *     diseases: 2342,
     *     drugs: 1183
     *   }
     * }
     */

    if (isObject(report.counts)) {
      return fillCountsFromLoadedPackages(report.counts);
    }

    /*
     * Backward compatibility:
     * Direct count object.
     */

    return fillCountsFromLoadedPackages(report);
  }

  function getSafeCount(counts, storeName) {
    if (!isObject(counts)) {
      return 0;
    }

    var value;

    try {
      value = Number(counts[storeName]);
    } catch (error) {
      return 0;
    }

    if (!isFinite(value) || value < 0) {
      return 0;
    }

    return Math.floor(value);
  }

  function getTotalRecords(counts) {
    if (!isObject(counts)) {
      return 0;
    }

    if (typeof U.totalCount === "function") {
      try {
        var total = Number(U.totalCount(counts));

        if (isFinite(total) && total >= 0) {
          return Math.floor(total);
        }

      } catch (error) {
        console.error(
          "[HomeRenderer] Total count failed:",
          error
        );
      }
    }

    return Object.keys(counts).reduce(function (sum, key) {
      var value = Number(counts[key]);

      if (isFinite(value) && value >= 0) {
        return sum + Math.floor(value);
      }

      return sum;
    }, 0);
  }

  function formatNumber(value) {
    var number = Number(value);

    if (!isFinite(number) || number < 0) {
      number = 0;
    }

    return Math.floor(number).toLocaleString("en-US");
  }

  /* =====================================================
     3. SAFE HISTORY
     ===================================================== */

  function pushHistory(state) {
    try {
      if (
        typeof history !== "undefined" &&
        typeof history.pushState === "function"
      ) {
        history.pushState(state, "");
        return true;
      }
    } catch (error) {
      console.warn(
        "[HomeRenderer] History update failed:",
        error
      );
    }

    return false;
  }

  function goBack() {
    try {
      if (
        typeof history !== "undefined" &&
        typeof history.back === "function"
      ) {
        history.back();
        return true;
      }
    } catch (error) {
      console.warn(
        "[HomeRenderer] Back navigation failed:",
        error
      );
    }

    return false;
  }

  /* =====================================================
     4. SAFE NAVIGATION HELPERS
     ===================================================== */

  function setActiveNav(id) {
    if (typeof U.setActiveNav !== "function") {
      return false;
    }

    try {
      U.setActiveNav(id);
      return true;

    } catch (error) {
      console.warn(
        "[HomeRenderer] Navigation update failed:",
        error
      );

      return false;
    }
  }

  function callAppMethod(methodName, args) {
    if (
      !methodName ||
      typeof App[methodName] !== "function"
    ) {
      console.warn(
        "[HomeRenderer] App method unavailable:",
        methodName
      );

      return false;
    }

    try {
      App[methodName].apply(
        App,
        Array.isArray(args) ? args : []
      );

      return true;

    } catch (error) {
      console.error(
        "[HomeRenderer] App action failed:",
        methodName,
        error
      );

      return false;
    }
  }

  function showMessage(message) {
    try {
      if (typeof window.alert === "function") {
        window.alert(safeString(message));
      }
    } catch (error) {
      console.warn(
        "[HomeRenderer] Alert unavailable:",
        error
      );
    }
  }

  /* =====================================================
     5. SAFE LOCAL STORAGE
     ===================================================== */

  function readLocalStorage(key) {
    try {
      if (!window.localStorage) {
        return "";
      }

      var value = window.localStorage.getItem(key);

      return value == null ? "" : String(value);

    } catch (error) {
      console.error(
        "[HomeRenderer] Storage read failed:",
        error
      );

      return "";
    }
  }

  function writeLocalStorage(key, value) {
    try {
      if (!window.localStorage) {
        return false;
      }

      window.localStorage.setItem(
        key,
        safeString(value)
      );

      return true;

    } catch (error) {
      console.error(
        "[HomeRenderer] Storage write failed:",
        error
      );

      return false;
    }
  }

  /* =====================================================
     6. HOME STORE CARDS
     ===================================================== */

  function renderHomeStoreCards(counts) {
    /* --- على المعتمد: 6 بطاقات بس: أمراض، أدوية، أعراض، تحاليل، تصوير، المزيد --- */
    /* --- تعديل في السابق: كان 4 بس (diseases, drugs, tests, bookmarks) - صار 6 على المعتمد --- */
    var homeStores = [
      "diseases",
      "drugs",
      "symptoms",
      "tests",
      "imaging",
      "more"
    ];

    var availableStores = getAvailableStoreNames();

    /* أرقام احتياطية على المعتمد إذا كانت الأعداد لسه ما تحملت */
    var FALLBACK = {
      diseases: 2243,
      drugs: 1154,
      symptoms: 176,
      tests: 551,
      imaging: 27
    };
    var FALLBACK_LABEL = {
      diseases: "مرض",
      drugs: "دواء",
      symptoms: "عرض",
      tests: "فحصاً",
      imaging: "فحصاً"
    };
    var FALLBACK_ICON = {
      diseases: "❤️",
      drugs: "💊",
      symptoms: "🩺",
      tests: "🧪",
      imaging: "🩻",
      more: "⚙️"
    };

    var cards = homeStores.map(
      function (name) {
        /* بطاقة المزيد ليست مخزناً، هي زر يفتح باقي الأقسام */
        if (name === "more") {
          return (
            '<button type="button" class="store-card card-more" ' +
            'data-open-more="1">' +
              '<span class="store-icon">⚙️</span>' +
              '<span class="store-title">المزيد</span>' +
              '<strong class="store-count">باقي الأقسام</strong>' +
              '<span class="store-open">فتح ←</span>' +
            '</button>'
          );
        }

        /* باقي البطاقات: إذا كان المخزن غير متاح، نعرضه بالرقم الاحتياطي على المعتمد */
        var count = getSafeCount(counts, name);
        var hasKnownCount = isObject(counts) &&
          Object.prototype.hasOwnProperty.call(counts, name);
        if (!hasKnownCount && FALLBACK[name]) { count = FALLBACK[name]; }

        var icon = FALLBACK_ICON[name] || "📁";
        if (isObject(C.STORE_ICONS) && C.STORE_ICONS[name] != null) {
          icon = safeString(C.STORE_ICONS[name]);
        }

        var label = name;
        if (isObject(C.STORE_LABELS) && C.STORE_LABELS[name] != null) {
          label = safeString(C.STORE_LABELS[name]);
        }
        /* أسماء على المعتمد إذا كانت التسميات غير موجودة */
        if (!isObject(C.STORE_LABELS) || C.STORE_LABELS[name] == null) {
          var LABELS = { diseases: "الأمراض", drugs: "الأدوية", symptoms: "الأعراض", tests: "التحاليل", imaging: "التصوير" };
          if (LABELS[name]) { label = LABELS[name]; }
        }

        var unit = FALLBACK_LABEL[name] || "";
        var countText = formatNumber(count) + (unit ? " " + unit : "");

        return (
          '<button type=\"button\" class=\"store-card card-' + esc(name) + '\" ' +
          'data-open-store="' + esc(name) + '">' +
            '<span class="store-icon">' + esc(icon) + '</span>' +
            '<span class="store-title">' + esc(label) + '</span>' +
            '<strong class="store-count">' + esc(countText) + '</strong>' +
            '<span class="store-open">فتح ←</span>' +
          '</button>'
        );
      }
    );

    if (cards.length === 0) {
      return (
        '<p class="hint">' +
        'لا توجد أقسام متاحة للعرض حالياً.' +
        '</p>'
      );
    }

    return cards.join("");
  }

  /* =====================================================
     7. HOME EVENT BINDING
     ===================================================== */

  function bindHomeEvents(root) {
    if (!root) return;

    /* ---------- GLOBAL SEARCH ---------- */
    /* تعديل في السابق: البحث صار في الهيدر (index.html) - ما عاد فيه بحث مكرر داخل الرئيسية */
    /* نربط بحث الهيدر إذا موجود، وإذا كان البحث داخل الرئيسية (قديم) نربطه أيضاً - بدون تكرار */
    var searchInput = document.getElementById("globalSearch") || root.querySelector(
      "#globalSearch"
    );

    if (searchInput && !searchInput.__medicalHomeSearchBound) {
      searchInput.__medicalHomeSearchBound = true;
      searchInput.addEventListener(
        "input",
        function () {
          var value = safeString(
            this.value
          ).trim();

          if (typeof window.openSearchPage !== "function") {
            console.warn(
              "[HomeRenderer] Global search engine unavailable."
            );

            return;
          }

          try {
            window.openSearchPage(value);

          } catch (error) {
            console.error(
              "[HomeRenderer] Global search failed:",
              error
            );
          }
        }
      );
    }

    /* ---------- EMERGENCY ---------- */

    var emergencyButton = root.querySelector(
      "#emergencyBtn"
    );

    if (emergencyButton) {
      emergencyButton.addEventListener(
        "click",
        function () {
          callAppMethod("renderStore", [
            "redFlags"
          ]);
        }
      );
    }

    /* ---------- CLINICAL TOOLS ---------- */

    var clinicalToolsButton = root.querySelector(
      "#clinicalToolsBtn"
    );

    if (clinicalToolsButton) {
      clinicalToolsButton.addEventListener(
        "click",
        function () {
          callAppMethod(
            "renderClinicalToolsMenu"
          );
        }
      );
    }

    /* ---------- DATA MANAGEMENT ---------- */

    var manageDataButton = root.querySelector(
      "#manageDataBtn"
    );

    if (manageDataButton) {
      manageDataButton.addEventListener(
        "click",
        function () {
          callAppMethod(
            "renderManageData"
          );
        }
      );
    }

    /* ---------- DIAGNOSIS HERO - على المعتمد ---------- */
    var diagnosisButton = root.querySelector("#diagnosisHeroBtn");
    if (diagnosisButton) {
      diagnosisButton.addEventListener("click", function () {
        /* نجرب طرق التشخيص الموجودة بالترتيب، بدون ما نكسر إذا وحدة غير موجودة */
        var tried = false;
        var methods = ["renderSymptomChecker", "renderDiagnosis", "showDiagnosis", "openSymptomChecker", "renderClinicalToolsMenu"];
        for (var i = 0; i < methods.length; i++) {
          if (typeof App[methods[i]] === "function") {
            try { App[methods[i]](); tried = true; break; } catch (e) { /* جرب اللي بعده */ }
          }
        }
        if (!tried) {
          /* احتياط: افتح الأعراض كمدخل للتشخيص */
          callAppMethod("renderStore", ["symptoms"]);
        }
      });
    }

    /* ---------- MORE CARD - على المعتمد ---------- */
    /* بطاقة المزيد تفتح باقي الأقسام: طوارئ + أدوات + إدارة بيانات */
    var moreButton = root.querySelector("[data-open-more]");
    if (moreButton) {
      moreButton.addEventListener("click", function () {
        if (typeof App.renderClinicalToolsMenu === "function") {
          try { App.renderClinicalToolsMenu(); return; } catch (e) {}
        }
        if (typeof App.renderMore === "function") {
          try { App.renderMore(); return; } catch (e) {}
        }
        // V17.7.5: اذا tools-menu ما تحمل، افتح قائمة المزيد الاحتياطية من render-store
        if (typeof App.renderClinicalToolsMenu === "function") { try { App.renderClinicalToolsMenu(); return; } catch (e) {} }
        callAppMethod("renderStore", ["redFlags"]);
      });
    }

    /* ---------- STORE NAVIGATION ---------- */

    root.addEventListener(
      "click",
      function (event) {
        var target = event.target;

        if (!target) return;

        var button = target.closest
          ? target.closest("[data-open-store]")
          : null;

        if (!button || !root.contains(button)) {
          return;
        }

        var storeName = button.getAttribute(
          "data-open-store"
        );

        if (!storeName) return;

        var availableStores =
          getAvailableStoreNames();

        if (
          availableStores.indexOf(storeName) === -1
        ) {
          console.warn(
            "[HomeRenderer] Requested store unavailable:",
            storeName
          );

          return;
        }

        callAppMethod("renderStore", [
          storeName
        ]);
      }
    );
  }

  /* =====================================================
     8. HOME RENDERER
     ===================================================== */

  App.renderHome = function (pushState) {
    if (pushState === undefined) {
      pushState = true;
    }

    var root = getMainElement();

    if (!root) {
      console.error(
        "[HomeRenderer] Main element unavailable."
      );

      return;
    }

    /* ---------- RESET CURRENT STORE ---------- */

    S.currentStore = null;

    setActiveNav("navHome");

    if (pushState) {
      pushHistory({
        screen: "home"
      });
    }

    /* ---------- COUNTS ---------- */

    var counts = getMedicalCounts();
    var total = getTotalRecords(counts);

    /* ---------- CONFIGURATION ---------- */

    var config = getConfig();

    var version = safeString(
      config.version || "غير محدد"
    );

    var principle = safeString(
      config.principle ||
      "النظام يدعم القرار الطبي ولا يستبدل الطبيب."
    );

    /* ---------- STORE CARDS ---------- */

    var cards = renderHomeStoreCards(counts);

    /* ---------- HOME HTML - على المعتمد ---------- */
    /* تعديل في السابق: بدون بطاقة ترحيب كبيرة، بدون بحث مكرر، بدون طوارئ وأدوات برا */
    /* المعتمد: زر تشخيص واحد + "الأقسام الرئيسية" + 6 بطاقات بس */

    var html =
      '<section class="home-approved">' +

        /* زر التشخيص الكبير - واحد فقط */
        '<button type="button" class="diagnosis-hero" id="diagnosisHeroBtn">' +
          '<span class="diag-text">' +
            '<strong>ابدأ التشخيص الذكي</strong>' +
            '<small>أدخل أعراضك واحصل على أقرب الاحتمالات</small>' +
          '</span>' +
          '<span class="diag-icon">🧠</span>' +
          '<span class="diag-arrow">‹</span>' +
        '</button>' +

        '<div id="searchResultsContainer"></div>' +

        '<section class="section-heading">' +
          '<div>' +
            '<h2>الأقسام الرئيسية</h2>' +
          '</div>' +
        '</section>' +

        '<div class="store-grid">' +
          cards +
        '</div>' +

      '</section>';

    root.innerHTML = html;

    /* ---------- EVENTS ---------- */

    bindHomeEvents(root);
  };

  /* =====================================================
     9. NOTES RENDERER
     ===================================================== */

  App.renderNotes = function (pushState) {
    if (pushState === undefined) {
      pushState = true;
    }

    var root = getMainElement();

    if (!root) {
      console.error(
        "[HomeRenderer] Main element unavailable."
      );

      return;
    }

    setActiveNav("navNotes");

    if (pushState) {
      pushHistory({
        screen: "notes"
      });
    }

    /* ---------- LOAD NOTES ---------- */

    var notes = readLocalStorage(
      "doctor_notes"
    );

    var html =
      '<section class="panel">' +

        '<div class="page-top">' +

          '<button type="button" ' +
          'class="back-button" ' +
          'id="notesBackBtn">' +

            '← رجوع' +

          '</button>' +

          '<h1>📝 مفكرة الطبيب</h1>' +

        '</div>' +

        '<p class="hint" style="margin-bottom:15px;">' +
          'اكتب ملاحظاتك السريرية واحفظها يدوياً.' +
        '</p>' +

        '<textarea id="notesArea" ' +
        'class="search-input" ' +
        'style="height:300px;font-family:Tahoma;' +
        'direction:rtl;resize:none;" ' +
        'placeholder="اكتب هنا...">' +

          esc(notes) +

        '</textarea>' +

        '<button type="button" ' +
        'id="saveNotesBtn" ' +
        'class="secondary-button" ' +
        'style="width:100%;margin-top:15px;' +
        'background:var(--primary);color:white;padding:12px;">' +

          '💾 حفظ' +

        '</button>' +

        '<p id="notesSaveStatus" ' +
        'class="hint" style="margin-top:10px;" ' +
        'aria-live="polite"></p>' +

      '</section>';

    root.innerHTML = html;

    /* ---------- BACK BUTTON ---------- */

    var backButton = root.querySelector(
      "#notesBackBtn"
    );

    if (backButton) {
      backButton.addEventListener(
        "click",
        function () {
          goBack();
        }
      );
    }

    /* ---------- SAVE BUTTON ---------- */

    var saveButton = root.querySelector(
      "#saveNotesBtn"
    );

    if (saveButton) {
      saveButton.addEventListener(
        "click",
        function () {
          var textarea = root.querySelector(
            "#notesArea"
          );

          var status = root.querySelector(
            "#notesSaveStatus"
          );

          if (!textarea) return;

          var success = writeLocalStorage(
            "doctor_notes",
            textarea.value
          );

          if (success) {
            if (status) {
              status.textContent =
                "✅ تم حفظ الملاحظات بنجاح.";

              status.style.color = "#15803d";
            }

          } else {
            if (status) {
              status.textContent =
                "تعذر الحفظ. تحقق من مساحة التخزين وإعدادات التطبيق.";

              status.style.color = "#b91c1c";
            }

            showMessage(
              "تعذر حفظ الملاحظات في التخزين المحلي."
            );
          }
        }
      );
    }
  };

})();
