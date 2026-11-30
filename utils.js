
window.App = window.App || {};

(function () {
  "use strict";

  function getState() {
    return window.App.state || (window.App.state = {});
  }

  window.App.utils = {

    normalizeSymptomId: function (id) {
      if (!id) return "";
      return String(id).replace("-sym", "").trim().toLowerCase();
    },

    normalizeQuestionText: function (t) {
      if (!t) return "";

      return String(t)
        .replace(/[\u064B-\u065F\u0670]/g, "")
        .replace(/[أإآ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .replace(/[؟?]/g, "")
        .replace(/[\s\r\n\t]+/g, "")
        .trim()
        .toLowerCase();
    },

    esc: function (v) {
      return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[c];
      });
    },

    pretty: function (v) {
      if (v === null) return "null";

      if (typeof v === "object") {
        try {
          return JSON.stringify(v, null, 2);
        } catch (e) {
          return String(v);
        }
      }

      return String(v);
    },

    getStoreNames: function () {
      var all = Object.keys(window.STORE_DEFS || {});

      var order = [
        "diseases", "drugs", "symptoms", "tests",
        "specialties", "drugInteractions", "imaging",
        "procedures", "redFlags", "rules", "sources",
        "bookmarks", "packages", "auditLog", "appSettings"
      ];

      var sorted = [];

      order.forEach(function (n) {
        if (all.indexOf(n) !== -1) {
          sorted.push(n);
        }
      });

      all.forEach(function (n) {
        if (sorted.indexOf(n) === -1) {
          sorted.push(n);
        }
      });

      return sorted;
    },

    dbRequest: function (storeName, mode, method, value) {
      return new Promise(function (resolve, reject) {

        var state = getState();
        var activeDb = state.db ||
          (window.medicalDB && window.medicalDB.db);

        if (!activeDb) {
          reject(new Error("اتصال قاعدة البيانات غير جاهز"));
          return;
        }

        if (!storeName || !method) {
          reject(new Error("اسم المخزن أو العملية غير محدد"));
          return;
        }

        if (!activeDb.objectStoreNames.contains(storeName)) {
          reject(new Error("المخزن غير موجود: " + storeName));
          return;
        }

        var tx;
        var req;
        var settled = false;

        function fail(error) {
          if (settled) return;
          settled = true;
          reject(error || new Error("فشلت عملية قاعدة البيانات"));
        }

        try {
          state.db = activeDb;

          tx = activeDb.transaction([storeName], mode);

          var store = tx.objectStore(storeName);

          if (typeof store[method] !== "function") {
            fail(new Error("عملية IndexedDB غير مدعومة: " + method));
            return;
          }

          req = value === undefined
            ? store[method]()
            : store[method](value);

          var result;
          req.onsuccess = function () {
            result = req.result;
          };

          req.onerror = function () {
            fail(req.error);
          };

          tx.oncomplete = function () {
            if (settled) return;
            settled = true;
            resolve(result);
          };

          tx.onerror = function () {
            fail(tx.error);
          };

          tx.onabort = function () {
            fail(tx.error || new Error("تم إلغاء معاملة قاعدة البيانات"));
          };

        } catch (error) {
          fail(error);
        }
      });
    },

    setStatus: function (m, t) {
      var state = getState();
      var statusEl = state.statusEl || document.getElementById("systemStatus");
      if (!statusEl) return;

      statusEl.textContent = m;
      statusEl.className = "status " + (t || "success");
    },

    totalCount: function (c) {
      return Object.keys(c || {}).reduce(function (s, k) {
        return s + (Number(c[k]) || 0);
      }, 0);
    },

    displayName: function (r, i) {
      var keys = [
        "nameAr", "arabicName", "name", "titleAr",
        "title", "diseaseName", "displayName",
        "label", "id"
      ];

      for (var j = 0; j < keys.length; j++) {
        if (
          r &&
          r[keys[j]] !== undefined &&
          r[keys[j]] !== null &&
          String(r[keys[j]]).trim()
        ) {
          return String(r[keys[j]]);
        }
      }

      return "سجل " + (i + 1);
    },

    setActiveNav: function (id) {
      document.querySelectorAll(".nav-item").forEach(function (n) {
        n.classList.remove("active");
      });

      var a = document.getElementById(id);

      if (a) a.classList.add("active");
    }

  };
App.utils.norm = function (value) {
  var text = String(value == null ? "" : value)
    .normalize("NFKC")
    .toLowerCase();

  text = text
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ـ/g, "")
    .replace(/[ً-ٰٟ]/g, "");

  var words = text.split(" ").filter(function (word) {
    return word !== "";
  });

  return words.join(" ").trim();
};

App.utils.label = function (value) {
  if (value == null) return "";

  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }

  if (Array.isArray(value)) {
    for (var i = 0; i < value.length; i++) {
      var found = App.utils.label(value[i]);
      if (found) return found;
    }
    return "";
  }

  if (typeof value === "object") {
    var keys = [
      "nameAr", "arabicName", "name", "titleAr",
      "title", "label", "value"
    ];

    for (var j = 0; j < keys.length; j++) {
      var result = App.utils.label(value[keys[j]]);
      if (result) return result;
    }
  }

  return "";
};

App.utils.getPath = function (object, path) {
  var parts = String(path || "").split(".");
  var current = object;

  for (var i = 0; i < parts.length; i++) {
    if (!current || typeof current !== "object") {
      return undefined;
    }
    current = current[parts[i]];
  }

  return current;
};

App.utils.firstValue = function (record, paths) {
  if (!Array.isArray(paths)) return "";

  for (var i = 0; i < paths.length; i++) {
    var value = App.utils.label(App.utils.getPath(record, paths[i]));
    if (value) return value;
  }

  return "";
};

App.utils.recordTitle = function (record) {
  return (
    App.utils.firstValue(record, [
      "nameAr", "arabicName", "titleAr", "name",
      "title", "genericName", "englishName", "id",
      "recordId"
    ]) ||
    "سجل بدون اسم"
  );
};

App.utils.recordSubtitle = function (record) {
  return App.utils.firstValue(record, [
    "descriptionAr", "description", "summaryAr",
    "summary", "indicationAr", "details", "content"
  ]);
};

App.utils.stableId = function (record) {
  if (!record || typeof record !== "object") {
    return "";
  }

  var value = record.id ?? record.recordId ?? record.uuid;

  return value == null ? "" : String(value).trim();
};
})();
