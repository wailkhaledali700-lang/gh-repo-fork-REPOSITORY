
/* =========================================================
   MEDICAL REFERENCE
   Logger — V2.0
   ---------------------------------------------------------
   - Structured application logging
   - Backward-compatible API
   - Bounded in-memory log storage
   - Safe console output
   - Timestamped log entries
   - Debug / Info / Warn / Error levels
   - Log filtering
   - Export logs as JSON
   - Clear log history
   - Safe message serialization
   - Android WebView compatible
   ---------------------------------------------------------
   IMPORTANT:
   - No external dependencies
   - No database modification
   - No automatic network transmission
   - No sensitive data collection by default
   ========================================================= */

(function (window) {
  "use strict";

  // =======================================================
  // 1. Configuration
  // =======================================================

  var CONFIG = {
    maxLogs: 2000,
    consoleEnabled: true,
    minimumLevel: "debug"
  };

  var LEVELS = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3
  };

  var logs = [];

  // =======================================================
  // 2. Safe utilities
  // =======================================================

  function getTimestamp() {
    return new Date().toISOString();
  }

  function normalizeLevel(level) {
    return Object.prototype.hasOwnProperty.call(
      LEVELS,
      level
    ) ? level : "info";
  }

  function shouldLog(level) {
    var minimum = normalizeLevel(CONFIG.minimumLevel);

    return LEVELS[level] >= LEVELS[minimum];
  }

  function safeString(value) {
    if (typeof value === "string") {
      return value;
    }

    if (value instanceof Error) {
      return value.message || value.name;
    }

    if (value === undefined) {
      return "undefined";
    }

    if (value === null) {
      return "null";
    }

    try {
      var serialized = JSON.stringify(value);
      return typeof serialized === "string" ? serialized : String(value);
    } catch (error) {
      return "[Unserializable value]";
    }
  }

  function safeConsole(method, label, message, details) {
    if (!CONFIG.consoleEnabled) {
      return;
    }

    try {
      if (
        !window.console ||
        typeof window.console[method] !== "function"
      ) {
        return;
      }

      if (details === undefined) {
        window.console[method](
          "[" + label + "]",
          message
        );
      } else {
        window.console[method](
          "[" + label + "]",
          message,
          details
        );
      }
    } catch (error) {
      // Console failures must not affect the application.
    }
  }

  // =======================================================
  // 3. Store log entry
  // =======================================================

  function write(level, message, details) {
    level = normalizeLevel(level);

    if (!shouldLog(level)) {
      return null;
    }

    var entry = {
      id: logs.length
        ? logs[logs.length - 1].id + 1
        : 1,

      level: level,
      msg: safeString(message),
      time: getTimestamp()
    };

    if (details !== undefined) {
      entry.details = safeString(details);
    }

    logs.push(entry);

    // Prevent unlimited memory growth.
    if (logs.length > CONFIG.maxLogs) {
      logs.splice(
        0,
        logs.length - CONFIG.maxLogs
      );
    }

    var methods = {
      debug: "log",
      info: "log",
      warn: "warn",
      error: "error"
    };

    safeConsole(
      methods[level],
      level.toUpperCase(),
      entry.msg,
      details
    );

    return entry;
  }

  // =======================================================
  // 4. Public logger API
  // =======================================================

  var logger = {

    // Preserve existing logs property.
    logs: logs,

    debug: function (msg, details) {
      return write("debug", msg, details);
    },

    info: function (msg, details) {
      return write("info", msg, details);
    },

    warn: function (msg, details) {
      return write("warn", msg, details);
    },

    error: function (msg, details) {
      return write("error", msg, details);
    },

    // Get a copy of all logs.
    getLogs: function (level) {
      if (!level) {
        return logs.slice();
      }

      level = normalizeLevel(level);

      return logs.filter(function (entry) {
        return entry.level === level;
      });
    },

    // Get recent entries.
    getRecent: function (limit) {
      limit = Number(limit);

      if (
        !Number.isFinite(limit) ||
        limit < 1
      ) {
        limit = 100;
      }

      return logs.slice(-Math.floor(limit));
    },

    // Change minimum logging level.
    setLevel: function (level) {
      if (
        !Object.prototype.hasOwnProperty.call(
          LEVELS,
          level
        )
      ) {
        return false;
      }

      CONFIG.minimumLevel = level;
      return true;
    },

    // Change maximum stored logs.
    setMaxLogs: function (limit) {
      limit = Number(limit);

      if (
        !Number.isSafeInteger(limit) ||
        limit < 1
      ) {
        return false;
      }

      CONFIG.maxLogs = limit;

      if (logs.length > limit) {
        logs.splice(0, logs.length - limit);
      }

      return true;
    },

    // Enable or disable console output.
    enableConsole: function (enabled) {
      CONFIG.consoleEnabled = enabled === true;
    },

    // Export logs.
    exportLogs: function () {
      return JSON.stringify(logs, null, 2);
    },

    // Clear in-memory history.
    clear: function () {
      logs.length = 0;
    },

    // Logger statistics.
    getStats: function () {
      var stats = {
        total: logs.length,
        debug: 0,
        info: 0,
        warn: 0,
        error: 0
      };

      logs.forEach(function (entry) {
        stats[entry.level]++;
      });

      return stats;
    },

    // Current configuration.
    getConfig: function () {
      return {
        maxLogs: CONFIG.maxLogs,
        consoleEnabled: CONFIG.consoleEnabled,
        minimumLevel: CONFIG.minimumLevel
      };
    }
  };

  // =======================================================
  // 5. Global registration
  // =======================================================

  window.logger = logger;

  // =======================================================
  // 6. Initialization message
  // =======================================================

  logger.info("Logger V2.0 جاهز.");

})(window);
