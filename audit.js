
/* =========================================================
   MEDICAL REFERENCE
   Data Integrity Audit Engine — V3.0
   ---------------------------------------------------------
   PRESERVED FROM V2:
   - Disease relationship integrity
   - Missing reference detection
   - Duplicate primary ID detection
   - Empty / invalid ID detection
   - Invalid relationship array detection
   - Duplicate relationship detection
   - Detailed audit statistics
   - Safe HTML rendering
   - Read-only database operations

   NEW IN V3:
   - Malformed record detection
   - Empty object detection
   - Missing reference occurrence counting
   - Reference ID type mismatch detection
   - Detailed issue locations
   - JSON report export
   - Copy report to clipboard
   - Safer error handling
   - Report version and execution metadata
   - No automatic repair or deletion
   - Android WebView friendly
   - No database/schema modification
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  var U = window.App.utils || {};

  var esc = typeof U.esc === "function"
    ? U.esc
    : function (value) {
        return String(value == null ? "" : value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      };

  var AUDIT_RUNNING = false;
  var REPORT_VERSION = "3.0";

  /* =======================================================
     CONFIGURATION
     ======================================================= */

  var STORE_CONFIG = [
    { name: "diseases", label: "الأمراض", icon: "🦠" },
    { name: "symptoms", label: "الأعراض", icon: "🩺" },
    { name: "tests", label: "الفحوصات", icon: "🧪" },
    { name: "drugs", label: "الأدوية", icon: "💊" },
    { name: "redFlags", label: "علامات الخطر", icon: "🚨" }
  ];

  var RELATION_CONFIG = [
    {
      field: "symptomIds",
      target: "symptoms",
      label: "أعراض مفقودة",
      icon: "🩺"
    },
    {
      field: "testIds",
      target: "tests",
      label: "فحوصات مفقودة",
      icon: "🧪"
    },
    {
      field: "drugIds",
      target: "drugs",
      label: "أدوية مفقودة",
      icon: "💊"
    },
    {
      field: "redFlagIds",
      target: "redFlags",
      label: "علامات خطر مفقودة",
      icon: "🚨"
    }
  ];

  /* =======================================================
     HELPERS
     ======================================================= */

  function isValidId(id) {
    return (
      id !== undefined &&
      id !== null &&
      String(id).trim() !== ""
    );
  }

  function idKey(id) {
    return typeof id + ":" + String(id);
  }

  function looseIdKey(id) {
    return String(id).trim();
  }

  function getRecordId(record) {
    if (!record || typeof record !== "object") {
      return undefined;
    }

    return record.id;
  }

  function errorMessage(error) {
    if (!error) return "خطأ غير معروف";

    return error.message
      ? String(error.message)
      : String(error);
  }

  function isPlainObject(value) {
    if (!value || typeof value !== "object") {
      return false;
    }

    if (Array.isArray(value)) {
      return false;
    }

    var proto = Object.getPrototypeOf(value);

    return proto === Object.prototype || proto === null;
  }

  function createReport() {
    return {
      reportType: "MEDICAL_DATA_INTEGRITY_AUDIT",
      reportVersion: REPORT_VERSION,

      startedAt: new Date().toISOString(),
      finishedAt: null,

      readOnly: true,

      stores: {},
      relationships: {},

      duplicateIds: {},
      invalidRecords: {},
      malformedRecords: {},

      invalidRelationshipFields: [],
      duplicateRelationships: [],

      missingReferences: {},
      missingCount: 0,
      missingOccurrences: 0,

      typeMismatches: [],

      totalRecords: 0,
      totalIssues: 0,

      issueSummary: {
        duplicateIds: 0,
        invalidIds: 0,
        malformedRecords: 0,
        missingReferences: 0,
        duplicateRelationships: 0,
        invalidRelationships: 0,
        typeMismatches: 0
      }
    };
  }

  /* =======================================================
     DATABASE READING
     ======================================================= */

  function readStore(storeName) {
    if (typeof U.dbRequest !== "function") {
      return Promise.reject(
        new Error("App.utils.dbRequest غير متاحة.")
      );
    }

    return Promise.resolve()
      .then(function () {
        return U.dbRequest(
          storeName,
          "readonly",
          "getAll"
        );
      })
      .then(function (records) {
        if (!Array.isArray(records)) {
          throw new Error(
            "النتيجة ليست مصفوفة في المخزن: " + storeName
          );
        }

        return records;
      });
  }

  function readAllAuditStores() {
    var result = {};

    return STORE_CONFIG.reduce(function (promise, config) {
      return promise.then(function () {
        return readStore(config.name).then(function (records) {
          result[config.name] = records;
        });
      });
    }, Promise.resolve()).then(function () {
      return result;
    });
  }

  /* =======================================================
     RECORD STRUCTURE AUDIT
     ======================================================= */

  function auditRecordStructures(records, storeName, report) {
    var malformed = [];

    records.forEach(function (record, index) {
      if (!isPlainObject(record)) {
        malformed.push({
          index: index,
          reason: "record_not_plain_object",
          actualType: Array.isArray(record)
            ? "array"
            : typeof record
        });

        return;
      }

      if (Object.keys(record).length === 0) {
        malformed.push({
          index: index,
          reason: "empty_record"
        });
      }
    });

    report.malformedRecords[storeName] = malformed;
  }

  /* =======================================================
     PRIMARY ID AUDIT
     ======================================================= */

  function auditPrimaryIds(records, storeName, report) {
    var seen = new Map();
    var duplicates = [];
    var invalid = [];

    records.forEach(function (record, index) {
      if (!isPlainObject(record)) {
        return;
      }

      var id = getRecordId(record);

      if (!isValidId(id)) {
        invalid.push({
          index: index,
          reason: "missing_or_empty_id"
        });

        return;
      }

      var key = idKey(id);

      if (seen.has(key)) {
        duplicates.push({
          id: id,
          firstIndex: seen.get(key),
          duplicateIndex: index
        });
      } else {
        seen.set(key, index);
      }
    });

    report.duplicateIds[storeName] = duplicates;
    report.invalidRecords[storeName] = invalid;
  }

  /* =======================================================
     BUILD REFERENCE INDEXES
     ======================================================= */

  function buildReferenceIndexes(data) {
    var indexes = {};

    STORE_CONFIG.forEach(function (config) {
      var records = data[config.name];
      var exactIndex = new Set();
      var looseIndex = new Map();

      records.forEach(function (record) {
        if (!isPlainObject(record)) return;

        var id = getRecordId(record);

        if (!isValidId(id)) return;

        exactIndex.add(idKey(id));

        var looseKey = looseIdKey(id);

        if (!looseIndex.has(looseKey)) {
          looseIndex.set(looseKey, new Set());
        }

        looseIndex.get(looseKey).add(typeof id);
      });

      indexes[config.name] = {
        exact: exactIndex,
        loose: looseIndex
      };
    });

    return indexes;
  }

  /* =======================================================
     RELATIONSHIP AUDIT
     ======================================================= */

  function auditRelationships(diseases, indexes, report) {
    RELATION_CONFIG.forEach(function (relation) {
      var missing = new Map();
      var duplicateLinks = [];
      var invalidFields = [];

      var missingOccurrences = 0;

      diseases.forEach(function (disease, diseaseIndex) {
        if (!isPlainObject(disease)) return;

        var value = disease[relation.field];

        if (value === undefined || value === null) {
          return;
        }

        if (!Array.isArray(value)) {
          invalidFields.push({
            diseaseId: disease.id,
            diseaseIndex: diseaseIndex,
            field: relation.field,
            reason: "relationship_not_array",
            valueType: typeof value
          });

          return;
        }

        var localSeen = new Set();

        value.forEach(function (id, relationIndex) {
          if (!isValidId(id)) {
            invalidFields.push({
              diseaseId: disease.id,
              diseaseIndex: diseaseIndex,
              relationIndex: relationIndex,
              field: relation.field,
              reason: "empty_reference_id"
            });

            return;
          }

          var key = idKey(id);

          if (localSeen.has(key)) {
            duplicateLinks.push({
              diseaseId: disease.id,
              diseaseIndex: diseaseIndex,
              referenceId: id,
              relationIndex: relationIndex,
              field: relation.field
            });
          } else {
            localSeen.add(key);
          }

          var targetIndex = indexes[relation.target];

          if (targetIndex.exact.has(key)) {
            return;
          }

          var looseKey = looseIdKey(id);
          var possibleTypes = targetIndex.loose.get(looseKey);

          if (possibleTypes && possibleTypes.size) {
            report.typeMismatches.push({
              diseaseId: disease.id,
              diseaseIndex: diseaseIndex,
              referenceId: id,
              referenceType: typeof id,
              targetStore: relation.target,
              expectedTypes: Array.from(possibleTypes),
              field: relation.field
            });

            return;
          }

          missingOccurrences++;

          if (!missing.has(key)) {
            missing.set(key, {
              id: id,
              idType: typeof id,
              usedBy: [],
              occurrences: 0
            });
          }

          var item = missing.get(key);

          item.occurrences++;

          item.usedBy.push({
            diseaseId: disease.id,
            diseaseIndex: diseaseIndex,
            relationIndex: relationIndex
          });
        });
      });

      var missingList = Array.from(missing.values());

      report.missingReferences[relation.target] = missingList;

      report.missingCount += missingList.length;
      report.missingOccurrences += missingOccurrences;

      report.duplicateRelationships =
        report.duplicateRelationships.concat(duplicateLinks);

      report.invalidRelationshipFields =
        report.invalidRelationshipFields.concat(invalidFields);

      report.relationships[relation.field] = {
        targetStore: relation.target,
        missingUniqueIds: missingList.length,
        missingOccurrences: missingOccurrences,
        duplicateCount: duplicateLinks.length,
        invalidCount: invalidFields.length
      };
    });
  }

  /* =======================================================
     ISSUE SUMMARY
     ======================================================= */

  function calculateIssueSummary(report) {
    var summary = report.issueSummary;

    STORE_CONFIG.forEach(function (config) {
      summary.duplicateIds +=
        report.duplicateIds[config.name].length;

      summary.invalidIds +=
        report.invalidRecords[config.name].length;

      summary.malformedRecords +=
        report.malformedRecords[config.name].length;
    });

    summary.missingReferences =
      report.missingOccurrences;

    summary.duplicateRelationships =
      report.duplicateRelationships.length;

    summary.invalidRelationships =
      report.invalidRelationshipFields.length;

    summary.typeMismatches =
      report.typeMismatches.length;

    report.totalIssues =
      summary.duplicateIds +
      summary.invalidIds +
      summary.malformedRecords +
      summary.missingReferences +
      summary.duplicateRelationships +
      summary.invalidRelationships +
      summary.typeMismatches;
  }

  /* =======================================================
     FULL AUDIT
     ======================================================= */

  function performAudit(data) {
    var report = createReport();

    STORE_CONFIG.forEach(function (config) {
      var records = data[config.name];

      report.stores[config.name] = {
        label: config.label,
        total: records.length
      };

      report.totalRecords += records.length;

      auditRecordStructures(
        records,
        config.name,
        report
      );

      auditPrimaryIds(
        records,
        config.name,
        report
      );
    });

    var indexes = buildReferenceIndexes(data);

    auditRelationships(
      data.diseases,
      indexes,
      report
    );

    calculateIssueSummary(report);

    report.finishedAt = new Date().toISOString();

    return report;
  }

  /* =======================================================
     HTML RENDERING
     ======================================================= */

  function renderSection(title, icon, items, formatter) {
    if (!items || !items.length) return "";

    var html =
      '<div class="audit-section">' +
        '<h3>' + icon + " " + esc(title) +
        ' <span>(' + items.length + ')</span></h3>' +
        '<ul class="audit-list">';

    items.forEach(function (item) {
      html += "<li>" + esc(formatter(item)) + "</li>";
    });

    html += "</ul></div>";

    return html;
  }

  function renderStatistics(report) {
    var html =
      '<div class="audit-statistics">' +

        '<div class="audit-stat-card">' +
          '<strong>' + report.totalRecords + '</strong>' +
          '<span>إجمالي السجلات</span>' +
        '</div>' +

        '<div class="audit-stat-card">' +
          '<strong>' + report.missingCount + '</strong>' +
          '<span>معرفات مراجع مفقودة</span>' +
        '</div>' +

        '<div class="audit-stat-card">' +
          '<strong>' + report.missingOccurrences + '</strong>' +
          '<span>مرات استخدام المراجع المفقودة</span>' +
        '</div>' +

        '<div class="audit-stat-card">' +
          '<strong>' + report.totalIssues + '</strong>' +
          '<span>إجمالي المشكلات</span>' +
        '</div>' +

      '</div>';

    html += '<div class="audit-store-list">';

    STORE_CONFIG.forEach(function (config) {
      var store = report.stores[config.name];

      html +=
        '<div class="audit-store-row">' +
          '<span>' + config.icon + " " +
            esc(config.label) + '</span>' +
          '<strong>' + store.total + '</strong>' +
        '</div>';
    });

    html += "</div>";

    return html;
  }

  function renderMissingReferences(report) {
    var html = "";

    RELATION_CONFIG.forEach(function (relation) {
      var items =
        report.missingReferences[relation.target] || [];

      html += renderSection(
        relation.label,
        relation.icon,
        items,
        function (item) {
          return (
            "ID: " + String(item.id) +
            " — النوع: " + item.idType +
            " — مرات الاستخدام: " + item.occurrences +
            " — الأمراض: " +
            item.usedBy.map(function (usage) {
              return String(
                usage.diseaseId !== undefined
                  ? usage.diseaseId
                  : usage.diseaseIndex
              );
            }).join("، ")
          );
        }
      );
    });

    return html;
  }

  function renderDuplicateIds(report) {
    var html = "";

    STORE_CONFIG.forEach(function (config) {
      var items = report.duplicateIds[config.name] || [];

      html += renderSection(
        "معرفات مكررة في " + config.label,
        "⚠️",
        items,
        function (item) {
          return (
            "ID: " + String(item.id) +
            " — السجل الأول: " + item.firstIndex +
            " — المكرر: " + item.duplicateIndex
          );
        }
      );
    });

    return html;
  }

  function renderInvalidRecords(report) {
    var html = "";

    STORE_CONFIG.forEach(function (config) {
      var items = report.invalidRecords[config.name] || [];

      html += renderSection(
        "سجلات بلا ID في " + config.label,
        "❗",
        items,
        function (item) {
          return "رقم السجل في القراءة: " + item.index;
        }
      );
    });

    return html;
  }

  function renderMalformedRecords(report) {
    var html = "";

    STORE_CONFIG.forEach(function (config) {
      var items = report.malformedRecords[config.name] || [];

      html += renderSection(
        "سجلات ذات بنية غير صالحة في " + config.label,
        "🧱",
        items,
        function (item) {
          return (
            "رقم السجل: " + item.index +
            " — السبب: " + item.reason +
            (item.actualType
              ? " — النوع: " + item.actualType
              : "")
          );
        }
      );
    });

    return html;
  }

  function renderInvalidRelationships(report) {
    return renderSection(
      "روابط ذات بنية غير صالحة",
      "🔍",
      report.invalidRelationshipFields,
      function (item) {
        var diseaseId =
          item.diseaseId !== undefined &&
          item.diseaseId !== null
            ? item.diseaseId
            : item.diseaseIndex;

        return (
          "المرض: " + String(diseaseId) +
          " — الحقل: " + item.field +
          " — السبب: " + item.reason
        );
      }
    );
  }

  function renderDuplicateRelationships(report) {
    return renderSection(
      "روابط مكررة داخل المرض الواحد",
      "🔁",
      report.duplicateRelationships,
      function (item) {
        return (
          "المرض: " + String(item.diseaseId) +
          " — المرجع: " + String(item.referenceId) +
          " — الموضع: " + item.relationIndex +
          " — الحقل: " + item.field
        );
      }
    );
  }

  function renderTypeMismatches(report) {
    return renderSection(
      "اختلاف أنواع المعرفات",
      "🔠",
      report.typeMismatches,
      function (item) {
        return (
          "المرض: " + String(item.diseaseId) +
          " — المرجع: " + String(item.referenceId) +
          " — نوع المرجع: " + item.referenceType +
          " — أنواع المعرفات الموجودة: " +
          item.expectedTypes.join("، ") +
          " — المخزن: " + item.targetStore
        );
      }
    );
  }

  function renderReport(report) {
    var html = "";

    html += renderStatistics(report);

    if (report.totalIssues === 0) {
      html +=
        '<div class="audit-success">' +
          '✅ اجتاز نطاق الفحص الحالي جميع الاختبارات.' +
          '<p>لم تُكتشف مشكلات ضمن الفحوصات المفعلة في هذا الإصدار.</p>' +
        '</div>';
    } else {
      html +=
        '<div class="audit-warning">' +
          '⚠️ تم اكتشاف ' + report.totalIssues +
          ' مشكلة تحتاج إلى مراجعة.' +
        '</div>';
    }

    html += renderMissingReferences(report);
    html += renderDuplicateIds(report);
    html += renderInvalidRecords(report);
    html += renderMalformedRecords(report);
    html += renderInvalidRelationships(report);
    html += renderDuplicateRelationships(report);
    html += renderTypeMismatches(report);

    html +=
      '<div class="audit-actions">' +
        '<button type="button" class="audit-action-btn" data-audit-action="export">' +
          '⬇️ تنزيل تقرير JSON' +
        '</button>' +
        '<button type="button" class="audit-action-btn" data-audit-action="copy">' +
          '📋 نسخ التقرير' +
        '</button>' +
      '</div>';

    html +=
      '<div class="audit-footer">' +
        'إصدار محرك التدقيق: V' + REPORT_VERSION +
        '<br>وقت بدء الفحص: ' + esc(report.startedAt) +
        '<br>وقت انتهاء الفحص: ' + esc(report.finishedAt) +
        '<br>وضع التشغيل: قراءة فقط — لم يتم تعديل قاعدة البيانات.' +
        '<br>هذا التقرير يفحص نطاق العلاقات المحدد، ولا يثبت اكتمال المحتوى الطبي أو صحة الأدلة العلمية.' +
      '</div>';

    return html;
  }

  /* =======================================================
     REPORT EXPORT
     ======================================================= */

  function getReportJSON(report) {
    return JSON.stringify(report, null, 2);
  }

  function downloadReport(report) {
    var json = getReportJSON(report);

    var blob = new Blob(
      [json],
      { type: "application/json;charset=utf-8" }
    );

    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");

    var date = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    link.href = url;
    link.download = "medical-audit-" + date + ".json";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function copyReport(report) {
    var json = getReportJSON(report);

    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      return navigator.clipboard.writeText(json);
    }

    var textarea = document.createElement("textarea");

    textarea.value = json;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";

    document.body.appendChild(textarea);

    textarea.select();

    var success = false;

    try {
      success = document.execCommand("copy");
    } catch (error) {
      success = false;
    }

    document.body.removeChild(textarea);

    if (!success) {
      return Promise.reject(
        new Error("تعذر نسخ التقرير تلقائياً.")
      );
    }

    return Promise.resolve();
  }

  /* =======================================================
     REPORT ACTIONS
     ======================================================= */

  function bindReportActions(resultDiv, report) {
    resultDiv.addEventListener("click", function (event) {
      var button = event.target.closest(
        "[data-audit-action]"
      );

      if (!button || !resultDiv.contains(button)) {
        return;
      }

      var action = button.getAttribute(
        "data-audit-action"
      );

      if (action === "export") {
        try {
          downloadReport(report);
        } catch (error) {
          alert(
            "تعذر إنشاء ملف التقرير: " +
            errorMessage(error)
          );
        }

        return;
      }

      if (action === "copy") {
        copyReport(report)
          .then(function () {
            button.textContent = "✅ تم نسخ التقرير";
          })
          .catch(function (error) {
            alert(
              "تعذر نسخ التقرير: " +
              errorMessage(error)
            );
          });
      }
    });
  }

  /* =======================================================
     MAIN PUBLIC FUNCTION
     ======================================================= */

  window.App.runAudit = async function () {
    var resultDiv = document.getElementById("auditResult");

    if (!resultDiv || AUDIT_RUNNING) {
      return false;
    }

    AUDIT_RUNNING = true;

    resultDiv.innerHTML =
      '<div class="audit-loading">' +
        '⏳ جاري فحص سلامة البيانات والروابط...' +
      '</div>';

    try {
      var data = await readAllAuditStores();

      var report = performAudit(data);

      window.App.lastAuditReport = report;

      resultDiv.innerHTML = renderReport(report);

      bindReportActions(resultDiv, report);

      return report;

    } catch (error) {
      resultDiv.innerHTML =
        '<div class="audit-error">' +
          'حدث خطأ أثناء الفحص: ' +
          esc(errorMessage(error)) +
        '</div>';

      return false;

    } finally {
      AUDIT_RUNNING = false;
    }
  };

  window.App.renderDataAudit = function (pushState) {
    var app = window.App;
    var state = app.state || {};
    var main = state.mainEl || document.getElementById("mainContent");
    if (!main) return false;
    state.mainEl = main;

    if (pushState !== false) {
      try { window.history.pushState({ screen: "audit" }, ""); }
      catch (error) { console.warn("[Audit] History unavailable", error); }
    }
    if (app.utils && typeof app.utils.setActiveNav === "function") {
      app.utils.setActiveNav("navTools");
    }

    var panel = document.createElement("section");
    panel.className = "panel audit-panel";
    var heading = document.createElement("div");
    heading.className = "page-top";
    var back = document.createElement("button");
    back.type = "button";
    back.className = "back-button";
    back.textContent = "رجوع";
    back.addEventListener("click", function () {
      try { window.history.back(); } catch (_) {}
    });
    var title = document.createElement("h1");
    title.textContent = "تدقيق سلامة البيانات";
    heading.appendChild(back);
    heading.appendChild(title);
    panel.appendChild(heading);

    var note = document.createElement("p");
    note.className = "hint";
    note.textContent = "يفحص وجود المراجع والروابط في البيانات المحلية للقراءة فقط؛ لا يغيّر قاعدة البيانات.";
    panel.appendChild(note);

    var run = document.createElement("button");
    run.type = "button";
    run.className = "secondary-button";
    run.textContent = "بدء التدقيق";
    panel.appendChild(run);

    var result = document.createElement("div");
    result.id = "auditResult";
    result.setAttribute("aria-live", "polite");
    panel.appendChild(result);

    main.textContent = "";
    main.appendChild(panel);
    run.addEventListener("click", function () {
      run.disabled = true;
      Promise.resolve(app.runAudit()).then(function () {
        run.disabled = false;
      }, function (error) {
        run.disabled = false;
        console.error("[Audit] Unexpected failure", error);
      });
    });
    return true;
  };

})();
