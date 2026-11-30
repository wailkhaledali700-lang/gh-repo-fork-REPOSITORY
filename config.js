
/* =========================================================
   MEDICAL REFERENCE
   Application Configuration — V5.2
   ---------------------------------------------------------
   - Centralized application configuration
   - Backward-compatible initialization
   - Safe configuration merging
   - IndexedDB store definition management
   - Store definition validation
   - Package management support
   - Audit log configuration
   - Questions store support
   - Preserves custom stores and properties
   - No automatic database migration
   - Android WebView compatible
   ========================================================= */

(function (window) {
  "use strict";

  // =======================================================
  // 1. Application namespace
  // =======================================================

  window.App = window.App || {};

  // =======================================================
  // 2. Default application configuration
  // =======================================================

  var defaultConfig = {
    appName: "المرجع الطبي التعليمي الذكي",
    version: "5.2.0",

    dbName: "medical_reference_db",

    // Do not change without reviewing database migration.
    dbVersion: 3,

    principle: "النظام يدعم القرار ولا يستبدل الطبيب",

    language: "ar",
    defaultPageSize: 40,

    storageType: "IndexedDB",

    packageFormat: "json",
    enableAuditLog: true
  };

  var existingConfig =
    window.APP_CONFIG &&
    typeof window.APP_CONFIG === "object" &&
    !Array.isArray(window.APP_CONFIG)
      ? window.APP_CONFIG
      : {};

  // Preserve existing custom settings.
  window.APP_CONFIG = Object.assign(
    {},
    defaultConfig,
    existingConfig,
    { version: "5.2.0" }
  );

  // =======================================================
  // 3. Default IndexedDB stores
  // =======================================================

  var defaultStores = {
    specialties: {
      keyPath: "id"
    },

    diseases: {
      keyPath: "id"
    },

    drugs: {
      keyPath: "id"
    },

    drugInteractions: {
      keyPath: "id"
    },

    symptoms: {
      keyPath: "id"
    },

    tests: {
      keyPath: "id"
    },

    imaging: {
      keyPath: "id"
    },

    procedures: {
      keyPath: "id"
    },

    redFlags: {
      keyPath: "id"
    },

    rules: {
      keyPath: "id"
    },

    sources: {
      keyPath: "id"
    },

    packages: {
      keyPath: "packageId"
    },

    auditLog: {
      keyPath: "id",
      autoIncrement: true
    },

    appSettings: {
      keyPath: "key"
    },

    bookmarks: {
      keyPath: "id"
    },

    questions: {
      keyPath: "id"
    }
  };

  // =======================================================
  // 4. Merge store definitions safely
  // =======================================================

  var existingStores =
    window.STORE_DEFS &&
    typeof window.STORE_DEFS === "object" &&
    !Array.isArray(window.STORE_DEFS)
      ? window.STORE_DEFS
      : {};

  var mergedStores = {};

  Object.keys(defaultStores).forEach(function (name) {
    var defaultDefinition = defaultStores[name];
    var existingDefinition = existingStores[name];

    mergedStores[name] = Object.assign(
      {},
      defaultDefinition,
      existingDefinition &&
      typeof existingDefinition === "object" &&
      !Array.isArray(existingDefinition)
        ? existingDefinition
        : {}
    );
  });

  // Preserve additional custom stores.
  Object.keys(existingStores).forEach(function (name) {
    if (
      !Object.prototype.hasOwnProperty.call(
        mergedStores,
        name
      )
    ) {
      mergedStores[name] = Object.assign(
        {},
        existingStores[name]
      );
    }
  });

  window.STORE_DEFS = mergedStores;

  // =======================================================
  // 5. Configuration references
  // =======================================================

  window.App.config = window.APP_CONFIG;
  window.App.storeDefs = window.STORE_DEFS;

  // =======================================================
  // 6. Get store definition
  // =======================================================

  window.App.getStoreDefinition =
    window.App.getStoreDefinition ||
    function (storeName) {
      if (
        typeof storeName !== "string" ||
        !Object.prototype.hasOwnProperty.call(
          window.STORE_DEFS,
          storeName
        )
      ) {
        return null;
      }

      return window.STORE_DEFS[storeName];
    };

  // =======================================================
  // 7. Get store names
  // =======================================================

  window.App.getStoreNames =
    window.App.getStoreNames ||
    function () {
      return Object.keys(window.STORE_DEFS);
    };

  // =======================================================
  // 8. Validate store definitions
  // =======================================================

  window.App.validateStoreDefinitions = function () {
    var errors = [];
    var names = Object.keys(window.STORE_DEFS);

    names.forEach(function (name) {
      var definition = window.STORE_DEFS[name];

      if (
        !definition ||
        typeof definition !== "object" ||
        Array.isArray(definition)
      ) {
        errors.push({
          store: name,
          error: "INVALID_STORE_DEFINITION"
        });

        return;
      }

      var keyPath = definition.keyPath;
      var validKeyPath = typeof keyPath === "string"
        ? !!keyPath.trim()
        : Array.isArray(keyPath) && keyPath.length > 0 && keyPath.every(function (part) {
            return typeof part === "string" && !!part.trim();
          });

      if (!validKeyPath) {
        errors.push({
          store: name,
          error: "INVALID_KEY_PATH"
        });
      }

      if (Array.isArray(keyPath) && definition.autoIncrement === true) {
        errors.push({
          store: name,
          error: "COMPOUND_KEY_PATH_WITH_AUTO_INCREMENT"
        });
      }

      if (
        definition.autoIncrement !== undefined &&
        typeof definition.autoIncrement !== "boolean"
      ) {
        errors.push({
          store: name,
          error: "INVALID_AUTO_INCREMENT"
        });
      }
    });

    return {
      valid: errors.length === 0,
      storeCount: names.length,
      errors: errors
    };
  };

  // =======================================================
  // 9. Configuration validation
  // =======================================================

  window.App.validateConfig = function () {
    var config = window.APP_CONFIG;
    var errors = [];

    if (
      typeof config.dbName !== "string" ||
      !config.dbName.trim()
    ) {
      errors.push("INVALID_DATABASE_NAME");
    }

    if (
      !Number.isInteger(config.dbVersion) ||
      config.dbVersion < 1
    ) {
      errors.push("INVALID_DATABASE_VERSION");
    }

    if (
      typeof config.defaultPageSize !== "number" ||
      !Number.isFinite(config.defaultPageSize) ||
      config.defaultPageSize < 1
    ) {
      errors.push("INVALID_PAGE_SIZE");
    }

    return {
      valid: errors.length === 0,
      errors: errors
    };
  };

})(window);
