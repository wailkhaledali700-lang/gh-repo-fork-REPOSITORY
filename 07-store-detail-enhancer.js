/* =========================================================
   07-store-detail-enhancer.js — V17.7.4-clean
   محسّن صفحة التفاصيل فقط — يثبّت نفسه تلقائيا
   يجب تحميله بعد 06. لا يعتمد على الرندر.
   يستخدم App.getDiseaseDrugLinks و App.getSymptomHybrid من 06
   ========================================================= */

var G = typeof globalThis !== "undefined"
  ? globalThis
  : (typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : {}));

G.App = G.App || {};

(() => {
  "use strict";
  const App = G.App;
  const _doc = typeof document !== "undefined" ? document : null;
  let installed = false;

  function installDetailEnhancer() {
    if (installed) return;
    if (!_doc || typeof MutationObserver === "undefined") return;
    installed = true;
    try {
      const obs = new MutationObserver(function () {
        try {
          const main = _doc.getElementById("mainContent");
          if (!main) return;
          if (main.querySelector("[data-dev-box]")) return;
          if (main.querySelectorAll(".record-row").length > 0) return;
          if (main.querySelectorAll(".store-v172-card").length > 0) return;
          const h1 = main.querySelector("h1, h2, .record-title, .detail-title");
          if (!h1) return;
          const title = h1.textContent || "";
          if (!title || title.length < 2) return;
          const esc = (App.utils && App.utils.esc) || function (s) { return String(s ?? ""); };
          const diseaseLinks = typeof App.getDiseaseDrugLinks === "function" ? App.getDiseaseDrugLinks(title) : null;
          const hybrid = typeof App.getSymptomHybrid === "function" ? App.getSymptomHybrid(title) : null;
          if (!diseaseLinks && !hybrid) return;
          const box = _doc.createElement("div");
          box.setAttribute("data-dev-box", "1");
          if (diseaseLinks) {
            box.className = "dev-disease-box";
            let html = "<h3>💊 الأدوية المقترحة ⭐ - المجموعات + الدواء المفضل</h3>";
            diseaseLinks.forEach(function (l) {
              html += "<div class='dev-drug-row'><strong>⭐ " + esc(l.drug) + " (" + esc(l.group) + ")</strong><br><small>" + esc(l.advantage) + "</small>";
              if (l.tests) html += "<br><small><strong>التحاليل المقترحة:</strong> " + esc(l.tests) + "</small>";
              html += "</div>";
            });
            html += "<p class='dev-note'>النظام يدعم القرار ولا يستبدل الطبيب</p>";
            box.innerHTML = html;
          } else if (hybrid) {
            box.className = "dev-hybrid-box";
            let html2 = "<h3>🩺 أعراض هجينة - الأمراض المرتبطة + التحاليل + الأدوية</h3>";
            html2 += "<div class='dev-drug-row'><strong>الأمراض المرتبطة:</strong> " + esc(hybrid.diseases.join(" • ")) + "</div>";
            html2 += "<div class='dev-drug-row'><strong>التحاليل المقترحة:</strong> " + esc(hybrid.tests) + "</div>";
            html2 += "<div class='dev-drug-row'><strong>الأدوية:</strong> " + esc(hybrid.drugs) + "</div>";
            html2 += "<p class='dev-note'>العرض وحده لا يكفي للتشخيص - يجب ربطه بباقي الأعراض والفحوصات</p>";
            box.innerHTML = html2;
          }
          if (h1.parentNode) h1.parentNode.insertBefore(box, h1.nextSibling);
          else main.prepend(box);
        } catch (e) {}
      });
      if (_doc.body) obs.observe(_doc.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  App.installDetailEnhancer = installDetailEnhancer;
  // تثبيت تلقائي: الرندر لم يعد يستدعيه
  try { installDetailEnhancer(); } catch (e) {}

  if (typeof module !== "undefined" && module && module.exports) {
    module.exports = App;
  }
})();
