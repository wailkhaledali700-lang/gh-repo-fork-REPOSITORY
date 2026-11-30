
/* =========================================================
   MEDICAL REFERENCE
   Data Management & Recovery Engine — V6.0
   ---------------------------------------------------------
   BACKUP
   - Full IndexedDB export
   - All object stores
   - Primary keys preservation
   - Store metadata and indexes
   - Record count verification
   - SHA-256 integrity checksum

   RESTORE
   - User-selected JSON file
   - Full backup validation before writing
   - Store compatibility verification
   - Atomic multi-store restoration
   - Transaction rollback on failure
   - No automatic deduplication or data deletion
     outside the atomic restore transaction

   SAFETY
   - No database schema modification
   - No automatic store creation/deletion
   - No partial restore
   - No unverified success message
   - Android WebView friendly
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  /* =======================================================
     CONFIGURATION
     ======================================================= */

  var APP_NAME = "المرجع الطبي الذكي";
  var FORMAT_VERSION = "6.0";
  var SCHEMA_VERSION = "3.0";

  var EXPORTING = false;
  var IMPORTING = false;

  var MAX_FILE_SIZE = 250 * 1024 * 1024;

  /* =======================================================
     GENERAL UTILITIES
     ======================================================= */

  function errorMessage(error) {
    return error && error.message
      ? error.message
      : String(error || "خطأ غير معروف");
  }

  function safeJSON(value) {
    try {
      var text = JSON.stringify(value);

      if (typeof text !== "string") {
        throw new Error("تعذر تحويل البيانات إلى JSON.");
      }

      return text;
    } catch (error) {
      throw new Error(
        "فشل تحويل البيانات: " + errorMessage(error)
      );
    }
  }

  function localDateStamp() {
    var date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }

  function getStoreNames(db) {
    if (!db || !db.objectStoreNames) {
      throw new Error("اتصال قاعدة البيانات غير صالح.");
    }

    var names = [];

    for (var i = 0; i < db.objectStoreNames.length; i++) {
      names.push(db.objectStoreNames[i]);
    }

    return names.sort();
  }

  function sameArray(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      return false;
    }

    if (a.length !== b.length) return false;

    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }

    return true;
  }

  function setStatus(message, isError) {
    var el = document.getElementById("backupStatus");

    if (!el) return;

    el.textContent = message;
    el.style.color = isError ? "#dc2626" : "";
  }

  function setButtonState(id, disabled, label) {
    var button = document.getElementById(id);

    if (!button) return;

    button.disabled = !!disabled;

    if (label) {
      button.textContent = label;
    }
  }

  function getDatabase() {
    if (
      !window.medicalDB ||
      typeof window.medicalDB.open !== "function"
    ) {
      return Promise.reject(
        new Error("خدمة قاعدة البيانات غير متاحة.")
      );
    }

    return Promise.resolve().then(function () {
      return window.medicalDB.open();
    }).then(function (db) {
      if (!db || typeof db.transaction !== "function") {
        throw new Error("تعذر الحصول على اتصال IndexedDB صالح.");
      }

      return db;
    });
  }

  /* =======================================================
     SHA-256
     ======================================================= */

  function sha256(text) {
    if (
      !window.crypto ||
      !window.crypto.subtle ||
      typeof TextEncoder !== "function"
    ) {
      return Promise.reject(
        new Error(
          "SHA-256 غير متاح في بيئة التشغيل الحالية."
        )
      );
    }

    var bytes = new TextEncoder().encode(text);

    return window.crypto.subtle.digest("SHA-256", bytes)
      .then(function (buffer) {
        var result = "";
        var array = new Uint8Array(buffer);

        for (var i = 0; i < array.length; i++) {
          result += array[i].toString(16).padStart(2, "0");
        }

        return result;
      });
  }

  /* =======================================================
     INDEX METADATA
     ======================================================= */

  function readIndexMetadata(store) {
    var indexes = [];

    for (var i = 0; i < store.indexNames.length; i++) {
      var name = store.indexNames[i];
      var index = store.index(name);

      indexes.push({
        name: name,
        keyPath: index.keyPath,
        unique: index.unique,
        multiEntry: index.multiEntry
      });
    }

    indexes.sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });

    return indexes;
  }

  function readStoreMetadata(store) {
    return {
      name: store.name,
      keyPath: store.keyPath,
      autoIncrement: store.autoIncrement,
      indexes: readIndexMetadata(store)
    };
  }

  /* =======================================================
     BACKUP READING
     One readonly transaction for all stores.
     ======================================================= */

  function readAllStores(db) {
    return new Promise(function (resolve, reject) {
      var names;
      var tx;
      var output = [];
      var failed = false;

      try {
        names = getStoreNames(db);

        if (!names.length) {
          resolve([]);
          return;
        }

        tx = db.transaction(names, "readonly");

        names.forEach(function (name) {
          var store = tx.objectStore(name);

          var item = {
            name: name,
            metadata: readStoreMetadata(store),
            keys: [],
            records: []
          };

          output.push(item);

          var keysRequest = store.getAllKeys();
          var recordsRequest = store.getAll();

          keysRequest.onsuccess = function () {
            item.keys = keysRequest.result || [];
          };

          recordsRequest.onsuccess = function () {
            item.records = recordsRequest.result || [];
          };

          keysRequest.onerror = function () {
            failed = true;

            try {
              tx.abort();
            } catch (error) {}
          };

          recordsRequest.onerror = function () {
            failed = true;

            try {
              tx.abort();
            } catch (error) {}
          };
        });

        tx.oncomplete = function () {
          if (failed) {
            reject(new Error("فشلت قراءة أحد المخازن."));
            return;
          }

          resolve(output);
        };

        tx.onerror = function () {
          reject(
            tx.error ||
            new Error("حدث خطأ أثناء قراءة قاعدة البيانات.")
          );
        };

        tx.onabort = function () {
          reject(
            tx.error ||
            new Error("أُلغيت معاملة قراءة قاعدة البيانات.")
          );
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  /* =======================================================
     BACKUP BUILDER
     ======================================================= */

  function buildBackup(stores) {
    var totalRecords = 0;

    var backup = {
      app: APP_NAME,
      backupFormatVersion: FORMAT_VERSION,
      schemaVersion: SCHEMA_VERSION,
      exportDate: new Date().toISOString(),

      manifest: {
        complete: true,
        storeCount: stores.length,
        totalRecords: 0,
        storeNames: []
      },

      stores: [],

      integrity: {
        algorithm: "SHA-256",
        checksum: ""
      }
    };

    stores.forEach(function (store) {
      if (
        !Array.isArray(store.records) ||
        !Array.isArray(store.keys) ||
        store.records.length !== store.keys.length
      ) {
        throw new Error(
          "عدم تطابق المفاتيح والسجلات في المخزن: " +
          store.name
        );
      }

      totalRecords += store.records.length;

      backup.manifest.storeNames.push(store.name);

      backup.stores.push({
        name: store.name,
        metadata: store.metadata,
        count: store.records.length,
        keys: store.keys,
        records: store.records
      });
    });

    backup.manifest.totalRecords = totalRecords;

    return backup;
  }

  /* =======================================================
     BACKUP VALIDATION
     ======================================================= */

  function validateBackupStructure(backup) {
    if (!backup || typeof backup !== "object") {
      throw new Error("ملف النسخة غير صالح.");
    }

    if (backup.backupFormatVersion !== FORMAT_VERSION) {
      throw new Error(
        "إصدار النسخة غير مدعوم. المطلوب V" +
        FORMAT_VERSION
      );
    }

    if (
      !backup.manifest ||
      backup.manifest.complete !== true ||
      !Array.isArray(backup.stores)
    ) {
      throw new Error("بيانات Manifest غير مكتملة.");
    }

    if (
      backup.manifest.storeCount !== backup.stores.length
    ) {
      throw new Error("عدد المخازن غير متطابق.");
    }

    var total = 0;
    var names = [];

    backup.stores.forEach(function (store) {
      if (
        !store ||
        typeof store.name !== "string" ||
        !store.name ||
        !Array.isArray(store.records) ||
        !Array.isArray(store.keys) ||
        !store.metadata
      ) {
        throw new Error("يوجد مخزن غير صالح في النسخة.");
      }

      if (
        store.records.length !== store.keys.length ||
        store.records.length !== store.count
      ) {
        throw new Error(
          "عدم تطابق عدد السجلات في: " + store.name
        );
      }

      if (names.indexOf(store.name) !== -1) {
        throw new Error(
          "اسم مخزن مكرر: " + store.name
        );
      }

      names.push(store.name);
      total += store.count;
    });

    if (total !== backup.manifest.totalRecords) {
      throw new Error("الإجمالي المسجل غير مطابق.");
    }

    if (!sameArray(
      names.slice().sort(),
      backup.manifest.storeNames.slice().sort()
    )) {
      throw new Error("قائمة أسماء المخازن غير مطابقة.");
    }

    return true;
  }

  /* =======================================================
     CHECKSUM VERIFICATION
     ======================================================= */

  function getBackupContent(backup) {
    var copy = {};

    Object.keys(backup).forEach(function (key) {
      if (key !== "integrity") {
        copy[key] = backup[key];
      }
    });

    return safeJSON(copy);
  }

  function verifyChecksum(backup) {
    if (
      !backup.integrity ||
      backup.integrity.algorithm !== "SHA-256" ||
      typeof backup.integrity.checksum !== "string" ||
      !backup.integrity.checksum
    ) {
      return Promise.reject(
        new Error("بصمة سلامة النسخة غير موجودة.")
      );
    }

    return sha256(getBackupContent(backup))
      .then(function (calculated) {
        if (calculated !== backup.integrity.checksum) {
          throw new Error(
            "فشل التحقق من بصمة النسخة. قد يكون الملف تالفاً أو معدلاً."
          );
        }

        return true;
      });
  }

  /* =======================================================
     EXPORT
     ======================================================= */

  function downloadBackup(text, fileName) {
    return new Promise(function (resolve, reject) {
      var url = null;
      var link = null;

      try {
        if (
          typeof Blob === "undefined" ||
          !window.URL ||
          !URL.createObjectURL
        ) {
          throw new Error("التنزيل غير مدعوم.");
        }

        var blob = new Blob(
          [text],
          { type: "application/json;charset=utf-8" }
        );

        url = URL.createObjectURL(blob);

        link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.style.display = "none";

        document.body.appendChild(link);
        link.click();

        resolve({
          fileName: fileName,
          size: blob.size
        });

      } catch (error) {
        reject(error);

      } finally {
        if (link && link.parentNode) {
          link.parentNode.removeChild(link);
        }

        if (url) {
          window.setTimeout(function () {
            URL.revokeObjectURL(url);
          }, 60000);
        }
      }
    });
  }

  window.App.exportBackup = function () {
    if (EXPORTING || IMPORTING) {
      return Promise.resolve(false);
    }

    EXPORTING = true;

    setButtonState(
      "exportBackupBtn",
      true,
      "⏳ جارٍ إنشاء النسخة..."
    );

    setStatus("جارٍ قراءة جميع المخازن...");

    return getDatabase()
      .then(function (db) {
        return readAllStores(db);
      })

      .then(function (stores) {
        var backup = buildBackup(stores);

        validateBackupStructure(backup);

        return sha256(getBackupContent(backup))
          .then(function (hash) {
            backup.integrity.checksum = hash;

            var text = safeJSON(backup);

            var fileName =
              "medical-reference-backup-" +
              localDateStamp() +
              ".json";

            return downloadBackup(text, fileName)
              .then(function (result) {
                return {
                  backup: backup,
                  download: result
                };
              });
          });
      })

      .then(function (result) {
        var backup = result.backup;

        setStatus(
          "تم تجهيز النسخة. تحقق من حفظ الملف على الجهاز."
        );

        alert(
          "اكتمل إنشاء ملف النسخة الاحتياطية.\n\n" +
          "المخازن: " +
          backup.manifest.storeCount + "\n" +
          "السجلات: " +
          backup.manifest.totalRecords + "\n" +
          "SHA-256: تم حساب البصمة\n\n" +
          "الملف: " +
          result.download.fileName +
          "\n\n" +
          "يرجى التأكد من وجود الملف في التنزيلات."
        );

        return true;
      })

      .catch(function (error) {
        setStatus(
          "فشل التصدير: " + errorMessage(error),
          true
        );

        alert(
          "فشل إنشاء النسخة:\n" + errorMessage(error)
        );

        return false;
      })

      .then(function (success) {
        EXPORTING = false;

        setButtonState(
          "exportBackupBtn",
          false,
          "💾 تصدير النسخة الاحتياطية"
        );

        return success;
      });
  };

  /* =======================================================
     STORE COMPATIBILITY CHECK
     ======================================================= */

  function validateStoreCompatibility(db, backup) {
    var currentNames = getStoreNames(db);
    var backupNames = backup.manifest.storeNames.slice().sort();

    if (!sameArray(currentNames, backupNames)) {
      throw new Error(
        "مخازن النسخة لا تطابق مخازن قاعدة البيانات الحالية.\n" +
        "لن يتم تنفيذ الاستعادة."
      );
    }

    backup.stores.forEach(function (saved) {
      var current = db.transaction(
        saved.name,
        "readonly"
      ).objectStore(saved.name);

      var metadata = readStoreMetadata(current);
      var old = saved.metadata;

      if (
        metadata.name !== old.name ||
        metadata.autoIncrement !== old.autoIncrement ||
        !sameArray(
          Array.isArray(metadata.keyPath)
            ? metadata.keyPath
            : [metadata.keyPath],
          Array.isArray(old.keyPath)
            ? old.keyPath
            : [old.keyPath]
        )
      ) {
        throw new Error(
          "اختلاف بنية المخزن: " + saved.name
        );
      }

      if (
        metadata.indexes.length !==
        (old.indexes || []).length
      ) {
        throw new Error(
          "اختلاف فهارس المخزن: " + saved.name
        );
      }

      old.indexes.forEach(function (oldIndex) {
        var currentIndex = null;

        metadata.indexes.forEach(function (index) {
          if (index.name === oldIndex.name) {
            currentIndex = index;
          }
        });

        if (
          !currentIndex ||
          currentIndex.unique !== oldIndex.unique ||
          currentIndex.multiEntry !== oldIndex.multiEntry ||
          !sameArray(
            Array.isArray(currentIndex.keyPath)
              ? currentIndex.keyPath
              : [currentIndex.keyPath],
            Array.isArray(oldIndex.keyPath)
              ? oldIndex.keyPath
              : [oldIndex.keyPath]
          )
        ) {
          throw new Error(
            "اختلاف تعريف الفهرس: " +
            saved.name + " / " + oldIndex.name
          );
        }
      });
    });

    return true;
  }

  /* =======================================================
     VALIDATE RECORD KEYS BEFORE TRANSACTION
     ======================================================= */

  function validateRecordsForRestore(backup) {
    backup.stores.forEach(function (saved) {
      var metadata = saved.metadata;

      for (var i = 0; i < saved.records.length; i++) {
        var record = saved.records[i];
        var key = saved.keys[i];

        if (
          record === null ||
          typeof record !== "object"
        ) {
          throw new Error(
            "سجل غير صالح في المخزن: " + saved.name
          );
        }

        if (metadata.keyPath === null) {
          if (
            key === undefined ||
            key === null
          ) {
            throw new Error(
              "مفتاح مفقود في المخزن: " + saved.name
            );
          }
        }
      }
    });

    return true;
  }

  /* =======================================================
     ATOMIC RESTORE
     All stores in one readwrite transaction.
     No await inside transaction.
     ======================================================= */

  function restoreAllStores(db, backup) {
    return new Promise(function (resolve, reject) {
      var names = backup.manifest.storeNames;
      var tx;
      var failed = false;
      var requestsCompleted = 0;
      var expectedRequests = 0;

      try {
        tx = db.transaction(names, "readwrite");

        backup.stores.forEach(function (saved) {
          var store = tx.objectStore(saved.name);

          store.clear();

          saved.records.forEach(function (record, index) {
            var request;

            if (saved.metadata.keyPath === null) {
              request = store.put(
                record,
                saved.keys[index]
              );
            } else {
              request = store.put(record);
            }

            expectedRequests++;

            request.onsuccess = function () {
              requestsCompleted++;
            };

            request.onerror = function () {
              failed = true;

              try {
                tx.abort();
              } catch (error) {}
            };
          });
        });

        tx.oncomplete = function () {
          if (failed) {
            reject(
              new Error("فشلت عملية الاستعادة.")
            );
            return;
          }

          if (requestsCompleted !== expectedRequests) {
            reject(
              new Error(
                "لم تكتمل جميع طلبات الاستعادة."
              )
            );
            return;
          }

          resolve({
            restoredStores: names.length,
            restoredRecords:
              backup.manifest.totalRecords
          });
        };

        tx.onerror = function () {
          reject(
            tx.error ||
            new Error("حدث خطأ أثناء الاستعادة.")
          );
        };

        tx.onabort = function () {
          reject(
            tx.error ||
            new Error(
              "أُلغيت الاستعادة. يجب أن تبقى البيانات السابقة سليمة."
            )
          );
        };

      } catch (error) {
        try {
          if (tx) tx.abort();
        } catch (abortError) {}

        reject(error);
      }
    });
  }

  /* =======================================================
     FILE READER
     ======================================================= */

  function readBackupFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error("لم يتم اختيار ملف."));
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        reject(
          new Error(
            "حجم الملف أكبر من الحد المسموح به."
          )
        );
        return;
      }

      var reader = new FileReader();

      reader.onload = function () {
        try {
          var data = JSON.parse(reader.result);
          resolve(data);
        } catch (error) {
          reject(
            new Error("ملف JSON غير صالح أو تالف.")
          );
        }
      };

      reader.onerror = function () {
        reject(new Error("تعذرت قراءة الملف."));
      };

      reader.readAsText(file);
    });
  }

  /* =======================================================
     IMPORT
     ======================================================= */

  window.App.importBackup = function (fileInput) {
    if (IMPORTING || EXPORTING) {
      return Promise.resolve(false);
    }

    if (!fileInput || !fileInput.files || !fileInput.files.length) {
      alert("اختر ملف النسخة الاحتياطية أولاً.");
      return Promise.resolve(false);
    }

    IMPORTING = true;

    setButtonState(
      "importBackupBtn",
      true,
      "⏳ جارٍ فحص النسخة..."
    );

    setStatus("جارٍ فحص الملف قبل الاستعادة...");

    var file = fileInput.files[0];

    return readBackupFile(file)

      .then(function (backup) {
        validateBackupStructure(backup);
        validateRecordsForRestore(backup);

        return verifyChecksum(backup)
          .then(function () {
            return backup;
          });
      })

      .then(function (backup) {
        return getDatabase().then(function (db) {
          validateStoreCompatibility(db, backup);

          var confirmation =
            "تم اجتياز فحص بنية النسخة وبصمتها.\n\n" +
            "المخازن: " +
            backup.manifest.storeCount + "\n" +
            "السجلات: " +
            backup.manifest.totalRecords + "\n\n" +
            "ستُستبدل بيانات المخازن الحالية بالنسخة المختارة.\n" +
            "لن تتغير بنية قاعدة البيانات.\n\n" +
            "هل تريد تنفيذ الاستعادة؟";

          if (!confirm(confirmation)) {
            throw new Error("ألغى المستخدم عملية الاستعادة.");
          }

          setStatus("جارٍ تنفيذ الاستعادة الذرية...");

          return restoreAllStores(db, backup);
        });
      })

      .then(function (result) {
        setStatus(
          "اكتملت الاستعادة. يُفضّل إعادة تحميل التطبيق."
        );

        alert(
          "اكتملت الاستعادة بنجاح.\n\n" +
          "المخازن المستعادة: " +
          result.restoredStores + "\n" +
          "السجلات المستعادة: " +
          result.restoredRecords +
          "\n\nسيتم إعادة تحميل التطبيق."
        );

        location.reload();

        return true;
      })

      .catch(function (error) {
        if (error && error.message === "ألغى المستخدم عملية الاستعادة.") {
          setStatus("تم إلغاء الاستعادة.");
          return false;
        }

        setStatus(
          "لم تكتمل الاستعادة: " + errorMessage(error),
          true
        );

        alert(
          "تعذرت الاستعادة:\n" +
          errorMessage(error)
        );

        return false;
      })

      .then(function (success) {
        IMPORTING = false;

        setButtonState(
          "importBackupBtn",
          false,
          "📥 فحص واستعادة النسخة"
        );

        if (fileInput) {
          fileInput.value = "";
        }

        return success;
      });
  };

  /* =======================================================
     MANAGEMENT SCREEN
     ======================================================= */

  window.App.renderManageData = function (pushState) {
    var S = window.App.state || {};

    if (pushState === undefined) {
      pushState = true;
    }

    if (!S.mainEl) {
      console.error("App.state.mainEl غير متوفر.");
      return;
    }

    if (pushState) {
      history.pushState(
        { screen: "manage_data" },
        ""
      );
    }

    S.mainEl.innerHTML =
      '<section class="panel">' +

        '<div class="page-top">' +
          '<button type="button" class="back-button" id="manageDataBackBtn">' +
            '← الرئيسية' +
          '</button>' +
          '<h1>🗂️ إدارة البيانات</h1>' +
        '</div>' +

        '<p class="hint">' +
          'إدارة النسخ الاحتياطية واستعادة بيانات المرجع الطبي.' +
        '</p>' +

        '<div class="data-management-card">' +
          '<h3>💾 النسخ الاحتياطي الكامل</h3>' +
          '<p class="hint">' +
            'تصدير جميع المخازن مع المفاتيح والفهارس وبصمة التحقق.' +
          '</p>' +
          '<button type="button" class="secondary-button" id="exportBackupBtn">' +
            '💾 إنشاء نسخة احتياطية' +
          '</button>' +
        '</div>' +

        '<div class="data-management-card">' +
          '<h3>📥 استعادة نسخة احتياطية</h3>' +
          '<p class="hint">' +
            'فحص النسخة أولاً ثم استعادة جميع المخازن المتوافقة.' +
          '</p>' +
          '<input type="file" id="backupFileInput" accept=".json,application/json">' +
          '<button type="button" class="secondary-button" id="importBackupBtn">' +
            '📥 فحص واستعادة النسخة' +
          '</button>' +
        '</div>' +

        '<p id="backupStatus" class="hint" role="status" aria-live="polite">' +
          'لم تبدأ أي عملية بعد.' +
        '</p>' +

        '<p class="hint">' +
          'تنبيه: الاستعادة تستبدل بيانات المخازن الموجودة في النسخة. ' +
          'أنشئ نسخة احتياطية حديثة قبل الاستعادة.' +
        '</p>' +

      '</section>';

    var backButton = document.getElementById(
      "manageDataBackBtn"
    );

    var exportButton = document.getElementById(
      "exportBackupBtn"
    );

    var importButton = document.getElementById(
      "importBackupBtn"
    );

    var fileInput = document.getElementById(
      "backupFileInput"
    );

    if (backButton) {
      backButton.addEventListener("click", function () {
        history.back();
      });
    }

    if (exportButton) {
      exportButton.addEventListener("click", function () {
        window.App.exportBackup();
      });
    }

    if (importButton) {
      importButton.addEventListener("click", function () {
        window.App.importBackup(fileInput);
      });
    }
  };

  /* v13.9: كان app.js يشير إلى showExportMenu ضمن قائمة العارضين الاختياريين
     وفي مسار إجراء export_menu، لكن الدالة لم تكن معرّفة (تحذير + زر معطّل).
     التصدير/الاستيراد الفعلي يعيش هنا في renderManageData، فهذا اسم مستعار
     يحافظ على السلوك القديم دون كسر أي رابط أو إجراء. */
  window.App.showExportMenu = function (pushState) {
    return window.App.renderManageData(pushState);
  };

})();
