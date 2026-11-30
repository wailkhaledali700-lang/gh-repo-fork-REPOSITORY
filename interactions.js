
/* =========================================================
   MEDICAL REFERENCE
   Drug Interaction Checker
   INTERACTION CHECKER V2.0
   ---------------------------------------------------------
   - Defensive application references
   - Safe globalData access
   - Dynamic drug list rendering
   - Stable selection by drug record index
   - Arabic / English text normalization
   - Safer interaction name matching
   - Duplicate interaction suppression
   - Multiple interaction field support
   - Safe HTML escaping
   - Event listener protection
   - No inline JavaScript handlers
   - Clear distinction between no match and missing data
   - Android WebView friendly
   - No database or schema modification
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  /* =====================================================
     1. CORE REFERENCES
     ===================================================== */

  var App = window.App;
  var S = App.state || {};
  var U = App.utils || {};

  function esc(value) {
    if (typeof U.esc === "function") {
      try {
        return U.esc(String(value == null ? "" : value));
      } catch (error) {
        console.warn(
          "[InteractionChecker] Shared escaping failed:",
          error
        );
      }
    }

    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* =====================================================
     2. GENERAL HELPERS
     ===================================================== */

  function getMainElement() {
    return S.mainEl || null;
  }

  function getGlobalData() {
    if (Array.isArray(S.globalData) && S.globalData.length) return S.globalData;

    // بعض مسارات التشغيل (وخاصة Android/WebView بعد إعادة فتح التطبيق)
    // تعتمد على MedicalPackageCatalog قبل إنشاء الفهرس القديم globalData.
    var fallback = [];
    var catalog = window.MedicalPackageCatalog || {};
    ["drugs", "drugInteractions", "druginteractions"].forEach(function (key) {
      var records = catalog[key];
      if (!Array.isArray(records)) return;
      records.forEach(function (record, index) {
        fallback.push({
          store: key === "drugs" ? "drugs" : "drugInteractions",
          record: record,
          key: record && record.id || index
        });
      });
    });
    return fallback;
  }

  function getRecord(item) {
    if (!item || typeof item !== "object") {
      return null;
    }

    if (
      item.record &&
      typeof item.record === "object"
    ) {
      return item.record;
    }

    return null;
  }

  function safeString(value) {
    return String(value == null ? "" : value).trim();
  }

  function getDrugName(drug) {
    if (!drug || typeof drug !== "object") {
      return "دواء غير مسمى";
    }

    return safeString(
      drug.nameAr ||
      drug.nameEn ||
      drug.genericName ||
      drug.generic_name ||
      drug.brandName ||
      "دواء غير مسمى"
    );
  }

  /* =====================================================
     3. TEXT NORMALIZATION
     ===================================================== */

  function normalizeText(value) {
    var text = safeString(value).toLowerCase();

    if (!text) return "";

    text = text
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/ـ/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/ة/g, "ه");

    text = text.replace(
      /[^\p{L}\p{N}]+/gu,
      " "
    );

    return text
      .replace(/\s+/g, " ")
      .trim();
  }

  /*
   * Phrase matching with token boundaries.
   * Avoids matching a short drug name inside
   * an unrelated longer word.
   */

  function containsPhrase(source, phrase) {
    var normalizedSource = normalizeText(source);
    var normalizedPhrase = normalizeText(phrase);

    if (!normalizedSource || !normalizedPhrase) {
      return false;
    }

    return (
      (" " + normalizedSource + " ")
        .indexOf(" " + normalizedPhrase + " ") !== -1
    );
  }

  function aliasStartsWithTerm(aliases, term) {
    var normalizedTerm = normalizeText(term);
    if (!normalizedTerm) return false;
    return aliases.some(function (alias) {
      return alias === normalizedTerm ||
        alias.indexOf(normalizedTerm + " ") === 0;
    });
  }

  function containsDrugMention(interaction, text, alias) {
    if (containsPhrase(text, alias)) return true;
    var firstToken = normalizeText(alias).split(" ")[0] || "";
    if (firstToken.length < 5) return false;
    var entityFields = [
      "nameAr", "nameEn", "drug1", "drug2", "drugA", "drugB",
      "drug_a", "drug_b", "drug_name_1", "drug_name_2",
      "drug1Name", "drug2Name", "drug_a_name", "drug_b_name"
    ];
    var entityText = entityFields.map(function (field) {
      return safeString(interaction && interaction[field]);
    }).join(" ");
    return containsPhrase(entityText, firstToken);
  }

  /* =====================================================
     4. DRUG DATA
     ===================================================== */

  function getDrugs() {
    var data = getGlobalData();
    var drugs = [];

    data.forEach(function (item, index) {
      if (
        !item ||
        item.store !== "drugs"
      ) {
        return;
      }

      var record = getRecord(item);

      if (!record) return;

      drugs.push({
        index: index,
        record: record,
        name: getDrugName(record)
      });
    });

    return drugs;
  }

  function getInteractions() {
    var data = getGlobalData();
    var interactions = [];

    data.forEach(function (item) {
      if (
        !item ||
        item.store !== "drugInteractions"
      ) {
        return;
      }

      var record = getRecord(item);

      if (record) {
        interactions.push(record);
      }
    });

    return interactions;
  }

  /* =====================================================
     5. INTERACTION MATCHING
     ===================================================== */

  function getDrugAliases(drug) {
    if (!drug || typeof drug !== "object") {
      return [];
    }

    var fields = [
      "nameAr",
      "nameEn",
      "genericName",
      "generic_name",
      "brandName",
      "brand_name"
    ];

    var aliases = [];
    var seen = Object.create(null);

    fields.forEach(function (field) {
      var value = safeString(drug[field]);
      var normalized = normalizeText(value);

      if (
        normalized &&
        !seen[normalized]
      ) {
        seen[normalized] = true;
        aliases.push(normalized);
      }
    });

    ["brandNames", "brand_names"].forEach(function (field) {
      var values = Array.isArray(drug[field]) ? drug[field] : [];
      values.forEach(function (value) {
        var normalized = normalizeText(value);
        if (normalized && !seen[normalized]) {
          seen[normalized] = true;
          aliases.push(normalized);
        }
      });
    });

    return aliases;
  }

  function interactionText(interaction) {
    if (!interaction || typeof interaction !== "object") {
      return "";
    }

    var fields = [
      "nameAr",
      "nameEn",
      "description",
      "drug1",
      "drug2",
      "drugA",
      "drugB",
      "drug_a",
      "drug_b",
      "drug_name_1",
      "drug_name_2",
      "drug1Name",
      "drug2Name",
      "drug_a_name",
      "drug_b_name"
    ];

    var values = [];

    fields.forEach(function (field) {
      var value = interaction[field];

      if (
        typeof value === "string" ||
        typeof value === "number"
      ) {
        values.push(String(value));
      }
    });

    return values.join(" ");
  }

  function hasExplicitPair(interaction) {
    if (!interaction || typeof interaction !== "object") {
      return false;
    }

    var pairFields = [
      ["drug1", "drug2"],
      ["drugA", "drugB"],
      ["drug_a", "drug_b"],
      ["drug_name_1", "drug_name_2"],
      ["drug1Name", "drug2Name"],
      ["drug_a_name", "drug_b_name"]
    ];

    for (var i = 0; i < pairFields.length; i++) {
      var first = safeString(
        interaction[pairFields[i][0]]
      );

      var second = safeString(
        interaction[pairFields[i][1]]
      );

      if (first && second) {
        return {
          first: normalizeText(first),
          second: normalizeText(second)
        };
      }
    }

    return null;
  }

  function matchesExplicitPair(
    interaction,
    aliasesA,
    aliasesB
  ) {
    var pair = hasExplicitPair(interaction);

    if (!pair) {
      return null;
    }

    var direct =
      (aliasesA.indexOf(pair.first) !== -1 || aliasStartsWithTerm(aliasesA, pair.first)) &&
      (aliasesB.indexOf(pair.second) !== -1 || aliasStartsWithTerm(aliasesB, pair.second));

    var reverse =
      (aliasesA.indexOf(pair.second) !== -1 || aliasStartsWithTerm(aliasesA, pair.second)) &&
      (aliasesB.indexOf(pair.first) !== -1 || aliasStartsWithTerm(aliasesB, pair.first));

    return direct || reverse;
  }

  function matchesInteraction(
    interaction,
    drugA,
    drugB
  ) {
    var aliasesA = getDrugAliases(drugA);
    var aliasesB = getDrugAliases(drugB);

    if (
      aliasesA.length === 0 ||
      aliasesB.length === 0
    ) {
      return false;
    }

    /*
     * Explicit structured pair takes priority.
     */

    var explicitResult = matchesExplicitPair(
      interaction,
      aliasesA,
      aliasesB
    );

    if (explicitResult !== null) {
      return explicitResult;
    }

    /*
     * Fallback:
     * Both drug names must appear as complete
     * normalized phrases in the interaction text.
     */

    var text = interactionText(interaction);

    var foundA = aliasesA.some(function (alias) {
      return containsDrugMention(interaction, text, alias);
    });

    var foundB = aliasesB.some(function (alias) {
      return containsDrugMention(interaction, text, alias);
    });

    return foundA && foundB;
  }

  /* =====================================================
     6. RESULT RENDERING
     ===================================================== */

  function renderInteractionResult(
    resultElement,
    selectedDrugs,
    interactions
  ) {
    if (!resultElement) return;

    if (selectedDrugs.length < 2) {
      resultElement.innerHTML =
        '<div class="error-box">' +
          'اختر دواءين على الأقل لإجراء الفحص.' +
        '</div>';

      return;
    }

    if (interactions.length === 0) {
      resultElement.innerHTML =
        '<div class="error-box">' +
          'بيانات التداخلات الدوائية غير متاحة حالياً. ' +
          'لا يمكن اعتبار ذلك دليلاً على عدم وجود تداخلات.' +
        '</div>';

      return;
    }

    var found = [];
    var seen = Object.create(null);

    for (
      var i = 0;
      i < selectedDrugs.length;
      i++
    ) {
      for (
        var j = i + 1;
        j < selectedDrugs.length;
        j++
      ) {
        var drugA = selectedDrugs[i].record;
        var drugB = selectedDrugs[j].record;

        interactions.forEach(function (interaction) {
          if (
            !matchesInteraction(
              interaction,
              drugA,
              drugB
            )
          ) {
            return;
          }

          var key;

          try {
            key = JSON.stringify(interaction);
          } catch (error) {
            key = String(found.length);
          }

          if (seen[key]) return;

          seen[key] = true;

          found.push({
            interaction: interaction,
            drugA: selectedDrugs[i].name,
            drugB: selectedDrugs[j].name
          });
        });
      }
    }

    if (found.length === 0) {
      resultElement.innerHTML =
        '<div style="background:#fef3c7;' +
        'padding:15px;text-align:center;' +
        'color:#92400e;border-radius:8px;">' +

          'لم يُعثر على تداخل مطابق في السجلات المتاحة.' +

          '<p style="margin:8px 0 0;font-size:13px;">' +
            'هذه النتيجة لا تثبت عدم وجود تداخل دوائي. ' +
            'قد تكون البيانات ناقصة أو تستخدم أسماء مختلفة.' +
          '</p>' +

        '</div>';

      return;
    }

    var html =
      '<h3 style="color:#b91c1c;">' +
        'نتائج التداخلات المسجلة: ' +
        formatNumber(found.length) +
      '</h3>';

    found.forEach(function (item) {
      var interaction = item.interaction;

      var title =
        safeString(interaction.nameAr) ||
        safeString(interaction.nameEn) ||
        "تداخل دوائي مسجل";

      var description =
        safeString(interaction.description) ||
        safeString(interaction.details) ||
        safeString(interaction.effect) ||
        "لا يوجد وصف تفصيلي مسجل.";

      var severity =
        safeString(interaction.severity) ||
        safeString(interaction.level) ||
        safeString(interaction.risk) ||
        "";

      html +=
        '<div style="background:#fee2e2;' +
        'padding:12px;margin-bottom:10px;' +
        'border-radius:8px;border:1px solid #fecaca;">' +

          '<strong>' +
            esc(title) +
          '</strong>' +

          '<p style="margin:8px 0;">' +
            esc(item.drugA) +
            ' + ' +
            esc(item.drugB) +
          '</p>' +

          '<p>' +
            esc(description) +
          '</p>' +

          (
            severity
              ? '<p style="font-weight:bold;">' +
                  'مستوى الخطورة المسجل: ' +
                  esc(severity) +
                '</p>'
              : ''
          ) +

        '</div>';
    });

    html +=
      '<p class="hint" style="margin-top:12px;">' +
        'هذه أداة لمراجعة السجلات المتاحة وليست فحصاً ' +
        'شاملاً لكل التداخلات المعروفة. يجب مراجعة ' +
        'المصدر الدوائي المعتمد والسياق السريري.' +
      '</p>';

    resultElement.innerHTML = html;
  }

  function formatNumber(value) {
    var number = Number(value);

    if (!isFinite(number) || number < 0) {
      number = 0;
    }

    return Math.floor(number).toLocaleString("en-US");
  }

  /* =====================================================
     7. EVENT BINDING
     ===================================================== */

  function bindInteractionEvents(root, drugs, interactions) {
    if (!root) return;

    var button = root.querySelector("#calcI");

    if (!button) return;

    button.addEventListener(
      "click",
      function () {
        var resultElement = root.querySelector(
          "#iResult"
        );

        if (!resultElement) return;

        var checkboxes = root.querySelectorAll(
          ".dchk:checked"
        );

        var selected = [];

        Array.prototype.forEach.call(
          checkboxes,
          function (checkbox) {
            var index = Number(
              checkbox.getAttribute("data-drug-index")
            );

            if (
              !isFinite(index) ||
              index < 0 ||
              Math.floor(index) !== index
            ) {
              return;
            }

            var drug = drugs[index];

            if (drug) {
              selected.push(drug);
            }
          }
        );

        renderInteractionResult(
          resultElement,
          selected,
          interactions
        );
      }
    );

    var backButton = root.querySelector(
      "#interactionBackBtn"
    );

    if (backButton) {
      backButton.addEventListener(
        "click",
        function () {
          try {
            if (
              typeof history !== "undefined" &&
              typeof history.back === "function"
            ) {
              history.back();
            }
          } catch (error) {
            console.warn(
              "[InteractionChecker] Back navigation failed:",
              error
            );
          }
        }
      );
    }
  }

  /* =====================================================
     8. MAIN RENDERER
     ===================================================== */

  App.renderInteractionChecker = function (pushState) {
    if (pushState === undefined) {
      pushState = true;
    }

    var root = getMainElement();

    if (!root) {
      console.error(
        "[InteractionChecker] Main element unavailable."
      );

      return;
    }

    if (pushState) {
      try {
        if (
          typeof history !== "undefined" &&
          typeof history.pushState === "function"
        ) {
          history.pushState(
            { screen: "tool_interactions" },
            ""
          );
        }
      } catch (error) {
        console.warn(
          "[InteractionChecker] History update failed:",
          error
        );
      }
    }

    var drugs = getDrugs();
    var interactions = getInteractions();

    /* ---------- DRUG LIST ---------- */

    var drugHTML = "";

    if (drugs.length === 0) {
      drugHTML =
        '<p class="hint">' +
          'لا توجد أدوية متاحة في قاعدة البيانات حالياً.' +
        '</p>';

    } else {
      drugHTML = drugs.map(
        function (item, index) {
          return (
            '<label style="display:flex;' +
            'align-items:center;gap:10px;padding:8px;' +
            'border-bottom:1px solid var(--border);">' +

              '<input type="checkbox" ' +
              'class="dchk" ' +
              'data-drug-index="' + index + '">' +

              '<span>' +
                esc(item.name) +
              '</span>' +

            '</label>'
          );
        }
      ).join("");
    }

    /* ---------- PAGE HTML ---------- */

    root.innerHTML =
      '<section class="panel">' +

        '<div class="page-top">' +

          '<button type="button" ' +
          'class="back-button" ' +
          'id="interactionBackBtn">' +

            '← الأدوات' +

          '</button>' +

          '<h1>⚠️ التداخلات الدوائية</h1>' +

        '</div>' +

        '<p class="hint" style="margin-bottom:12px;">' +
          'حدد الأدوية المراد مراجعة التداخلات المسجلة بينها.' +
        '</p>' +

        '<div style="max-height:300px;overflow-y:auto;' +
        'border:1px solid var(--border);' +
        'border-radius:8px;padding:10px;background:var(--bg);">' +

          drugHTML +

        '</div>' +

        '<button type="button" ' +
        'class="secondary-button" ' +
        'id="calcI" ' +
        'style="width:100%;margin-top:15px;' +
        'background:#b91c1c;color:white;" ' +
        (drugs.length < 2 ? "disabled" : "") +
        '>' +

          '🔍 فحص التداخلات' +

        '</button>' +

        '<div id="iResult" style="margin-top:20px;"></div>' +

      '</section>';

    /* ---------- EVENTS ---------- */

    bindInteractionEvents(
      root,
      drugs,
      interactions
    );
  };

})();
