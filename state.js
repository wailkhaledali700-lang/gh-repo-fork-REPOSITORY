/* =========================================================
   MEDICAL REFERENCE
   Application State Manager — V2.1 + fix for V3.9.9
   ---------------------------------------------------------
   - Centralized application state
   - Preserves existing state object identity
   - Preserves existing state properties and values
   - Adds only missing default properties
   - Search and navigation state
   - Loading and error status
   - Safe initialization
   - No database or schema modification
   - Android WebView friendly
   FIX V3.9.9:
   - Added searchIndex: [] (app.js loadGlobalData writes S.searchIndex,
     search.js searchLight reads St.searchIndex)
   - Added searchIndexReady: false (so empty index on failure is NOT
     treated as normal "no results" - see app.js review)
   - Added counts: null (app.js checkDatabaseHealth writes S.counts = report)
   - No existing default changed, no default deleted.
   ========================================================= */

window.App = window.App || {};

(function () {
  "use strict";

  var state = window.App.state;

  // Ensure a valid state object
  if (
    !state ||
    typeof state !== "object" ||
    Array.isArray(state)
  ) {
    state = {};
  }

  // Default application state
  var defaults = {

    // Database
    db: null,
    dbReady: false,
    dbError: null,

    // Current view
    currentStore: null,
    currentCategory: null,
    currentRecord: null,
    currentRecords: [],
    filteredRecords: [],

    // Pagination
    currentPage: 0,
    pageSize: 40,
    totalPages: 0,

    // DOM references
    mainEl: null,
    statusEl: null,
    totalEl: null,
    phaseEl: null,

    // Global data
    globalData: [],
    globalQuestions: [],

    // Search
    searchQuery: "",
    searchResults: [],
    searchActive: false,
    // --- Added for V3.9.9 ---
    searchIndex: [],
    searchIndexReady: false,

    // Health report (app.js checkDatabaseHealth writes S.counts)
    counts: null,

    // Navigation
    previousView: null,
    currentView: "home",

    // UI state
    isLoading: false,
    isSaving: false,
    hasError: false,
    errorMessage: null,

    // Selection
    selectedRecords: [],
    selectedIds: [],

    // Operation tracking
    lastOperation: null,
    lastUpdated: null
  };

  // Add missing defaults without replacing existing values
  Object.keys(defaults).forEach(function (key) {

    if (
      !Object.prototype.hasOwnProperty.call(state, key)
    ) {
      state[key] = defaults[key];
    }

  });

  // Preserve the original state object reference
  window.App.state = state;

})();
