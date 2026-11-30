
/* =========================================================
   MEDICAL REFERENCE
   MedicalDB — IndexedDB Database Manager V7.0
   ---------------------------------------------------------
   - Single-flight database initialization
   - Safe IndexedDB connection lifecycle
   - Strict configuration validation
   - Store schema compatibility checks
   - Controlled version upgrades
   - Non-destructive schema migration
   - Cross-tab version change handling
   - Blocked upgrade reporting
   - Transaction-safe health checks
   - Store record counts
   - Index and keyPath inspection
   - Structured error handling
   - Retry after failed opening
   - Android WebView compatible
   ---------------------------------------------------------
   SAFETY:
   - No automatic version escalation
   - No store deletion
   - No record deletion
   - No silent schema modification
   ========================================================= */

(function (window) {
  "use strict";

  // =======================================================
  // 1. Internal state
  // =======================================================

  var db = null;
  var opening = null;
  var upgrading = false;
  var lastError = null;
  var connectionGeneration = 0;

  // =======================================================
  // 2. Utilities
  // =======================================================

  function config() {
    return window.APP_CONFIG || {};
  }

  function definitions() {
    return window.STORE_DEFS || {};
  }

  function makeError(message, code, cause) {
    var error = new Error(message);
    error.code = code || "DATABASE_ERROR";

    if (cause) {
      error.cause = cause;
    }

    return error;
  }

  function isAvailable() {
    return !!(
      window.indexedDB &&
      typeof window.indexedDB.open === "function"
    );
  }

  function storeNames() {
    return Object.keys(definitions());
  }

  function contains(database, name) {
    return database.objectStoreNames.contains(name);
  }

  function safeLog(level, message, details) {
    try {
      if (
        window.logger &&
        typeof window.logger[level] === "function"
      ) {
        window.logger[level](message, details);
      }
    } catch (error) {
      // Logging must not interrupt database operations.
    }
  }

  // =======================================================
  // 3. Configuration validation
  // =======================================================

  function validateConfiguration() {
    var c = config();
    var defs = definitions();

    if (
      typeof c.dbName !== "string" ||
      !c.dbName.trim()
    ) {
      throw makeError(
        "اسم قاعدة البيانات غير صالح.",
        "INVALID_DATABASE_NAME"
      );
    }

    if (
      !Number.isSafeInteger(c.dbVersion) ||
      c.dbVersion < 1
    ) {
      throw makeError(
        "إصدار قاعدة البيانات غير صالح.",
        "INVALID_DATABASE_VERSION"
      );
    }

    Object.keys(defs).forEach(function (name) {
      var def = defs[name];

      if (
        !def ||
        typeof def !== "object" ||
        Array.isArray(def)
      ) {
        throw makeError(
          "تعريف المخزن غير صالح: " + name,
          "INVALID_STORE_DEFINITION"
        );
      }

      var keyPath = def.keyPath;

      var validKeyPath =
        typeof keyPath === "string" &&
        keyPath.trim().length > 0;

      var validCompoundKeyPath =
        Array.isArray(keyPath) &&
        keyPath.length > 0 &&
        keyPath.every(function (part) {
          return (
            typeof part === "string" &&
            part.trim().length > 0
          );
        });

      if (!validKeyPath && !validCompoundKeyPath) {
        throw makeError(
          "مفتاح المخزن غير صالح: " + name,
          "INVALID_STORE_KEY_PATH"
        );
      }

      if (
        def.autoIncrement !== undefined &&
        typeof def.autoIncrement !== "boolean"
      ) {
        throw makeError(
          "تعريف autoIncrement غير صالح: " + name,
          "INVALID_AUTO_INCREMENT"
        );
      }

      if (
        Array.isArray(keyPath) &&
        def.autoIncrement === true
      ) {
        throw makeError(
          "لا يمكن استخدام autoIncrement مع مفتاح مركب: " + name,
          "INVALID_COMPOUND_KEY"
        );
      }
    });

    return true;
  }

  // =======================================================
  // 4. Schema helpers
  // =======================================================

  function normalizeKeyPath(value) {
    return Array.isArray(value)
      ? JSON.stringify(value)
      : value;
  }

  function validateExistingStore(database, name) {
    var def = definitions()[name];
    var transaction;
    var store;

    try {
      transaction = database.transaction(
        [name],
        "readonly"
      );

      store = transaction.objectStore(name);
    } catch (error) {
      return {
        valid: false,
        error: error.message
      };
    }

    var expectedKeyPath = normalizeKeyPath(def.keyPath);
    var actualKeyPath = normalizeKeyPath(store.keyPath);

    var expectedAutoIncrement =
      def.autoIncrement === true;

    var actualAutoIncrement = store.autoIncrement;

    var valid =
      expectedKeyPath === actualKeyPath &&
      expectedAutoIncrement === actualAutoIncrement;

    return {
      valid: valid,
      store: name,
      expected: {
        keyPath: def.keyPath,
        autoIncrement: expectedAutoIncrement
      },
      actual: {
        keyPath: store.keyPath,
        autoIncrement: actualAutoIncrement
      }
    };
  }

  function inspectSchema(database) {
    var result = {
      missingStores: [],
      incompatibleStores: [],
      valid: true
    };

    storeNames().forEach(function (name) {
      if (!contains(database, name)) {
        result.missingStores.push(name);
        return;
      }

      var check = validateExistingStore(database, name);

      if (!check.valid) {
        result.incompatibleStores.push(check);
      }
    });

    result.valid =
      result.missingStores.length === 0 &&
      result.incompatibleStores.length === 0;

    return result;
  }

  // =======================================================
  // 5. Create missing stores
  // =======================================================

  function createMissingStores(database) {
    var defs = definitions();
    var created = [];

    Object.keys(defs).forEach(function (name) {
      if (contains(database, name)) {
        return;
      }

      var def = defs[name];

      var options = {
        keyPath: def.keyPath,
        autoIncrement: def.autoIncrement === true
      };

      database.createObjectStore(name, options);
      created.push(name);
    });

    return created;
  }

  // =======================================================
  // 6. Open raw database
  // =======================================================

  function openRaw(version) {
    return new Promise(function (resolve, reject) {
      if (!isAvailable()) {
        reject(
          makeError(
            "IndexedDB غير متاح.",
            "INDEXEDDB_UNAVAILABLE"
          )
        );
        return;
      }

      var request;

      try {
        request = version === undefined
          ? indexedDB.open(config().dbName)
          : indexedDB.open(config().dbName, version);
      } catch (error) {
        reject(
          makeError(
            "تعذر بدء فتح قاعدة البيانات.",
            "DATABASE_OPEN_FAILED",
            error
          )
        );
        return;
      }

      var upgradeError = null;
      var settled = false;

      request.onupgradeneeded = function (event) {
        try {
          createMissingStores(event.target.result);
        } catch (error) {
          upgradeError = error;

          try {
            event.target.transaction.abort();
          } catch (abortError) {
            safeLog("warn", "تعذر إلغاء ترقية المخطط.", abortError);
          }
        }
      };

      request.onblocked = function () {
        lastError = makeError(
          "الترقية محجوبة باتصال آخر مفتوح. أغلق النسخ الأخرى من التطبيق.",
          "DATABASE_BLOCKED"
        );

        safeLog("warn", lastError.message);
      };

      request.onerror = function () {
        if (settled) return;
        settled = true;

        var error = upgradeError ||
          request.error ||
          makeError(
            "فشل فتح قاعدة البيانات.",
            "DATABASE_OPEN_FAILED"
          );

        reject(error);
      };

      request.onsuccess = function () {
        if (settled) {
          request.result.close();
          return;
        }

        settled = true;

        var database = request.result;

        database.onversionchange = function (event) {
          safeLog(
            "warn",
            "تغير إصدار قاعدة البيانات. سيتم إغلاق الاتصال.",
            {
              oldVersion: event.oldVersion,
              newVersion: event.newVersion
            }
          );

          database.close();

          if (db === database) {
            db = null;
          }
        };

        database.onclose = function () {
          if (db === database) {
            db = null;
          }
        };

        resolve(database);
      };
    });
  }

  // =======================================================
  // 7. Main open
  // =======================================================

  function open() {
    if (upgrading) {
      return Promise.reject(
        makeError(
          "تجري ترقية قاعدة البيانات؛ أعد المحاولة بعد اكتمالها.",
          "DATABASE_UPGRADING"
        )
      );
    }

    if (db) {
      return Promise.resolve(db);
    }

    if (opening) {
      return opening;
    }

    var generation = ++connectionGeneration;

    lastError = null;

    opening = Promise.resolve()
      .then(function () {
        validateConfiguration();
        return openRaw(config().dbVersion);
      })
      .then(function (database) {
        var schema = inspectSchema(database);

        if (!schema.valid) {
          database.close();

          throw makeError(
            "مخطط قاعدة البيانات غير متوافق مع الإعدادات الحالية.",
            "SCHEMA_INCOMPATIBLE",
            schema
          );
        }

        if (generation !== connectionGeneration) {
          database.close();

          throw makeError(
            "تم إلغاء اتصال قديم.",
            "STALE_DATABASE_CONNECTION"
          );
        }

        db = database;

        safeLog("info", "تم فتح قاعدة البيانات بنجاح.", {
          name: database.name,
          version: database.version
        });

        return database;
      })
      .catch(function (error) {
        lastError = error;
        throw error;
      })
      .then(
        function (database) {
          opening = null;
          return database;
        },
        function (error) {
          opening = null;
          throw error;
        }
      );

    return opening;
  }

  // =======================================================
  // 8. Controlled upgrade
  // =======================================================

  function upgrade(targetVersion) {
    if (upgrading || opening) {
      return Promise.reject(
        makeError(
          "هناك عملية قاعدة بيانات قيد التنفيذ.",
          "DATABASE_BUSY"
        )
      );
    }

    if (
      !Number.isSafeInteger(targetVersion) ||
      targetVersion < 1
    ) {
      return Promise.reject(
        makeError(
          "إصدار الترقية غير صالح.",
          "INVALID_UPGRADE_VERSION"
        )
      );
    }

    if (targetVersion <= config().dbVersion) {
      return Promise.reject(
        makeError(
          "إصدار الترقية يجب أن يكون أكبر من الإصدار الحالي في APP_CONFIG.",
          "INVALID_UPGRADE_TARGET"
        )
      );
    }

    upgrading = true;
    connectionGeneration++;

    if (db) {
      db.close();
      db = null;
    }

    return openRaw(targetVersion)
      .then(function (database) {
        var schema = inspectSchema(database);

        if (!schema.valid) {
          database.close();

          throw makeError(
            "الترقية لم تحقق المخطط المطلوب.",
            "UPGRADE_SCHEMA_INVALID",
            schema
          );
        }

        // Synchronize config only after successful upgrade.
        config().dbVersion = database.version;

        db = database;

        safeLog("info", "اكتملت ترقية قاعدة البيانات.", {
          version: database.version
        });

        return database;
      })
      .catch(function (error) {
        lastError = error;
        throw error;
      })
      .then(
        function (database) {
          upgrading = false;
          return database;
        },
        function (error) {
          upgrading = false;
          throw error;
        }
      );
  }

  // =======================================================
  // 9. Health check
  // =======================================================

  function healthCheck() {
    return open().then(function (database) {
      var schema = inspectSchema(database);
      var names = Object.keys(definitions());

      var present = names.filter(function (name) {
        return contains(database, name);
      });

      var counts = {};
      var indexInfo = {};

      if (!present.length) {
        return {
          healthy: schema.valid,
          databaseName: database.name,
          databaseVersion: database.version,
          schema: schema,
          counts: counts,
          indexes: indexInfo
        };
      }

      return new Promise(function (resolve, reject) {
        var transaction;

        try {
          transaction = database.transaction(
            present,
            "readonly"
          );
        } catch (error) {
          reject(
            makeError(
              "تعذر بدء فحص قاعدة البيانات.",
              "HEALTH_CHECK_FAILED",
              error
            )
          );
          return;
        }

        var failed = false;

        present.forEach(function (name) {
          counts[name] = null;
          indexInfo[name] = [];
        });

        transaction.oncomplete = function () {
          var countErrors = present.filter(function (name) {
            return counts[name] === null;
          });

          resolve({
            healthy:
              schema.valid &&
              countErrors.length === 0,

            databaseName: database.name,
            databaseVersion: database.version,

            expectedStoreCount: names.length,
            presentStoreCount: present.length,

            schema: schema,
            counts: counts,
            countErrors: countErrors,
            indexes: indexInfo
          });
        };

        transaction.onerror = function () {
          failed = true;
        };

        transaction.onabort = function () {
          reject(
            makeError(
              "فشلت معاملة فحص قاعدة البيانات.",
              "HEALTH_CHECK_ABORTED",
              transaction.error
            )
          );
        };

        present.forEach(function (name) {
          try {
            var store = transaction.objectStore(name);

            indexInfo[name] = Array.from(
              store.indexNames
            );

            var request = store.count();

            request.onsuccess = function () {
              counts[name] = request.result;
            };

            request.onerror = function () {
              failed = true;

              try {
                transaction.abort();
              } catch (error) {
                // Already inactive.
              }
            };
          } catch (error) {
            failed = true;

            try {
              transaction.abort();
            } catch (abortError) {
              // Already inactive.
            }
          }
        });
      });
    });
  }

  // =======================================================
  // 10. Database information
  // =======================================================

  function getInfo() {
    if (!db) return null;

    return {
      name: db.name,
      version: db.version,
      stores: Array.from(db.objectStoreNames),
      isConnected: true
    };
  }

  // =======================================================
  // 11. Close
  // =======================================================

  function close() {
    connectionGeneration++;

    if (db) {
      db.close();
      db = null;
    }

    safeLog("info", "تم إغلاق اتصال قاعدة البيانات.");
  }

  // =======================================================
  // 12. Public API — Backward compatible
  // =======================================================

  window.medicalDB = {
    get db() {
      return db;
    },

    get opening() {
      return !!opening;
    },

    get upgrading() {
      return upgrading;
    },

    get lastError() {
      return lastError;
    },

    open: open,
    close: close,
    upgrade: upgrade,
    healthCheck: healthCheck,
    getInfo: getInfo,

    validateConfiguration: validateConfiguration,
    inspectSchema: function () {
      return open().then(inspectSchema);
    }
  };

  safeLog("info", "MedicalDB V7.0 تم تحميله.");

})(window);
