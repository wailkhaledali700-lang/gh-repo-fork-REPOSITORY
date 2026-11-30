/* =========================================================
   MEDICAL REFERENCE
   Diagnosis Wizard & Differential Diagnosis Engine
   DIAGNOSIS WIZARD V7.2.1 — REPAIR PATCH
   ---------------------------------------------------------
   - Safe question rendering
   - Arabic question normalization
   - Semantic duplicate protection
   - Demographic / symptom / emergency grouping
   - No default answers
   - Conditional pregnancy question
   - Safe answer collection
   - Emergency warning detection
   - Smoothed IDF symptom weighting
   - Differential matching score
   - Disease exclusion / prioritization rules
   - Safe result rendering
   - Non-invasive event delegation
   - Empty-data distinction
   - Safer ID and attribute handling
   - Android WebView friendly
   - No database or schema modification
   - No fabricated clinical probabilities
   - V7.2.1: hidden-answer filtering, safe history snapshots, branch-aware rules,
     duplicate disease protection, empty-choice rejection, keyboard access,
     and uninflated match scores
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

  var normalizeQuestionText =
    typeof U.normalizeQuestionText === "function"
      ? U.normalizeQuestionText
      : function (value) {
          return String(value || "")
            .trim()
            .replace(/\s+/g, " ")
            .toLowerCase();
        };

  var normalizeSymptomId =
    typeof U.normalizeSymptomId === "function"
      ? U.normalizeSymptomId
      : function (value) {
          return String(value || "")
            .trim()
            .toLowerCase();
        };

  /* =====================================================
     2. GENERAL HELPERS
     ===================================================== */

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function safeString(value) {
    return String(value == null ? "" : value);
  }

  function safeId(value) {
    return safeString(value).trim();
  }

  function normalizeId(value) {
    return safeString(normalizeSymptomId(value)).trim();
  }

  function uniqueStrings(values) {
    var seen = Object.create(null);
    var result = [];

    asArray(values).forEach(function (value) {
      var normalized = normalizeId(value);

      if (!normalized || seen[normalized]) {
        return;
      }

      seen[normalized] = true;
      result.push(normalized);
    });

    return result;
  }

  function isEmergencyQuestion(q) {
    return !!(
      q &&
      q.onYes &&
      q.onYes.emergency === true
    );
  }

  function isValidQuestion(q) {
    if (!q || typeof q !== "object") {
      return false;
    }

    if (!safeId(q.id)) {
      return false;
    }

    if (
      q.type !== "yes_no" &&
      q.type !== "single_choice" &&
      q.type !== "multi_choice"
    ) {
      return false;
    }

    /* Choice questions without usable options render an empty control. */
    if (
      (q.type === "single_choice" || q.type === "multi_choice") &&
      getValidOptions(q).length === 0
    ) {
      return false;
    }

    return true;
  }

  function cloneHistoryValue(value, ancestors, depth) {
    if (value === null || typeof value === "string" ||
        typeof value === "number" || typeof value === "boolean") {
      return value;
    }
    if (typeof value !== "object" || depth > 10) return undefined;

    ancestors = ancestors || [];
    if (ancestors.indexOf(value) !== -1) return undefined;
    var nextAncestors = ancestors.concat([value]);
    var copy = Array.isArray(value) ? [] : {};

    Object.keys(value).forEach(function (key) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") return;
      var cloned = cloneHistoryValue(value[key], nextAncestors, depth + 1);
      if (typeof cloned !== "undefined") copy[key] = cloned;
    });
    return copy;
  }

  function pushHistory(state) {
    try {
      if (
        typeof history !== "undefined" &&
        typeof history.pushState === "function"
      ) {
        var safeState = state;

        /* Keep history state structured-clone safe; question records may
           contain functions or references that cannot be cloned. */
        if (state && Array.isArray(state.answers)) {
          safeState = {};
          Object.keys(state).forEach(function (key) {
            if (key !== "answers") safeState[key] = state[key];
          });
          safeState.answers = state.answers.map(function (answer) {
            var question = cloneHistoryValue(
              answer && answer.question,
              [],
              0
            );
            return {
              question: question && typeof question === "object"
                ? question
                : { id: answer && answer.question ? safeId(answer.question.id) : "" },
              value: cloneHistoryValue(answer && answer.value, [], 0)
            };
          });
        }

        history.pushState(safeState, "");
      }
    } catch (error) {
      console.warn(
        "[DiagnosisWizard] History update failed:",
        error
      );
    }
  }

  function getMainElement() {
    if (S.mainEl) return S.mainEl;
    try {
      return document.getElementById("mainContent");
    } catch (error) {
      return null;
    }
  }

  function normalizeQuestionKey(value) {
    try {
      return safeString(
        normalizeQuestionText(value)
      ).trim();
    } catch (error) {
      return safeString(value)
        .trim()
        .toLowerCase();
    }
  }

  /* =====================================================
     3. QUESTION SIGNATURE
     ===================================================== */

  function safeSignatureValue(value, depth, ancestors) {
    if (value === null || value === undefined) return null;
    if (typeof value === "string" || typeof value === "number" ||
        typeof value === "boolean") return value;
    if (typeof value === "function") return "[function]";
    if (depth >= 5) return "[max-depth]";

    ancestors = ancestors || [];
    if (ancestors.indexOf(value) !== -1) return "[circular]";

    var nextAncestors = ancestors.concat([value]);
    if (Array.isArray(value)) {
      return value.map(function (item) {
        return safeSignatureValue(item, depth + 1, nextAncestors);
      });
    }

    if (typeof value === "object") {
      var result = {};
      Object.keys(value).sort().forEach(function (key) {
        if (typeof value[key] !== "undefined") {
          result[key] = safeSignatureValue(value[key], depth + 1, nextAncestors);
        }
      });
      return result;
    }

    return safeString(value);
  }

  function getQuestionSignature(q) {
    if (!q) return "";

    var questionText = normalizeQuestionKey(
      q.questionAr
    );

    var options = asArray(q.options).map(
      function (option) {
        if (!option || typeof option !== "object") {
          return "";
        }

        return (
          safeString(option.value) +
          ":" +
          safeString(option.labelAr)
        );
      }
    );

    function normalizeRule(rule) {
      rule = rule && typeof rule === "object" ? rule : {};
      return {
        emergency: rule.emergency === true,
        message: safeString(rule.message),
        excluded: uniqueStrings(rule.excludeDiseases).sort(),
        prioritized: uniqueStrings(rule.prioritizeDiseases).sort()
      };
    }

    return JSON.stringify({
      text: questionText,
      type: q.type,
      category: safeString(q.category),
      linkedSymptoms: uniqueStrings(q.linkedSymptoms).sort(),
      options: options,
      onYes: normalizeRule(q.onYes),
      onNo: normalizeRule(q.onNo),
      required: q.required === true,
      dependsOn: safeSignatureValue(q.dependsOn || q.conditions || null, 0, [])
    });
  }

  /* =====================================================
     4. QUESTION DEDUPLICATION
     ===================================================== */

  function uniqueQuestions(questions) {
    var seenIds = Object.create(null);
    var seenSignatures = Object.create(null);
    var result = [];

    asArray(questions).forEach(function (q) {
      if (!isValidQuestion(q)) {
        return;
      }

      var id = safeId(q.id);

      if (seenIds[id]) {
        return;
      }

      var signature = getQuestionSignature(q);

      if (
        signature &&
        seenSignatures[signature]
      ) {
        return;
      }

      seenIds[id] = true;

      if (signature) {
        seenSignatures[signature] = true;
      }

      result.push(q);
    });

    return result;
  }

  /* =====================================================
     5. QUESTION FILTERING
     ===================================================== */

  function getDiagnosisQuestions(selected) {
    selected = uniqueStrings(selected);
    var selectedSet = Object.create(null);
    selected.forEach(function (id) { selectedSet[id] = true; });
    var allQuestions = asArray(S.globalQuestions);

    var demoQuestions = allQuestions.filter(
      function (q) {
        return (
          q &&
          q.category === "demographic"
        );
      }
    );

    demoQuestions = uniqueQuestions(demoQuestions);

    var otherQuestions = allQuestions.filter(
      function (q) {
        if (!q || q.category === "demographic") {
          return false;
        }

        var linked = asArray(q.linkedSymptoms);

        if (linked.length === 0) {
          return false;
        }

        return linked.some(function (symptomId) {
          return !!selectedSet[normalizeId(symptomId)];
        });
      }
    );

    otherQuestions = uniqueQuestions(otherQuestions);

    var triageQuestions = otherQuestions.filter(
      isEmergencyQuestion
    );

    var symptomQuestions = otherQuestions.filter(
      function (q) {
        return !isEmergencyQuestion(q);
      }
    );

    return {
      demographic: demoQuestions,
      emergency: triageQuestions,
      symptoms: symptomQuestions
    };
  }

  /* =====================================================
     6. QUESTION OPTION VALIDATION
     ===================================================== */

  function getValidOptions(q) {
    var result = [];

    asArray(q && q.options).forEach(
      function (option) {
        if (
          !option ||
          typeof option !== "object"
        ) {
          return;
        }

        if (
          option.value === null ||
          option.value === undefined ||
          safeString(option.value) === ""
        ) {
          return;
        }

        result.push(option);
      }
    );

    return result;
  }

  /* =====================================================
     7. SAFE QUESTION HTML RENDERER
     ===================================================== */

  App.renderQuestionHTML = function (q) {
    if (!isValidQuestion(q)) {
      return "";
    }

    var id = safeId(q.id);
    var html = "";
    var escapedId = esc(id);
    var inputName = esc("q-" + id);

    html +=
      '<div id="question-' +
      escapedId +
      '" class="diagnosis-question" ' +
      'style="margin-bottom:15px;">';

    html +=
      '<label class="diagnosis-question-label" ' +
      'style="display:block;font-size:13px;' +
      'font-weight:bold;margin-bottom:6px;' +
      'color:var(--text);">' +
      esc(q.questionAr || "سؤال سريري") +
      '</label>';

    /* ---------- YES / NO ---------- */

    if (q.type === "yes_no") {
      html +=
        '<div style="display:flex;gap:10px;">';

      html +=
        '<label style="flex:1;display:flex;' +
        'align-items:center;justify-content:center;' +
        'gap:8px;padding:10px;background:var(--card);' +
        'color:var(--text);border:1px solid var(--border);' +
        'border-radius:8px;cursor:pointer;font-size:13px;">' +
        '<input type="radio" name="' +
        inputName +
        '" value="yes"> نعم</label>';

      html +=
        '<label style="flex:1;display:flex;' +
        'align-items:center;justify-content:center;' +
        'gap:8px;padding:10px;background:var(--card);' +
        'color:var(--text);border:1px solid var(--border);' +
        'border-radius:8px;cursor:pointer;font-size:13px;">' +
        '<input type="radio" name="' +
        inputName +
        '" value="no"> لا</label>';

      html += '</div>';
    }

    /* ---------- SINGLE CHOICE ---------- */

    else if (q.type === "single_choice") {
      html +=
        '<select id="q-' +
        escapedId +
        '" name="' +
        inputName +
        '" class="search-input" ' +
        'style="width:100%;max-width:100%;background:var(--card);color:var(--text);">';

      html +=
        '<option value="">-- اختر --</option>';

      getValidOptions(q).forEach(
        function (option) {
          var value = safeString(option.value);

          html +=
            '<option value="' +
            esc(value) +
            '">' +
            esc(option.labelAr || value) +
            '</option>';
        }
      );

      html += '</select>';
    }

    /* ---------- MULTI CHOICE ---------- */

    else if (q.type === "multi_choice") {
      getValidOptions(q).forEach(
        function (option) {
          var value = safeString(option.value);

          html +=
            '<label style="display:flex;gap:10px;' +
            'align-items:center;padding:6px;font-size:13px;color:var(--text);">' +
            '<input type="checkbox" name="' +
            inputName +
            '" value="' +
            esc(value) +
            '"> ' +
            esc(option.labelAr || value) +
            '</label>';
        }
      );
    }

    html += '</div>';

    return html;
  };

  /* =====================================================
     8. CONDITIONAL DEMOGRAPHIC QUESTIONS
     ===================================================== */

  function clearQuestionInputs(container) {
    if (!container) return;

    var inputs = container.getElementsByTagName("input");

    for (var i = 0; i < inputs.length; i++) {
      if (
        inputs[i].type === "radio" ||
        inputs[i].type === "checkbox"
      ) {
        inputs[i].checked = false;
      }
    }

    var selects = container.getElementsByTagName("select");

    for (var j = 0; j < selects.length; j++) {
      selects[j].value = "";
    }
  }

  function setupPregnancyQuestion(root) {
    if (!root) return;

    var genderSelect =
      root.querySelector("#q-q-demo-gender") ||
      root.querySelector("#q-demo-gender");

    var pregnancyDiv =
      root.querySelector("#question-q-demo-preg") ||
      root.querySelector("#question-demo-preg");

    if (!genderSelect || !pregnancyDiv) {
      return;
    }

    function updatePregnancyVisibility() {
      var isFemale =
        genderSelect.value === "female";

      pregnancyDiv.style.display =
        isFemale ? "block" : "none";

      if (!isFemale) {
        clearQuestionInputs(pregnancyDiv);
      }
    }

    updatePregnancyVisibility();

    genderSelect.addEventListener(
      "change",
      updatePregnancyVisibility
    );
  }

  /* =====================================================
     9. ANSWER COLLECTION
     ===================================================== */

  function getNamedElements(root, name) {
    var result = [];

    if (!root || !name) {
      return result;
    }

    try {
      if (typeof root.querySelectorAll === "function") {
        var elements = root.querySelectorAll("[name]");

        for (var i = 0; i < elements.length; i++) {
          if (elements[i] && elements[i].name === name) {
            result.push(elements[i]);
          }
        }

        return result;
      }

      if (typeof root.getElementsByTagName === "function") {
        var all = root.getElementsByTagName("*");

        for (var j = 0; j < all.length; j++) {
          if (all[j] && all[j].name === name) {
            result.push(all[j]);
          }
        }
      }
    } catch (error) {
      console.warn(
        "[DiagnosisWizard] Could not collect named inputs:",
        error
      );
    }

    return result;
  }

  function isVisibleWithinRoot(element, root) {
    var current = element;

    while (current) {
      if (current.hidden === true) return false;

      if (current.style && current.style.display === "none") {
        return false;
      }

      try {
        var view =
          (current.ownerDocument && current.ownerDocument.defaultView) ||
          (root && root.ownerDocument && root.ownerDocument.defaultView) ||
          window;
        if (view && typeof view.getComputedStyle === "function") {
          var computed = view.getComputedStyle(current);
          if (
            computed &&
            (computed.display === "none" || computed.visibility === "hidden" ||
             computed.visibility === "collapse")
          ) {
            return false;
          }
        }
      } catch (error) {
        /* Inline/hidden checks above remain available in restricted WebViews. */
      }

      if (current === root) return true;
      current = current.parentNode;
    }

    return false;
  }

  function collectAnswers(root, questions) {
    var answers = [];

    if (!root) {
      return answers;
    }

    asArray(questions).forEach(function (q) {
      if (!isValidQuestion(q)) {
        return;
      }

      var id = safeId(q.id);
      var name = "q-" + id;
      var value = null;

      /* ---------- YES / NO ---------- */

      if (q.type === "yes_no") {
        var radios = getNamedElements(root, name);

        for (var i = 0; i < radios.length; i++) {
          if (radios[i].checked && isVisibleWithinRoot(radios[i], root)) {
            value = radios[i].value;
            break;
          }
        }
      }

      /* ---------- SINGLE CHOICE ---------- */

      else if (q.type === "single_choice") {
        var selects = getNamedElements(root, name);

        for (var j = 0; j < selects.length; j++) {
          if (
            selects[j].tagName &&
            selects[j].tagName.toLowerCase() === "select" &&
            selects[j].value !== "" &&
            isVisibleWithinRoot(selects[j], root)
          ) {
            value = selects[j].value;
            break;
          }
        }
      }

      /* ---------- MULTI CHOICE ---------- */

      else if (q.type === "multi_choice") {
        var checkboxes = getNamedElements(root, name);
        var checkedValues = [];

        for (
          var k = 0;
          k < checkboxes.length;
          k++
        ) {
          if (checkboxes[k].checked && isVisibleWithinRoot(checkboxes[k], root)) {
            checkedValues.push(
              checkboxes[k].value
            );
          }
        }

        if (checkedValues.length > 0) {
          value = checkedValues;
        }
      }

      if (value !== null) {
        answers.push({
          question: q,
          value: value
        });
      }
    });

    return answers;
  }

  /* =====================================================
     10. EVENT DELEGATION
     ===================================================== */

  function setupWizardEvents(root) {
    if (!root) return;

    if (root._diagnosisEventsAttached) {
      return;
    }

    root._diagnosisEventsAttached = true;

    function handleDiagnosisAction(event) {
      var target = event.target;

      if (!target) return;

      var element = target;

      while (
        element &&
        element !== root &&
        element.getAttribute
      ) {
        var action = element.getAttribute(
          "data-diagnosis-action"
        );

        if (action === "back") {
          if (
            typeof history !== "undefined" &&
            typeof history.back === "function" &&
            history.length > 1
          ) {
            history.back();
          } else if (typeof App.renderSymptomChecker === "function") {
            App.renderSymptomChecker(false);
          } else if (typeof App.renderHome === "function") {
            App.renderHome(false);
          }

          return;
        }

        if (action === "submit") {
          var context = root._diagnosisContext;

          if (
            context &&
            typeof App.showDiagnosisResults === "function"
          ) {
            var answers = collectAnswers(
              root,
              context.questions
            );

            App.showDiagnosisResults(
              context.selected,
              answers
            );
          }

          return;
        }

        if (action === "open-disease") {
          var diseaseId = element.getAttribute(
            "data-diagnosis-disease"
          );

          if (
            diseaseId &&
            typeof window._openLinkedRecord === "function"
          ) {
            window._openLinkedRecord(
              "diseases",
              diseaseId
            );
          } else {
            console.warn(
              "[DiagnosisWizard] Disease navigation unavailable."
            );
          }

          return;
        }

        element = element.parentNode;
      }
    }

    root.addEventListener("click", handleDiagnosisAction);
    root.addEventListener("keydown", function (event) {
      if (!event || (event.key !== "Enter" && event.key !== " ")) return;
      var target = event.target;
      var card = target;
      while (card && card !== root && card.getAttribute) {
        if (card.getAttribute("data-diagnosis-action") === "open-disease") {
          if (typeof event.preventDefault === "function") event.preventDefault();
          handleDiagnosisAction(event);
          return;
        }
        card = card.parentNode;
      }
    });
  }

  /* =====================================================
     11. DIAGNOSIS WIZARD RENDERER
     ===================================================== */

  App.renderDiagnosisWizard = function (
    selected,
    pushState
  ) {
    if (pushState === undefined) {
      pushState = true;
    }

    var root = getMainElement();

    if (!root) {
      console.error(
        "[DiagnosisWizard] Main element is unavailable."
      );
      return;
    }

    selected = uniqueStrings(selected);

    if (pushState) {
      pushHistory({
        screen: "diagnosis",
        symptoms: selected
      });
    }

    var groups = getDiagnosisQuestions(selected);

    var triageQs = groups.emergency;
    var demoQs = groups.demographic;
    var symQs = groups.symptoms;

    var allQuestions = uniqueQuestions(
      triageQs
        .concat(demoQs)
        .concat(symQs)
    );

    var html =
      '<section class="panel diagnosis-panel">';

    html +=
      '<div class="page-top">' +
      '<button type="button" class="back-button" ' +
      'data-diagnosis-action="back">← الأعراض</button>' +
      '<h1>🩺 أسئلة التشخيص</h1>' +
      '</div>';

    html +=
      '<p class="hint" style="margin-bottom:15px;">' +
      'أجب عن الأسئلة التالية بحسب المعلومات المتاحة. ' +
      'يمكنك ترك السؤال دون إجابة إذا لم تكن متأكداً.' +
      '</p>';

    /* ---------- EMERGENCY QUESTIONS ---------- */

    if (triageQs.length > 0) {
      html +=
        '<div class="diagnosis-emergency-group" ' +
        'style="background:rgba(220,38,38,0.10);border:1px solid rgba(248,113,113,0.45);' +
        'border-radius:12px;padding:15px;margin-bottom:15px;">';

      html +=
        '<h3 style="color:#f87171;margin-bottom:10px;' +
        'font-size:15px;">🚨 أسئلة الطوارئ</h3>';

      triageQs.forEach(function (q) {
        html += App.renderQuestionHTML(q);
      });

      html += '</div>';
    }

    /* ---------- DEMOGRAPHIC QUESTIONS ---------- */

    if (demoQs.length > 0) {
      html +=
        '<div class="diagnosis-demographic-group" ' +
        'style="background:rgba(37,99,235,0.10);border:1px solid rgba(96,165,250,0.45);' +
        'border-radius:12px;padding:15px;margin-bottom:15px;">';

      html +=
        '<h3 style="color:#60a5fa;margin-bottom:10px;' +
        'font-size:15px;">👤 التاريخ المرضي والبيانات الأساسية</h3>';

      demoQs.forEach(function (q) {
        html += App.renderQuestionHTML(q);
      });

      html += '</div>';
    }

    /* ---------- SYMPTOM QUESTIONS ---------- */

    if (symQs.length > 0) {
      html +=
        '<div class="diagnosis-symptom-group" ' +
        'style="background:rgba(124,58,237,0.10);border:1px solid rgba(167,139,250,0.45);' +
        'border-radius:12px;padding:15px;margin-bottom:15px;">';

      html +=
        '<h3 style="color:#a78bfa;margin-bottom:10px;' +
        'font-size:15px;">🔍 أسئلة تفصيلية</h3>';

      symQs.forEach(function (q) {
        html += App.renderQuestionHTML(q);
      });

      html += '</div>';
    }

    /* ---------- NO QUESTIONS ---------- */

    if (allQuestions.length === 0) {
      html +=
        '<div class="error-box">' +
        'لا توجد أسئلة مطابقة للأعراض المختارة. ' +
        'تحقق من استيراد حزمة الأسئلة وربطها بالأعراض.' +
        '</div>';
    }

    html +=
      '<button type="button" class="secondary-button" ' +
      'data-diagnosis-action="submit" ' +
      'style="width:100%;background:#6d28d9;color:white;' +
      'border:0;padding:15px;font-size:16px;font-weight:bold;">' +
      '🎯 عرض النتائج التفريقية</button>';

    html += '</section>';

    root.innerHTML = html;

    /* ---------- LEGACY COMPATIBILITY ---------- */

    window._allDiagnosisQuestions = allQuestions;

    /* ---------- EVENT CONTEXT ---------- */

    root._diagnosisContext = {
      selected: selected.slice(),
      questions: allQuestions
    };

    setupWizardEvents(root);

    /* ---------- CONDITIONAL QUESTIONS ---------- */

    setupPregnancyQuestion(root);
  };

  /* =====================================================
     12. DISEASE DATA ACCESS
     ===================================================== */

  function getDiseaseRecords() {
    var data = asArray(S.globalData);
    var result = [];
    var seenIds = Object.create(null);

    data.forEach(function (item) {
      if (
        !item ||
        item.store !== "diseases" ||
        !item.record ||
        typeof item.record !== "object"
      ) {
        return;
      }

      var id = normalizeId(item.record.id);
      if (id && seenIds[id]) return;
      if (id) seenIds[id] = true;
      result.push(item.record);
    });

    return result;
  }

  function getDiseaseSymptoms(disease) {
    return uniqueStrings(
      disease &&
      Array.isArray(disease.symptomIds)
        ? disease.symptomIds
        : []
    );
  }

  /* =====================================================
     13. ANSWER RULES
     ===================================================== */

  function getYesAnswers(answers) {
    return asArray(answers).filter(
      function (answer) {
        return (
          answer &&
          answer.value === "yes" &&
          answer.question &&
          typeof answer.question === "object"
        );
      }
    );
  }

  function getRuleAnswers(answers) {
    return asArray(answers).filter(function (answer) {
      return !!(
        answer && answer.question &&
        typeof answer.question === "object" &&
        (answer.value === "yes" || answer.value === "no")
      );
    });
  }

  function getAnswerRule(answer) {
    if (!answer || !answer.question) return {};
    var rule = answer.value === "no"
      ? answer.question.onNo
      : answer.question.onYes;
    return rule && typeof rule === "object" ? rule : {};
  }

  function containsNormalizedId(values, id) {
    var target = normalizeId(id);

    if (!target) return false;

    return asArray(values).some(
      function (value) {
        return normalizeId(value) === target;
      }
    );
  }

  function isDiseaseExcluded(diseaseId, yesAnswers) {
    return yesAnswers.some(
      function (answer) {
        var rule = getAnswerRule(answer);
        return containsNormalizedId(rule.excludeDiseases, diseaseId);
      }
    );
  }

  function isDiseasePrioritized(diseaseId, yesAnswers) {
    return yesAnswers.some(
      function (answer) {
        var rule = getAnswerRule(answer);
        return containsNormalizedId(rule.prioritizeDiseases, diseaseId);
      }
    );
  }

  /* =====================================================
     14. EMERGENCY MESSAGE EXTRACTION
     ===================================================== */

  function getEmergencyMessages(answers) {
    var messages = [];
    var seen = Object.create(null);

    getYesAnswers(answers).forEach(
      function (answer) {
        var onYes = answer.question.onYes || {};

        if (onYes.emergency !== true) {
          return;
        }

        var message = safeString(
          onYes.message ||
          "تم تسجيل علامة تستدعي التقييم الإسعافي."
        ).trim();

        if (!message || seen[message]) {
          return;
        }

        seen[message] = true;
        messages.push(message);
      }
    );

    return messages;
  }

  /* =====================================================
     15. SYMPTOM FREQUENCY
     ===================================================== */

  function calculateSymptomFrequency(diseases) {
    var frequency = Object.create(null);

    diseases.forEach(function (disease) {
      var symptoms = getDiseaseSymptoms(disease);

      symptoms.forEach(function (symptomId) {
        frequency[symptomId] =
          (frequency[symptomId] || 0) + 1;
      });
    });

    return frequency;
  }

  /* =====================================================
     16. SMOOTHED IDF WEIGHTS
     ===================================================== */

  function calculateSymptomWeights(
    selectedSymptoms,
    frequency,
    totalDiseases
  ) {
    var weights = Object.create(null);
    var totalWeight = 0;

    selectedSymptoms.forEach(function (symptomId) {
      var freq = frequency[symptomId] || 0;

      var weight =
        Math.log(
          (totalDiseases + 1) /
          (freq + 1)
        ) + 1;

      weights[symptomId] = weight;
      totalWeight += weight;
    });

    return {
      weights: weights,
      totalWeight: totalWeight
    };
  }

  /* =====================================================
     17. DISEASE MATCH SCORE
     ===================================================== */

  function calculateDiseaseScore(
    diseaseSymptoms,
    selectedSymptoms,
    weights,
    totalUserWeight
  ) {
    if (
      diseaseSymptoms.length === 0 ||
      selectedSymptoms.length === 0 ||
      totalUserWeight <= 0
    ) {
      return {
        score: 0,
        matched: []
      };
    }

    var selectedSet = Object.create(null);

    selectedSymptoms.forEach(function (symptom) {
      selectedSet[symptom] = true;
    });

    var matched = diseaseSymptoms.filter(
      function (symptom) {
        return !!selectedSet[symptom];
      }
    );

    if (matched.length === 0) {
      return {
        score: 0,
        matched: []
      };
    }

    var matchWeight = 0;

    matched.forEach(function (symptom) {
      matchWeight += weights[symptom] || 0;
    });

    var userCoverage =
      matchWeight / totalUserWeight;

    var diseaseCoverage =
      matched.length / diseaseSymptoms.length;

    var score = Math.round(
      (userCoverage * 70) +
      (diseaseCoverage * 30)
    );

    score = Math.min(
      100,
      Math.max(0, score)
    );

    return {
      score: score,
      matched: matched
    };
  }

  /* =====================================================
     18. DIFFERENTIAL DIAGNOSIS ENGINE
     ===================================================== */

  function calculateDifferentialDiagnosis(
    selectedSymptoms,
    answers
  ) {
    var diseases = getDiseaseRecords();
    var selected = uniqueStrings(selectedSymptoms);
    var ruleAnswers = getRuleAnswers(answers);

    if (
      diseases.length === 0 ||
      selected.length === 0
    ) {
      return [];
    }

    var frequency =
      calculateSymptomFrequency(diseases);

    var weightData =
      calculateSymptomWeights(
        selected,
        frequency,
        diseases.length
      );

    var scored = [];

    diseases.forEach(function (disease) {
      if (
        !disease ||
        !safeId(disease.id)
      ) {
        return;
      }

      var diseaseSymptoms =
        getDiseaseSymptoms(disease);

      if (diseaseSymptoms.length === 0) {
        return;
      }

      var result = calculateDiseaseScore(
        diseaseSymptoms,
        selected,
        weightData.weights,
        weightData.totalWeight
      );

      if (result.matched.length === 0) {
        return;
      }

      var diseaseId = safeString(disease.id);

      if (
        isDiseaseExcluded(
          diseaseId,
          ruleAnswers
        )
      ) {
        return;
      }

      var prioritized = isDiseasePrioritized(
        diseaseId,
        ruleAnswers
      );

      /* Priority rules affect ordering, never inflate the symptom-match score. */
      var score = result.score;

      scored.push({
        d: disease,
        sc: score,
        matchedSymptoms: result.matched,
        prioritized: prioritized
      });
    });

    scored.sort(function (a, b) {
      if (a.prioritized !== b.prioritized) {
        return a.prioritized ? -1 : 1;
      }

      if (b.sc !== a.sc) {
        return b.sc - a.sc;
      }

      return safeString(
        a.d.nameAr ||
        a.d.name ||
        a.d.id
      ).localeCompare(
        safeString(
          b.d.nameAr ||
          b.d.name ||
          b.d.id
        ),
        "ar"
      );
    });

    return scored;
  }

  /* =====================================================
     19. MATCH SCORE LABEL
     ===================================================== */

  function getScoreLabel(score) {
    if (score >= 60) {
      return {
        text: "تطابق مرتفع",
        color: "#f87171"
      };
    }

    if (score >= 30) {
      return {
        text: "تطابق متوسط",
        color: "#fbbf24"
      };
    }

    return {
      text: "تطابق محدود",
      color: "#94a3b8"
    };
  }

  /* =====================================================
     20. EMERGENCY HTML
     ===================================================== */

  function renderEmergencyMessages(messages) {
    if (!messages || messages.length === 0) {
      return "";
    }

    var html =
      '<div class="diagnosis-emergency-alert" ' +
      'style="background:rgba(220,38,38,0.14);border:1px solid rgba(248,113,113,0.6);' +
      'border-radius:12px;padding:15px;margin-bottom:15px;">';

    html +=
      '<h3 style="color:#f87171;font-size:16px;' +
      'margin-bottom:8px;">🚨 تحذير طوارئ</h3>';

    messages.forEach(function (message) {
      html +=
        '<p style="color:var(--text);margin:5px 0;' +
        'font-size:13px;">' +
        esc(message) +
        '</p>';
    });

    html +=
      '<p style="color:#f87171;font-weight:bold;' +
      'margin-top:10px;font-size:14px;">' +
      '⚠️ اطلب التقييم الطبي الإسعافي فوراً.' +
      '</p>';

    html += '</div>';

    return html;
  }

  /* =====================================================
     21. DISEASE RESULT CARD
     ===================================================== */

  function renderDiseaseResult(item, index) {
    var disease = item.d;
    var score = item.sc;
    var label = getScoreLabel(score);

    var diseaseId = safeString(disease.id);

    var name = safeString(
      disease.nameAr ||
      disease.name ||
      disease.genericName ||
      diseaseId
    );

    var definition = safeString(
      disease.definition || ""
    );

    var html =
      '<div class="diagnosis-result-card" ' +
      'data-diagnosis-action="open-disease" ' +
      'role="button" tabindex="0" ' +
      'aria-label="فتح تفاصيل المرض" ' +
      'data-diagnosis-disease="' +
      esc(diseaseId) +
      '" ' +
      'style="background:var(--card);' +
      'border:1px solid var(--border);' +
      'border-right:5px solid ' +
      label.color +
      ';border-radius:8px;padding:12px;' +
      'margin-bottom:10px;cursor:pointer;">';

    html +=
      '<div style="display:flex;justify-content:space-between;' +
      'align-items:center;gap:8px;margin-bottom:5px;">';

    html +=
      '<strong style="font-size:15px;color:' +
      label.color +
      ';">' +
      (index + 1) +
      '. ' +
      esc(name) +
      '</strong>';

    html +=
      '<span style="background:' +
      label.color +
      ';color:#0f172a;font-size:12px;padding:2px 8px;' +
      'border-radius:10px;font-weight:bold;">' +
      score +
      '%</span>';

    html += '</div>';

    html +=
      '<small style="color:' +
      label.color +
      ';font-weight:bold;font-size:11px;">' +
      label.text +
      '</small>';

    if (definition) {
      html +=
        '<p style="font-size:12px;color:var(--muted);' +
        'margin-top:5px;line-height:1.6;">' +
        esc(definition) +
        '</p>';
    }

    html += '</div>';

    return html;
  }

  /* =====================================================
     22. RESULTS RENDERER
     ===================================================== */

  App.showDiagnosisResults = function (
    selected,
    answers,
    pushState
  ) {
    if (pushState === undefined) {
      pushState = true;
    }

    var root = getMainElement();

    if (!root) {
      console.error(
        "[DiagnosisWizard] Main element is unavailable."
      );
      return;
    }

    selected = uniqueStrings(selected);
    answers = asArray(answers);

    if (pushState) {
      pushHistory({
        screen: "results",
        symptoms: selected,
        answers: answers
      });
    }

    /* ---------- EMERGENCY ---------- */

    var emergencyMessages =
      getEmergencyMessages(answers);

    /* ---------- DISEASE DATA ---------- */

    var diseaseRecords = getDiseaseRecords();

    /* ---------- DIFFERENTIAL ---------- */

    var scored = calculateDifferentialDiagnosis(
      selected,
      answers
    );

    /* ---------- HTML ---------- */

    var html =
      '<section class="panel diagnosis-results-panel">';

    html +=
      '<div class="page-top">' +
      '<button type="button" class="back-button" ' +
      'data-diagnosis-action="back">← الأسئلة</button>' +
      '<h1>📋 التشخيص التفريقي الاسترشادي</h1>' +
      '</div>';

    html += renderEmergencyMessages(
      emergencyMessages
    );

    /* ---------- NO SELECTED SYMPTOMS ---------- */

    if (selected.length === 0) {
      html +=
        '<div class="error-box">' +
        'لم يتم تحديد أعراض لإجراء المطابقة.' +
        '</div>';
    }

    /* ---------- EMPTY DATABASE ---------- */

    else if (diseaseRecords.length === 0) {
      html +=
        '<div class="error-box">' +
        'لا توجد سجلات أمراض محملة حالياً. ' +
        'تحقق من تحميل حزمة الأمراض إلى قاعدة البيانات المحلية.' +
        '</div>';
    }

    /* ---------- NO MATCHES ---------- */

    else if (scored.length === 0) {
      html +=
        '<div class="error-box">' +
        'لم يتم العثور على أمراض مرتبطة بالأعراض المختارة ' +
        'ضمن البيانات المتاحة. هذا لا ينفي وجود مرض.' +
        '</div>';
    }

    /* ---------- RESULTS ---------- */

    else {
      html +=
        '<p class="hint" style="margin-bottom:15px;">' +
        'النتائج مرتبة حسب درجة تطابق الأعراض المسجلة ' +
        'والقواعد المرتبطة بالإجابات.' +
        '</p>';

      html +=
        '<div class="diagnosis-score-notice" ' +
        'style="background:var(--bg);' +
        'border:1px solid var(--border);' +
        'border-radius:8px;padding:10px;' +
        'margin-bottom:15px;font-size:12px;' +
        'color:var(--muted);line-height:1.6;">' +
        'ملاحظة: النسبة المعروضة درجة مطابقة حسابية ' +
        'للأعراض المسجلة، وليست احتمالاً تشخيصياً ' +
        'سريرياً أو بديلاً عن تقييم الطبيب.' +
        '</div>';

      scored.slice(0, 15).forEach(
        function (item, index) {
          html += renderDiseaseResult(
            item,
            index
          );
        }
      );
    }

    /* ---------- IMPORTANT LIMITATION ---------- */

    html +=
      '<div class="hint" style="margin-top:15px;' +
      'font-size:12px;">' +
      'عدم ظهور مرض في النتائج لا يستبعده، ' +
      'وعدم ظهور علامة خطر في الإجابات لا يضمن سلامة الحالة. ' +
      'يجب تقييم الحالة سريرياً والاستعانة بالفحوصات المناسبة.' +
      '</div>';

    html += '</section>';

    root.innerHTML = html;

    /* ---------- EVENT DELEGATION ---------- */

    setupWizardEvents(root);
  };

})();
