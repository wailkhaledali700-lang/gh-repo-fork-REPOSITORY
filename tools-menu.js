/* Medical Reference — Tools Menu V3.4 (v13.10)
   Replacement for js/app/tools-menu.js. No database writes.
   v13.10: أُضيفت أيقونات لكل أداة + تجميع في أقسام (الحاسبات / المكتبة / البيانات)
   بدل شبكة أزرار نصية مسطّحة. */
window.App = window.App || {};
(function () {
  "use strict";
  var App = window.App;

  // [id, title, fn, arg?, icon, accent]
  var groups = [
    {
      title: "الحاسبات الطبية",
      items: [
        ["btnBmi", "BMI — كتلة الجسم", "renderBmiCalc", null, "⚖️", "card-tests"],
        ["btnEgfr", "eGFR — وظائف الكلى", "renderEgfrCalc", null, "🧪", "card-tests"],
        ["btnGcs", "GCS — مقياس الوعي", "renderGcsCalc", null, "🧠", "card-tests"],
        ["btnHeart", "HEART — الخطورة القلبية", "renderHeartScore", null, "❤️", "card-tests"],
        ["btnCurb", "CURB-65 — الالتهاب الرئوي", "renderCurb65Calc", null, "🫁", "card-tests"],
        ["btnWells", "Wells — الجلطات", "renderWellsScore", null, "🩸", "card-tests"],
        ["btnAbg", "ABG — غازات الدم", "renderAbgCalc", null, "🫧", "card-tests"],
        ["btnFluid", "السوائل — حساب التعويض", "renderFluidCalc", null, "💧", "card-tests"],
        ["btnPed", "جرعات الأطفال", "renderPediatricDose", null, "👶", "card-tests"]
      ]
    },
    {
      title: "المكتبة السريرية",
      items: [
        ["btnSymptom", "فاحص الأعراض", "renderSymptomChecker", null, "🩺", "card-symptoms"],
        ["btnInteraction", "التداخلات الدوائية", "renderInteractionChecker", null, "💊", "card-drugs"],
        ["btnEmergency", "علامات الخطر والطوارئ", "renderStore", "redFlags", "🚨", "card-diseases"],
        ["btnProcedures", "الإجراءات الطبية", "renderStore", "procedures", "🩹", "card-more"],
        ["btnViewSymptoms", "إدارة الأعراض", "renderStore", "symptoms", "📋", "card-symptoms"]
      ]
    },
    {
      title: "البيانات والصيانة",
      items: [
        ["btnManageData", "إدارة البيانات — استيراد وتصدير", "renderManageData", null, "💾", "card-more"],
        ["btnDataAudit", "تدقيق سلامة البيانات — قراءة فقط", "renderDataAudit", null, "🔍", "card-more"]
      ]
    }
  ];

  function report(message, error) {
    console.error("[Tools Menu]", message, error || "");
    var notice = document.getElementById("toolsMenuNotice");
    if (notice) {
      notice.hidden = false;
      notice.textContent = message;
    }
    var U = App.utils;
    if (U && typeof U.setStatus === "function") {
      try { U.setStatus(message, "error"); } catch (ignored) {}
    }
  }

  function invoke(item) {
    var fn = App[item[2]];
    if (typeof fn !== "function") {
      report("الوظيفة غير محمّلة: " + item[1] + " (" + item[2] + ")");
      return;
    }
    try {
      var result = item[3] != null
        ? fn.call(App, item[3])
        : fn.call(App);
      if (result && typeof result.catch === "function") {
        result.catch(function (error) {
          report("تعذر فتح " + item[1] + ": " + (error.message || error), error);
        });
      }
    } catch (error) {
      report("تعذر فتح " + item[1] + ": " + (error.message || error), error);
    }
  }

  function buildCard(item) {
    var button = document.createElement("button");
    button.type = "button";
    button.id = item[0];
    button.className = "store-card " + (item[5] || "card-more");
    button.style.minHeight = "86px";

    var icon = document.createElement("span");
    icon.className = "store-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = item[4] || "•";

    var text = document.createElement("span");
    text.className = "store-title";
    text.textContent = item[1];

    button.appendChild(icon);
    button.appendChild(text);
    button.addEventListener("click", function () { invoke(item); });
    return button;
  }

  App.renderClinicalToolsMenu = function (pushState) {
    var S = App.state || {};
    var U = App.utils || {};
    var main = document.getElementById("mainContent");
    if (!main) { report("عنصر mainContent غير موجود."); return; }
    S.mainEl = main;
    if (typeof U.setActiveNav === "function") {
      U.setActiveNav("navTools");
    }
    if (pushState !== false) {
      try { history.pushState({ screen: "tools" }, ""); }
      catch (error) { console.warn("[Tools Menu] History unavailable", error); }
    }

    var panel = document.createElement("section");
    panel.className = "panel tools-menu-panel";
    var top = document.createElement("div");
    top.className = "page-top";
    var back = document.createElement("button");
    back.type = "button";
    back.className = "back-button";
    back.textContent = "رجوع";
    back.addEventListener("click", function () { history.back(); });
    var title = document.createElement("h1");
    title.textContent = "الأدوات والمزيد";
    top.appendChild(back);
    top.appendChild(title);
    panel.appendChild(top);

    // v13.10: بانر تعريفي أعلى الشاشة (تدرّج لوني بدل صورة خارجية — يعمل بلا إنترنت)
    var hero = document.createElement("div");
    hero.className = "tools-hero";
    var heroTitle = document.createElement("strong");
    heroTitle.textContent = "أدوات سريرية سريعة";
    var heroSub = document.createElement("span");
    heroSub.textContent = "حاسبات طبية، فاحص أعراض، وتداخلات دوائية — كلها في مكان واحد.";
    hero.appendChild(heroTitle);
    hero.appendChild(heroSub);
    panel.appendChild(hero);

    var notice = document.createElement("div");
    notice.id = "toolsMenuNotice";
    notice.className = "error-box";
    notice.setAttribute("role", "alert");
    notice.hidden = true;
    panel.appendChild(notice);

    groups.forEach(function (group) {
      var heading = document.createElement("h2");
      heading.className = "tools-group-title";
      heading.textContent = group.title;
      panel.appendChild(heading);

      var grid = document.createElement("div");
      grid.className = "tools-menu-grid";
      grid.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:22px;";
      group.items.forEach(function (item) {
        grid.appendChild(buildCard(item));
      });
      panel.appendChild(grid);
    });

    main.textContent = "";
    main.appendChild(panel);
  };
})();
