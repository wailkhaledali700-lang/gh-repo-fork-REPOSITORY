/* =========================================================
   MEDICAL REFERENCE — App Initialization & Navigation V3.9.6
   ---------------------------------------------------------
   - Dynamic dependency resolution & safe hasOwn guards
   - Centralized navigation + pushState/popstate
   - Global click delegation + data-nav / data-query support
   - Two-mode body class: mode-home / mode-inner
   - Safe fallback search with openable results
   - Directed App.renderDetails router with fallback
   - Single-flight initialization + generation cancellation
   - UI loading & error fallback with restart retry
   - IndexedDB timeout with timer cleanup
   - Stale database connection protection
   - Optional non-blocking database health check
   - Chunked global data + light search index
   - Safe record lookup & light search
   - Restore screen from history.state on reload
   - Optional _renderRecordPage
   - Promise-aware screen rendering
   ---------------------------------------------------------
   SAFETY:
   - No database schema changes
   - No record deletion or modification
   - No automatic data migration
   - Existing screen APIs preserved
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  // =======================================================
  // 1. Internal state + constants
  // =======================================================

  var App = window.App;
  var APP_VERSION = "3.9.6";
  var APP_PHASE = "جاهز للاستخدام";

  var DB_OPEN_TIMEOUT_MS = 8000;
  var GLOBAL_YIELD_EVERY = 100;
  var GLOBAL_LARGE_WARNING = 5000;
  var SEARCH_SNIPPET_LENGTH = 200;
  var SEARCH_TEXT_LENGTH = 500;

  var MODE_HOME = "mode-home";
  var MODE_INNER = "mode-inner";

  var initPromise = null;
  var initialized = false;
  var eventsBound = false;
  var navigationBound = false;
  var startupGeneration = 0;

  var EVENT_MARKER = "__medicalAppNavigationV3_9_6";
  var GLOBAL_CLICK_MARKER = "__medicalAppGlobalClickV3_9_6";

  App.config = App.config || {};

  if (typeof App.config.keepGlobalData === "undefined") {
    App.config.keepGlobalData = true;
  }

  // =======================================================
  // 2. Dynamic dependency resolution & UI helpers
  // =======================================================

  function getUtils() {
    return App.utils || null;
  }

  function getState() {
    return App.state || null;
  }

  function getElement(id) {
    return document.getElementById(id);
  }

  function hasOwn(obj, key) {
    return !!(
      obj &&
      Object.prototype.hasOwnProperty.call(obj, key)
    );
  }

  function setStatus(message, type) {
    var U = getUtils();

    if (U && typeof U.setStatus === "function") {
      try {
        U.setStatus(message, type);
      } catch (error) {
        log("warn", "Could not update application status.", error);
      }
    }
  }

  function log(level, message, details) {
    try {
      if (
        window.logger &&
        typeof window.logger[level] === "function"
      ) {
        window.logger[level](message, details);
      }
    } catch (error) {
      // Logging must never interrupt application execution.
    }
  }

  function makeError(message, code, cause) {
    var error = new Error(message);

    error.code = code || "APP_INITIALIZATION_ERROR";

    if (cause) {
      error.cause = cause;
    }

    return error;
  }

  function isArray(value) {
    return Array.isArray(value);
  }

  function safeArray(value) {
    return isArray(value) ? value : [];
  }

  function yieldToUI() {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, 0);
    });
  }

  function isPromiseLike(value) {
    return !!(
      value &&
      (
        typeof value === "object" ||
        typeof value === "function"
      ) &&
      typeof value.then === "function"
    );
  }

  function escapeHtml(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // =======================================================
  // 2a. Two-mode body class
  // =======================================================

  function applyScreenMode(screen) {
    if (
      !document ||
      !document.body ||
      !document.body.classList
    ) {
      return;
    }

    if (screen === "home") {
      document.body.classList.remove(MODE_INNER);
      document.body.classList.add(MODE_HOME);
    } else {
      document.body.classList.remove(MODE_HOME);
      document.body.classList.add(MODE_INNER);
    }
  }

  function renderLoadingState(title, subtitle) {
    var main = getElement("mainContent");

    if (!main) {
      return;
    }

    main.innerHTML =
      '<div class="panel">' +
        "<h2>" +
          escapeHtml(title || "جارٍ تحميل التطبيق...") +
        "</h2>" +
        '<p class="hint">' +
          escapeHtml(
            subtitle ||
            "يرجى الانتظار حتى اكتمال تحميل قاعدة البيانات والواجهة."
          ) +
        "</p>" +
      "</div>";
  }

  function renderStartupError(message) {
    applyScreenMode("home");

    var main = getElement("mainContent");

    if (!main) {
      return;
    }

    main.innerHTML =
      '<div class="panel detail-panel">' +
        '<div class="error-box">تعذر تشغيل التطبيق</div>' +
        "<p>" +
          escapeHtml(
            message ||
            "حدث خطأ غير متوقع أثناء التهيئة."
          ) +
        "</p>" +
        '<div class="audit-actions">' +
          '<button type="button" id="retryInitBtn" class="secondary-button">' +
            "إعادة المحاولة" +
          "</button>" +
        "</div>" +
      "</div>";

    var retryBtn = getElement("retryInitBtn");

    if (retryBtn) {
      retryBtn.addEventListener(
        "click",
        function (e) {
          if (
            e &&
            typeof e.stopPropagation === "function"
          ) {
            e.stopPropagation();
          }

          if (typeof window.App.restart === "function") {
            window.App.restart().catch(function (error) {
              log("error", "Restart failed.", error);
            });
          }
        },
        { once: true }
      );
    }
  }

  // =======================================================
  // 2b. Arabic search helpers
  // =======================================================

  function normalizeArabic(text) {
    if (!text) {
      return "";
    }

    return String(text)
      .replace(/[أإآ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/ـ/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function tokenizeQuery(text) {
    var norm = normalizeArabic(text);
    var parts = norm.split(/[^a-z0-9\u0621-\u064a]+/);
    var out = [];

    for (var i = 0; i < parts.length; i++) {
      if (parts[i] && parts[i].length > 1) {
        out.push(parts[i]);
      }
    }

    return out;
  }

  function firstStringField(record, names) {
    if (!record || typeof record !== "object") {
      return "";
    }

    for (var i = 0; i < names.length; i++) {
      var key = names[i];

      if (hasOwn(record, key)) {
        var value = record[key];

        if (
          typeof value === "string" &&
          value.trim() !== ""
        ) {
          return value.trim();
        }
      }
    }

    return "";
  }

  function extractTitle(record) {
    if (!record || typeof record !== "object") {
      return "";
    }

    var title = firstStringField(record, [
      "name",
      "title",
      "nameAr",
      "nameEn",
      "arabic_name",
      "arabicName",
      "drug",
      "drug_name",
      "disease",
      "disease_name",
      "term",
      "question",
      "label",
      "heading",
      "subject"
    ]);

    if (title) {
      return title;
    }

    for (var key in record) {
      if (hasOwn(record, key)) {
        var value = record[key];

        if (
          typeof value === "string" &&
          value.trim() !== ""
        ) {
          return value.trim().slice(0, 80);
        }
      }
    }

    return "";
  }

  function extractSearchText(record) {
    if (!record || typeof record !== "object") {
      return "";
    }

    var chunks = [];

    for (var key in record) {
      if (!hasOwn(record, key)) {
        continue;
      }

      var value = record[key];

      if (
        typeof value === "string" &&
        value.trim() !== ""
      ) {
        chunks.push(value.trim());

      } else if (
        typeof value === "number" &&
        isFinite(value)
      ) {
        chunks.push(String(value));

      } else if (isArray(value)) {
        for (var j = 0; j < value.length; j++) {
          if (
            typeof value[j] === "string" &&
            value[j].trim() !== ""
          ) {
            chunks.push(value[j].trim());

          } else if (
            typeof value[j] === "number" &&
            isFinite(value[j])
          ) {
            chunks.push(String(value[j]));
          }
        }
      }
    }

    var joined = chunks.join(" ");

    if (joined.length > SEARCH_TEXT_LENGTH) {
      joined = joined.slice(0, SEARCH_TEXT_LENGTH);
    }

    return joined;
  }

  function getRecordKey(record, fallbackKey) {
    if (
      typeof fallbackKey !== "undefined" &&
      fallbackKey !== null
    ) {
      return fallbackKey;
    }

    if (!record || typeof record !== "object") {
      return null;
    }

    if (
      hasOwn(record, "id") &&
      record.id !== null &&
      typeof record.id !== "undefined"
    ) {
      return record.id;
    }

    if (
      hasOwn(record, "_id") &&
      record._id !== null &&
      typeof record._id !== "undefined"
    ) {
      return record._id;
    }

    if (
      hasOwn(record, "key") &&
      record.key !== null &&
      typeof record.key !== "undefined"
    ) {
      return record.key;
    }

    return null;
  }

  function buildSearchCard(storeName, record, fallbackKey) {
    var title = extractTitle(record);
    var text = extractSearchText(record);

    var snippet = text.length > SEARCH_SNIPPET_LENGTH
      ? text.slice(0, SEARCH_SNIPPET_LENGTH)
      : text;

    var keyValue = getRecordKey(record, fallbackKey);

    return {
      store: storeName,
      key: keyValue,
      id: keyValue,
      title: title,
      text: text,
      snippet: snippet,
      norm: normalizeArabic(title + " " + text)
    };
  }

  // =======================================================
  // 3. Screen invocation + Details Router + Search
  // =======================================================

  function hasFunction(name) {
    return typeof App[name] === "function";
  }

  /*
   * Undefined is treated as success because some existing
   * renderers do not return an explicit value.
   *
   * Only false means that rendering failed.
   */
  function callScreen(name, args) {
    if (!hasFunction(name)) {
      var missingError = makeError(
        "الشاشة غير متاحة: " + name,
        "SCREEN_NOT_AVAILABLE"
      );

      setStatus(missingError.message, "error");
      log("error", missingError.message);

      return false;
    }

    function handleFailure(error) {
      var message = error && error.message
        ? error.message
        : "خطأ غير معروف";

      setStatus("تعذر فتح الشاشة: " + message, "error");
      log("error", "Screen rendering failed: " + name, error);

      return false;
    }

    try {
      var result = App[name].apply(App, args || []);

      if (isPromiseLike(result)) {
        return Promise.resolve(result).then(
          function (resolved) {
            return resolved !== false;
          },
          handleFailure
        );
      }

      return result !== false;

    } catch (error) {
      return handleFailure(error);
    }
  }

  /*
   * Fallback renderer for record details.
   * A false result or rejected promise from the specialized
   * renderer triggers the normal store renderer.
   */
  function openRecordDetails(storeName, key, record) {
    var recordKey = (
      typeof key !== "undefined" &&
      key !== null
    )
      ? key
      : getRecordKey(record, null);

    function renderFallback() {
      if (typeof App.renderStore !== "function") {
        log(
          "error",
          "Cannot open record details: renderStore is unavailable."
        );

        setStatus(
          "تعذر عرض السجل: دالة عرض المتجر غير متاحة.",
          "error"
        );

        return false;
      }

      try {
        var fallbackResult = App.renderStore(
          storeName,
          false,
          null,
          {
            viewMode: "records",
            focusKey: recordKey
          }
        );

        if (isPromiseLike(fallbackResult)) {
          return Promise.resolve(fallbackResult).then(
            function (value) {
              return value !== false;
            },
            function (error) {
              log("error", "Store fallback renderer failed.", error);
              setStatus("تعذر عرض السجل.", "error");
              return false;
            }
          );
        }

        if (fallbackResult === false) {
          setStatus("تعذر عرض السجل.", "error");
          return false;
        }

        return true;

      } catch (error) {
        log("error", "Store fallback renderer failed.", error);
        setStatus("تعذر عرض السجل.", "error");
        return false;
      }
    }

    if (typeof App._renderRecordPage === "function") {
      try {
        var specializedResult = App._renderRecordPage(
          storeName,
          recordKey,
          record || null
        );

        if (isPromiseLike(specializedResult)) {
          return Promise.resolve(specializedResult).then(
            function (value) {
              if (value === false) {
                return renderFallback();
              }

              return true;
            },
            function (error) {
              log(
                "warn",
                "_renderRecordPage rejected; using fallback.",
                error
              );

              return renderFallback();
            }
          );
        }

        if (specializedResult !== false) {
          return true;
        }

        log(
          "warn",
          "_renderRecordPage returned false; using fallback."
        );

      } catch (error) {
        log(
          "warn",
          "_renderRecordPage failed; using fallback.",
          error
        );
      }
    }

    return renderFallback();
  }

  App.renderDetails = function (arg1, arg2, arg3) {
    if (
      arg1 &&
      typeof arg1 === "object" &&
      !isArray(arg1)
    ) {
      var payload = arg1;

      var storeName =
        payload.store ||
        payload.storeName ||
        "";

      var key = (
        typeof payload.key !== "undefined" &&
        payload.key !== null
      )
        ? payload.key
        : payload.id;

      var record = payload.record || payload.item || null;

      return openRecordDetails(storeName, key, record);
    }

    return openRecordDetails(arg1, arg2, arg3);
  };

  function focusSearchInput() {
    function doFocus() {
      var input =
        getElement("globalSearchInput") ||
        getElement("globalSearch");

      if (!input) {
        return;
      }

      try {
        input.focus();
      } catch (error) {
        log("warn", "Search focus unavailable.", error);
      }
    }

    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(doFocus);
      });
    } else {
      window.setTimeout(doFocus, 50);
    }
  }

  function fallbackSearch(params) {
    params = params || {};

    var main = getElement("mainContent");

    if (!main) {
      return false;
    }

    var initialQuery =
      typeof params.query === "string"
        ? params.query
        : "";

    main.innerHTML =
      '<section class="panel search-fallback-panel">' +
        "<h2>البحث في المرجع الطبي</h2>" +
        '<div class="search-fallback-bar">' +
          '<input type="search" id="globalSearchInput" class="search-input" ' +
            'placeholder="ابحث في الأدوية والأمراض والأعراض..." ' +
            'value="' + escapeHtml(initialQuery) + '">' +
          '<button type="button" id="fallbackSearchSubmit" class="primary-button">' +
            "بحث" +
          "</button>" +
        "</div>" +
        '<div id="fallbackSearchResults" class="search-results"></div>' +
      "</section>";

    var input = getElement("globalSearchInput");
    var submitBtn = getElement("fallbackSearchSubmit");
    var resultsEl = getElement("fallbackSearchResults");

    var currentMatches = [];

    function renderFallbackResults(query) {
      if (!resultsEl) {
        return;
      }

      var trimmed = String(query || "").trim();

      if (!trimmed) {
        currentMatches = [];

        resultsEl.innerHTML =
          '<p class="hint">اكتب كلمة للبحث في السجلات الطبية.</p>';

        return;
      }

      var matches = searchLight(trimmed, 40);

      currentMatches = matches;

      if (!matches.length) {
        resultsEl.innerHTML =
          '<p class="hint">لا توجد نتائج مطابقة لـ "' +
          escapeHtml(trimmed) +
          '".</p>';

        return;
      }

      resultsEl.innerHTML = matches.map(function (item, idx) {
        return (
          '<button type="button" class="search-result-item record-row" ' +
            'data-result-index="' + idx + '">' +
            '<div class="search-result-title">' +
              escapeHtml(item.title || "سجل طبي") +
            "</div>" +
            (
              item.snippet
                ? '<p class="search-result-snippet">' +
                    escapeHtml(item.snippet) +
                  "</p>"
                : ""
            ) +
          "</button>"
        );
      }).join("");
    }

    if (resultsEl) {
      resultsEl.addEventListener("click", function (event) {
        if (
          event &&
          typeof event.stopPropagation === "function"
        ) {
          event.stopPropagation();
        }

        var target = event.target;

        while (target && target !== resultsEl) {
          if (
            target.nodeType === 1 &&
            target.hasAttribute("data-result-index")
          ) {
            var index = parseInt(
              target.getAttribute("data-result-index"),
              10
            );

            var match = (
              !isNaN(index) &&
              currentMatches[index]
            )
              ? currentMatches[index]
              : null;

            if (!match || !match.store) {
              return;
            }

            App.getRecord(match.store, match.key)
              .then(function (record) {
                return App.renderDetails(
                  match.store,
                  match.key,
                  record || null
                );
              })
              .catch(function (error) {
                log("warn", "Could not retrieve search result record.", error);

                App.renderDetails(
                  match.store,
                  match.key,
                  null
                );
              });

            return;
          }

          target = target.parentNode;
        }
      });
    }

    if (input) {
      input.addEventListener("input", function (event) {
        if (
          event &&
          typeof event.stopPropagation === "function"
        ) {
          event.stopPropagation();
        }

        renderFallbackResults(input.value);
      });

      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();

          if (
            typeof event.stopPropagation === "function"
          ) {
            event.stopPropagation();
          }

          renderFallbackResults(input.value);
        }
      });
    }

    if (submitBtn && input) {
      submitBtn.addEventListener("click", function (event) {
        if (
          event &&
          typeof event.stopPropagation === "function"
        ) {
          event.stopPropagation();
        }

        renderFallbackResults(input.value);
      });
    }

    renderFallbackResults(initialQuery);
    focusSearchInput();

    return true;
  }

  function handleSearchCase(params) {
    params = params || {};

    if (typeof window.openSearchPage !== "function") {
      return fallbackSearch(params);
    }

    var result;

    try {
      result = window.openSearchPage(params);
    } catch (error) {
      log("warn", "openSearchPage failed, falling back.", error);
      return fallbackSearch(params);
    }

    function finishSearch(resolved) {
      if (resolved === false) {
        return fallbackSearch(params);
      }

      if (
        params.query &&
        typeof window.runSearch === "function"
      ) {
        try {
          window.runSearch();
        } catch (error) {
          log("warn", "runSearch failed.", error);
        }
      }

      focusSearchInput();

      return true;
    }

    if (isPromiseLike(result)) {
      return Promise.resolve(result).then(
        finishSearch,
        function (error) {
          log(
            "warn",
            "openSearchPage promise rejected, falling back.",
            error
          );

          return fallbackSearch(params);
        }
      );
    }

    return finishSearch(result);
  }

  function searchLight(query, limit) {
    var S = getState();

    var index = (
      S &&
      isArray(S.searchIndex)
    )
      ? S.searchIndex
      : [];

    var tokens = tokenizeQuery(query);

    if (tokens.length === 0) {
      return [];
    }

    var max = (
      typeof limit === "number" &&
      limit > 0
    )
      ? Math.floor(limit)
      : 50;

    var scored = [];

    for (var i = 0; i < index.length; i++) {
      var card = index[i];

      if (!card || typeof card !== "object") {
        continue;
      }

      var normTitle = normalizeArabic(card.title || "");

      var normAll = (
        typeof card.norm === "string" &&
        card.norm
      )
        ? card.norm
        : normalizeArabic(
            (card.title || "") + " " + (card.text || "")
          );

      var ok = true;
      var score = 0;

      for (var t = 0; t < tokens.length; t++) {
        if (normAll.indexOf(tokens[t]) === -1) {
          ok = false;
          break;
        }

        if (normTitle.indexOf(tokens[t]) !== -1) {
          score += 3;
        } else {
          score += 1;
        }
      }

      if (ok) {
        scored.push({
          card: card,
          score: score
        });
      }
    }

    scored.sort(function (a, b) {
      return b.score - a.score;
    });

    var out = [];

    for (
      var k = 0;
      k < scored.length && k < max;
      k++
    ) {
      out.push(scored[k].card);
    }

    return out;
  }

  App.searchLight = searchLight;
  App.normalizeArabic = normalizeArabic;

  App.getRecord = function (storeName, key) {
    var U = getUtils();

    if (!U || typeof U.dbRequest !== "function") {
      return Promise.reject(
        makeError(
          "dbRequest غير متاح.",
          "UTILITY_NOT_AVAILABLE"
        )
      );
    }

    if (
      key === null ||
      typeof key === "undefined"
    ) {
      return Promise.resolve(null);
    }

    try {
      var result = U.dbRequest(
        storeName,
        "readonly",
        "get",
        key
      );

      return isPromiseLike(result)
        ? Promise.resolve(result)
        : Promise.resolve(result);

    } catch (error) {
      return Promise.reject(error);
    }
  };

  // =======================================================
  // 4. Centralized navigation
  // =======================================================

  function renderByScreen(screen, params) {
    params = params || {};

    applyScreenMode(screen);

    switch (screen) {
      case "home":
        return callScreen("renderHome", [false]);

      case "search":
        return handleSearchCase(params);

      case "tools":
        return callScreen("renderClinicalToolsMenu", [false]);

      case "notes":
        return callScreen("renderNotes", [false]);

      case "manage_data":
        return callScreen("renderManageData", [false]);

      case "symptom_checker":
        return callScreen("renderSymptomChecker", [false]);

      case "diagnosis":
        return callScreen("renderDiagnosisWizard", [
          safeArray(params.symptoms),
          false
        ]);

      case "results":
        return callScreen("showDiagnosisResults", [
          safeArray(params.symptoms),
          safeArray(params.answers),
          false
        ]);

      case "store":
        return callScreen("renderStore", [
          params.storeName,
          false,
          params.categoryPath || params.category,
          {
            viewMode: params.storeViewMode || "categories"
          }
        ]);

      case "detail": {
        var detailState = getState() || {};
        if (params.storeName) detailState.currentStoreName = params.storeName;
        var detailIndex = typeof params.detailIndex === "number"
          ? params.detailIndex
          : (typeof params.index === "number" ? params.index : null);
        if (detailIndex !== null && typeof App.renderRecordDetail === "function") {
          return callScreen("renderRecordDetail", [detailIndex]);
        }
        if (typeof App._renderRecordPage === "function") {
          var recordKey = params.recordKey;
          if (recordKey === null || typeof recordKey === "undefined") recordKey = params.key;
          if (recordKey === null || typeof recordKey === "undefined") recordKey = params.id;
          var detailRendered = App._renderRecordPage(params.storeName, recordKey, params.record);
          if (detailRendered !== false) return detailRendered;
        }
        return callScreen("renderStore", [
          params.storeName,
          false,
          params.categoryPath || params.category,
          { viewMode: params.storeViewMode || "records", focusKey: params.recordKey || params.key || params.id }
        ]);
      }

      case "tool_bmi":
        return callScreen("renderBmiCalc", [false]);

      case "tool_egfr":
        return callScreen("renderEgfrCalc", [false]);

      case "tool_abg":
        return callScreen("renderAbgCalc", [false]);

      case "tool_fluid":
        return callScreen("renderFluidCalc", [false]);

      case "tool_ped":
        return callScreen("renderPediatricDose", [false]);

      case "tool_heart":
        return callScreen("renderHeartScore", [false]);

      case "tool_wells":
        return callScreen("renderWellsScore", [false]);

      case "tool_gcs":
        return callScreen("renderGcsCalc", [false]);

      case "tool_curb":
        return callScreen("renderCurb65Calc", [false]);

      case "tool_interactions":
        return callScreen("renderInteractionChecker", [false]);

      case "export_menu":
        return callScreen("showExportMenu", [false]);

      case "audit":
        return callScreen("renderDataAudit", [false]);

      default:
        setStatus(
          "وجهة التنقل غير معروفة: " + String(screen),
          "warning"
        );

        log("warn", "Unknown navigation destination.", screen);

        return false;
    }
  }

  function buildHistoryState(screen, params) {
    var state = {
      screen: screen
    };

    if (params.query) {
      state.query = params.query;
    }

    if (params.symptoms) {
      state.symptoms = params.symptoms;
    }

    if (params.answers) {
      state.answers = params.answers;
    }

    if (params.storeName) {
      state.storeName = params.storeName;
    }

    if (params.categoryPath) {
      state.categoryPath = params.categoryPath;
    } else if (params.category) {
      state.category = params.category;
    }

    if (params.storeViewMode) {
      state.storeViewMode = params.storeViewMode;
    }

    if (params.focusSearch) {
      state.focusSearch = true;
    }

    return state;
  }

  function isSameHistoryState(nextState) {
    try {
      var current = window.history.state;

      if (!current || typeof current !== "object") {
        return false;
      }

      return JSON.stringify(current) === JSON.stringify(nextState);

    } catch (error) {
      return false;
    }
  }

  function pushHistoryState(screen, params) {
    try {
      var nextState = buildHistoryState(screen, params);

      if (isSameHistoryState(nextState)) {
        return;
      }

      window.history.pushState(
        nextState,
        "",
        window.location.href
      );

    } catch (error) {
      log("warn", "Could not push browser history.", error);
    }
  }

  function navigateTo(screen, params, options) {
    params = params || {};
    options = options || {};

    var shouldPush = options.push !== false;

    var result;

    try {
      result = renderByScreen(screen, params);
    } catch (error) {
      log("error", "Navigation rendering failed.", error);
      setStatus("تعذر فتح الصفحة المطلوبة.", "error");
      return false;
    }

    function finishNavigation(success) {
      if (success === false) {
        return false;
      }

      if (shouldPush) {
        pushHistoryState(screen, params);
      }

      return true;
    }

    if (isPromiseLike(result)) {
      return Promise.resolve(result).then(
        finishNavigation,
        function (error) {
          log("error", "Navigation promise rejected.", error);
          setStatus("تعذر فتح الصفحة المطلوبة.", "error");
          return false;
        }
      );
    }

    return finishNavigation(result);
  }

  App.navigate = navigateTo;
  App.navigateTo = navigateTo;

  window.appNav = function (screen, params) {
    return navigateTo(
      screen,
      params || {},
      { push: true }
    );
  };

  // =======================================================
  // 5. Browser history restoration
  // =======================================================

  function restoreScreen(state) {
    if (
      !state ||
      typeof state !== "object" ||
      typeof state.screen !== "string"
    ) {
      navigateTo("home", {}, { push: false });
      return;
    }

    var result = navigateTo(
      state.screen,
      state,
      { push: false }
    );

    function recover(ok) {
      if (!ok && state.screen !== "home") {
        navigateTo("home", {}, { push: false });
      }
    }

    if (isPromiseLike(result)) {
      result.then(recover).catch(function (error) {
        log("warn", "History restoration failed.", error);
        recover(false);
      });

      return;
    }

    recover(result);
  }

  // =======================================================
  // 6. Navigation event protection
  // =======================================================

  function bindNavigationEvents() {
    if (navigationBound) {
      return;
    }

    if (window[EVENT_MARKER]) {
      navigationBound = true;
      return;
    }

    window.addEventListener("popstate", function (event) {
      restoreScreen(event.state);
    });

    window[EVENT_MARKER] = true;
    navigationBound = true;
  }

  // =======================================================
  // 7. Global button events
  // =======================================================

  function findNavTarget(node) {
    var element = node;

    while (element && element !== document) {
      if (element.nodeType === 1) {
        var dataNav =
          typeof element.getAttribute === "function"
            ? element.getAttribute("data-nav")
            : null;

        var dataQuery =
          typeof element.getAttribute === "function"
            ? element.getAttribute("data-query")
            : null;

        var dataAction =
          typeof element.getAttribute === "function"
            ? element.getAttribute("data-action")
            : null;

        if (dataNav) {
          var params = {};

          if (dataQuery) {
            params.query = dataQuery;
          }

          return {
            element: element,
            screen: dataNav,
            params: params
          };
        }

        if (
          dataAction === "search" ||
          dataAction === "open-search"
        ) {
          return {
            element: element,
            screen: "search",
            params: {}
          };
        }

        var id = element.id || "";

        if (
          id === "homeButton" ||
          id === "navHome" ||
          id === "topHomeBtn"
        ) {
          return {
            element: element,
            screen: "home",
            params: {}
          };
        }

        if (
          id === "navSearch" ||
          id === "topSearchBtn" ||
          id === "bottomSearchBtn" ||
          id === "searchButton" ||
          id === "openSearchBtn"
        ) {
          return {
            element: element,
            screen: "search",
            params: {}
          };
        }

        if (
          id === "navTools" ||
          id === "topToolsBtn"
        ) {
          return {
            element: element,
            screen: "tools",
            params: {}
          };
        }

        if (
          id === "navNotes" ||
          id === "topNotesBtn"
        ) {
          return {
            element: element,
            screen: "notes",
            params: {}
          };
        }

        if (
          typeof element.className === "string" &&
          /(?:^|\s)(top-search-btn|header-search-btn|search-trigger)(?:\s|$)/
            .test(element.className)
        ) {
          return {
            element: element,
            screen: "search",
            params: {}
          };
        }
      }

      element = element.parentNode;
    }

    return null;
  }

  function handleGlobalClick(event) {
    if (!event) {
      return;
    }

    if (
      typeof event.button === "number" &&
      event.button !== 0
    ) {
      return;
    }

    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    var found = findNavTarget(event.target);

    if (!found) {
      return;
    }

    if (
      found.element.tagName === "A"
    ) {
      var href = found.element.getAttribute("href");

      if (href && href !== "#" && href !== "") {
        return;
      }
    }

    if (typeof event.preventDefault === "function") {
      event.preventDefault();
    }

    navigateTo(
      found.screen,
      found.params || {},
      { push: true }
    );
  }

  function bindGlobalEvents() {
    if (eventsBound) {
      return;
    }

    if (window[GLOBAL_CLICK_MARKER]) {
      eventsBound = true;
      return;
    }

    document.addEventListener(
      "click",
      handleGlobalClick,
      false
    );

    window[GLOBAL_CLICK_MARKER] = true;
    eventsBound = true;
  }

  // =======================================================
  // 8. Dependency validation
  // =======================================================

  function validateDependencies() {
    var U = getUtils();
    var S = getState();

    if (!U) {
      throw makeError(
        "وحدة App.utils غير محملة.",
        "UTILS_NOT_AVAILABLE"
      );
    }

    if (!S) {
      throw makeError(
        "وحدة App.state غير محملة.",
        "STATE_NOT_AVAILABLE"
      );
    }

    if (
      !window.medicalDB ||
      typeof window.medicalDB.open !== "function"
    ) {
      throw makeError(
        "مدير قاعدة البيانات MedicalDB غير متاح.",
        "DATABASE_MANAGER_NOT_AVAILABLE"
      );
    }

    var requiredUtilities = [
      "setStatus",
      "dbRequest",
      "getStoreNames",
      "totalCount"
    ];

    requiredUtilities.forEach(function (name) {
      if (typeof U[name] !== "function") {
        throw makeError(
          "الدالة المطلوبة غير متاحة: " + name,
          "UTILITY_NOT_AVAILABLE"
        );
      }
    });

    if (!hasFunction("renderHome")) {
      throw makeError(
        "واجهة الصفحة الرئيسية غير متاحة.",
        "HOME_RENDERER_NOT_AVAILABLE"
      );
    }

    if (!hasFunction("renderStore")) {
      throw makeError(
        "ملف عرض المتاجر غير محمّل أو لا يوفّر App.renderStore.",
        "STORE_RENDERER_NOT_AVAILABLE"
      );
    }

    if (typeof App._renderRecordPage !== "function") {
      log(
        "warn",
        "Optional _renderRecordPage missing; renderStore fallback will be used."
      );
    }

    var optionalRenderers = [
      "renderClinicalToolsMenu",
      "renderNotes",
      "renderManageData",
      "renderSymptomChecker",
      "renderDiagnosisWizard",
      "showDiagnosisResults",
      "renderBmiCalc",
      "renderEgfrCalc",
      "renderAbgCalc",
      "renderFluidCalc",
      "renderPediatricDose",
      "renderHeartScore",
      "renderWellsScore",
      "renderGcsCalc",
      "renderCurb65Calc",
      "renderInteractionChecker",
      "showExportMenu"
    ];

    optionalRenderers.forEach(function (name) {
      if (!hasFunction(name)) {
        log("warn", "Optional renderer missing: " + name);
      }
    });

    return true;
  }

  function validateDomElements() {
    if (!getElement("mainContent")) {
      throw makeError(
        "عنصر mainContent غير موجود في الصفحة.",
        "DOM_ELEMENT_MISSING"
      );
    }

    if (!getElement("systemStatus")) {
      throw makeError(
        "عنصر systemStatus غير موجود في الصفحة.",
        "DOM_ELEMENT_MISSING"
      );
    }

    return true;
  }

  // =======================================================
  // 9. Database connection
  // =======================================================

  function closeExistingDatabase() {
    var S = getState();

    if (!S || !S.db) {
      return;
    }

    try {
      if (typeof S.db.close === "function") {
        S.db.close();
      }
    } catch (error) {
      log("warn", "Could not close previous database.", error);
    }

    S.db = null;
    S.dbReady = false;
  }

  function openDatabaseWithTimeout() {
    var timedOut = false;
    var timeoutId = null;

    var timeoutError = makeError(
      "انتهت مهلة فتح قاعدة البيانات. حاول مرة أخرى.",
      "DATABASE_OPEN_TIMEOUT"
    );

    var openPromise = Promise.resolve()
      .then(function () {
        return window.medicalDB.open();
      })
      .then(function (database) {
        if (timedOut) {
          if (
            database &&
            typeof database.close === "function"
          ) {
            try {
              database.close();
            } catch (error) {
              log("warn", "Could not close late database connection.", error);
            }
          }

          throw timeoutError;
        }

        return database;
      });

    var timeoutPromise = new Promise(function (_, reject) {
      timeoutId = window.setTimeout(function () {
        timedOut = true;
        reject(timeoutError);
      }, DB_OPEN_TIMEOUT_MS);
    });

    return Promise.race([
      openPromise,
      timeoutPromise
    ]).then(
      function (database) {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }

        return database;
      },
      function (error) {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }

        throw error;
      }
    );
  }

  async function openDatabase(generation) {
    var S = getState();

    if (
      !window.medicalDB ||
      typeof window.medicalDB.open !== "function"
    ) {
      throw makeError(
        "MedicalDB غير متاح.",
        "DATABASE_MANAGER_NOT_AVAILABLE"
      );
    }

    setStatus("جاري فتح قاعدة البيانات...", "loading");

    var database = await openDatabaseWithTimeout();

    if (generation !== startupGeneration) {
      if (
        database &&
        typeof database.close === "function"
      ) {
        try {
          database.close();
        } catch (error) {
          log("warn", "Could not close stale database.", error);
        }
      }

      throw makeError(
        "تم إلغاء التهيئة.",
        "STARTUP_CANCELLED"
      );
    }

    if (
      !database ||
      !database.objectStoreNames ||
      typeof database.transaction !== "function"
    ) {
      throw makeError(
        "اتصال قاعدة البيانات غير صالح.",
        "INVALID_DATABASE_CONNECTION"
      );
    }

    S.db = database;
    S.dbReady = true;
    S.dbError = null;

    return database;
  }

  // =======================================================
  // 10. Database health check
  // =======================================================

  async function checkDatabaseHealth() {
    var S = getState();

    if (
      !window.medicalDB ||
      typeof window.medicalDB.healthCheck !== "function"
    ) {
      log("warn", "Health check not available; continuing.");
      return null;
    }

    try {
      var report = await window.medicalDB.healthCheck();

      if (
        !report ||
        typeof report !== "object" ||
        !report.counts
      ) {
        log("warn", "Invalid health report; continuing.");
        return null;
      }

      S.counts = report;
      window._medicalCounts = report;

      if (report.healthy === false) {
        log(
          "warn",
          "Database health check reported problems.",
          report
        );

        setStatus(
          "تحذير: قاعدة البيانات فيها مشاكل، لكن التطبيق سيعمل.",
          "warning"
        );
      }

      return report;

    } catch (error) {
      log("warn", "Health check failed; continuing.", error);
      return null;
    }
  }

  // =======================================================
  // 11. Load global records + light search index
  // =======================================================

  async function loadGlobalData(database, generation) {
    var U = getUtils();
    var S = getState();

    var storeNames = U.getStoreNames();

    if (!Array.isArray(storeNames)) {
      throw makeError(
        "قائمة مخازن البيانات غير صالحة.",
        "INVALID_STORE_LIST"
      );
    }

    var globalData = [];
    var searchIndex = [];
    var globalQuestions = [];

    var yieldedCount = 0;
    var recordsCount = 0;

    for (var i = 0; i < storeNames.length; i++) {
      if (generation !== startupGeneration) {
        throw makeError(
          "تم إلغاء عملية تحميل البيانات.",
          "STARTUP_CANCELLED"
        );
      }

      var storeName = storeNames[i];

      if (
        storeName === "bookmarks" ||
        storeName === "questions"
      ) {
        continue;
      }

      if (!database.objectStoreNames.contains(storeName)) {
        log(
          "warn",
          "Store missing during global loading.",
          storeName
        );

        continue;
      }

      var records = await U.dbRequest(
        storeName,
        "readonly",
        "getAll"
      );

      if (!Array.isArray(records)) {
        throw makeError(
          "تعذر تحميل سجلات المخزن: " + storeName,
          "STORE_DATA_LOAD_FAILED"
        );
      }

      var keys = null;

      try {
        var maybeKeys = await U.dbRequest(
          storeName,
          "readonly",
          "getAllKeys"
        );

        if (
          isArray(maybeKeys) &&
          maybeKeys.length === records.length
        ) {
          keys = maybeKeys;
        }

      } catch (error) {
        log(
          "warn",
          "Could not load primary keys for store.",
          storeName
        );

        keys = null;
      }

      for (var j = 0; j < records.length; j++) {
        var record = records[j];

        var fallbackKey = keys
          ? keys[j]
          : null;

        recordsCount++;

        if (App.config.keepGlobalData !== false) {
          globalData.push({
            store: storeName,
            record: record,
            key: fallbackKey !== null && typeof fallbackKey !== "undefined"
              ? fallbackKey
              : getRecordKey(record, null)
          });
        }

        searchIndex.push(
          buildSearchCard(
            storeName,
            record,
            fallbackKey
          )
        );

        yieldedCount++;

        if (yieldedCount % GLOBAL_YIELD_EVERY === 0) {
          await yieldToUI();

          if (generation !== startupGeneration) {
            throw makeError(
              "تم إلغاء عملية تحميل البيانات.",
              "STARTUP_CANCELLED"
            );
          }
        }
      }
    }

    if (database.objectStoreNames.contains("questions")) {
      try {
        var questions = await U.dbRequest(
          "questions",
          "readonly",
          "getAll"
        );

        if (!Array.isArray(questions)) {
          throw makeError(
            "بيانات الأسئلة غير صالحة.",
            "INVALID_QUESTIONS_DATA"
          );
        }

        globalQuestions = questions;

      } catch (error) {
        log("warn", "Questions loading failed.", error);
        globalQuestions = [];
      }
    }

    if (generation !== startupGeneration) {
      throw makeError(
        "تم إلغاء عملية تحميل البيانات.",
        "STARTUP_CANCELLED"
      );
    }

    if (recordsCount > GLOBAL_LARGE_WARNING) {
      log(
        "warn",
        "Global data is large, consider search index.",
        { records: recordsCount }
      );
    }

    S.searchIndex = searchIndex;
    S.globalQuestions = globalQuestions;

    if (App.config.keepGlobalData === false) {
      S.globalData = [];

      log(
        "info",
        "Light-only mode: globalData dropped, index kept.",
        { indexSize: searchIndex.length }
      );

    } else {
      S.globalData = globalData;
    }

    return {
      records: recordsCount,
      indexSize: searchIndex.length,
      questions: globalQuestions.length
    };
  }

  // =======================================================
  // 12. Update startup interface
  // =======================================================

  function updateStartupInterface(report, loadedCount) {
    var U = getUtils();
    var S = getState();

    if (S.totalEl) {
      var total = null;

      if (report) {
        try {
          var countsObject =
            report.counts &&
            typeof report.counts === "object"
              ? report.counts
              : report;

          total = U.totalCount(countsObject);

        } catch (error) {
          log(
            "warn",
            "Could not calculate total from health report.",
            error
          );
        }
      }

      if (
        total === null ||
        typeof total === "undefined" ||
        !isFinite(Number(total))
      ) {
        total = loadedCount || 0;
      }

      S.totalEl.textContent =
        Number(total || 0).toLocaleString("en-US");
    }

    // v13.10: لم يعد يُعرض نص المرحلة الداخلي في الواجهة.
    if (S.phaseEl) {
      S.phaseEl.textContent = "";
      var phaseBarEl = S.phaseEl.parentElement;
      if (phaseBarEl) {
        phaseBarEl.hidden = true;
      }
    }
  }

  // =======================================================
  // 13. Application initialization
  // =======================================================

  async function initializeApplication(generation) {
    var S = getState();

    validateDependencies();
    validateDomElements();

    S.mainEl = getElement("mainContent");
    S.statusEl = getElement("systemStatus");
    S.totalEl = getElement("totalRecords");
    S.phaseEl = getElement("phaseLabel");

    renderLoadingState(
      "جارٍ تحميل التطبيق...",
      "يرجى الانتظار حتى اكتمال تحميل قاعدة البيانات والواجهة."
    );

    bindNavigationEvents();
    bindGlobalEvents();

    var database = await openDatabase(generation);

    if (generation !== startupGeneration) {
      throw makeError(
        "تم إلغاء التهيئة.",
        "STARTUP_CANCELLED"
      );
    }

    var report = await checkDatabaseHealth();

    setStatus(
      "جاري تحميل البيانات الطبية...",
      "loading"
    );

    var loaded = await loadGlobalData(
      database,
      generation
    );

    if (generation !== startupGeneration) {
      throw makeError(
        "تم إلغاء التهيئة.",
        "STARTUP_CANCELLED"
      );
    }

    updateStartupInterface(
      report,
      loaded.records
    );

    var initialState = null;

    if (
      window.history.state &&
      typeof window.history.state.screen === "string"
    ) {
      initialState = window.history.state;

    } else {
      initialState = {
        screen: "home"
      };

      try {
        window.history.replaceState(
          { screen: "home" },
          "",
          window.location.href
        );

      } catch (error) {
        log(
          "warn",
          "Could not update browser history.",
          error
        );
      }
    }

    var initialResult = navigateTo(
      initialState.screen,
      initialState,
      { push: false }
    );

    var initialOk = isPromiseLike(initialResult)
      ? await initialResult
      : initialResult;

    if (!initialOk) {
      if (initialState.screen !== "home") {
        var homeResult = navigateTo(
          "home",
          {},
          { push: false }
        );

        var homeOk = isPromiseLike(homeResult)
          ? await homeResult
          : homeResult;

        if (!homeOk) {
          throw makeError(
            "تعذر عرض الصفحة الرئيسية.",
            "HOME_RENDER_FAILED"
          );
        }

      } else {
        throw makeError(
          "تعذر عرض الصفحة الرئيسية.",
          "HOME_RENDER_FAILED"
        );
      }
    }

    if (generation !== startupGeneration) {
      throw makeError(
        "تم إلغاء التهيئة.",
        "STARTUP_CANCELLED"
      );
    }

    initialized = true;

    setStatus(
      "جاهز · " + loaded.questions + " سؤال",
      "success"
    );

    log(
      "info",
      "Application initialization completed.",
      {
        version: APP_VERSION,
        loadedRecords: loaded.records,
        searchIndexSize: loaded.indexSize,
        loadedQuestions: loaded.questions,
        databaseVersion: database.version,
        searchPageAvailable:
          typeof window.openSearchPage === "function"
      }
    );

    return true;
  }

  // =======================================================
  // 14. Public initialization API
  // =======================================================

  window.App.init = function () {
    if (initialized) {
      return Promise.resolve(true);
    }

    if (initPromise) {
      return initPromise;
    }

    var generation = ++startupGeneration;

    var current = Promise.resolve()
      .then(function () {
        return initializeApplication(generation);
      })
      .catch(function (error) {
        if (
          error &&
          error.code === "STARTUP_CANCELLED"
        ) {
          return false;
        }

        initialized = false;
        var state = getState();
        state.dbReady = false;
        state.dbError = error || new Error("فشلت تهيئة قاعدة البيانات");

        var message =
          error && error.message
            ? error.message
            : "خطأ غير معروف";

        if (generation === startupGeneration) {
          setStatus(
            "تعذر تشغيل التطبيق: " + message,
            "error"
          );

          renderStartupError(message);
        }

        log(
          "error",
          "Application initialization failed.",
          error
        );

        throw error;
      });

    initPromise = current;

    current.then(
      function () {
        if (initPromise === current) {
          initPromise = null;
        }
      },
      function () {
        if (initPromise === current) {
          initPromise = null;
        }
      }
    );

    return initPromise;
  };

  window.App.restart = function () {
    startupGeneration++;

    initialized = false;
    initPromise = null;

    closeExistingDatabase();

    return window.App.init();
  };

  // =======================================================
  // 15. Startup status
  // =======================================================

  window.App.getInitializationStatus = function () {
    var S = getState();

    return {
      version: APP_VERSION,
      initialized: initialized,
      initializing: !!initPromise,
      generation: startupGeneration,
      navigationBound: navigationBound,
      globalEventsBound: eventsBound,

      storeRendererAvailable:
        typeof App.renderStore === "function",

      recordRendererAvailable:
        typeof App._renderRecordPage === "function",

      searchPageAvailable:
        typeof window.openSearchPage === "function",

      searchIndexSize:
        S && isArray(S.searchIndex)
          ? S.searchIndex.length
          : 0,

      globalDataSize:
        S && isArray(S.globalData)
          ? S.globalData.length
          : 0,

      keepGlobalData:
        !!App.config.keepGlobalData
    };
  };

  // =======================================================
  // 16. DOM readiness
  // =======================================================

  function startApplication() {
    window.App.init().catch(function (error) {
      log("error", "Startup rejected.", error);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      startApplication,
      { once: true }
    );

  } else {
    startApplication();
  }

})();
