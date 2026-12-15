(function () {
  var dataEl = document.getElementById("usAdminFormsDashboardData");
  var tbodyEl = document.getElementById("usFbFormsTbody");
  if (!dataEl || !tbodyEl) return;

  var STORAGE_KEY = "userStore_stage16b_forms_preview_v1";
  var initialData = {};
  try {
    initialData = JSON.parse(dataEl.textContent || "{}");
  } catch (_err) {
    initialData = {};
  }

  var baseForms = Array.isArray(initialData.forms) ? initialData.forms : [];
  var unconfiguredServices = Array.isArray(initialData.unconfiguredServices) ? initialData.unconfiguredServices : [];
  var processingModes = initialData.processingModes || {};

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadFormsState() {
    try {
      var raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_err) {}
    return cloneJson(baseForms);
  }

  var formsState = loadFormsState();
  var pendingArchiveSlug = null;

  var searchInput = document.getElementById("usFbSearchInput");
  var categorySelect = document.getElementById("usFbCategoryFilter");
  var statusSelect = document.getElementById("usFbStatusFilter");
  var clearFiltersBtn = document.getElementById("usFbClearFiltersBtn");
  var emptyStateEl = document.getElementById("usFbEmptyFormsState");
  var filteredCountEl = document.getElementById("usFbFilteredCountLabel");
  var noticeBarEl = document.getElementById("usFbDashboardNotice");
  var noticeTextEl = document.getElementById("usFbDashboardNoticeText");
  var resetStoreBtn = document.getElementById("usFbResetPreviewStoreBtn");

  var kpiTotal = document.getElementById("usFbKpiTotal");
  var kpiPublished = document.getElementById("usFbKpiPublished");
  var kpiDraft = document.getElementById("usFbKpiDraft");
  var kpiUnconfigured = document.getElementById("usFbKpiUnconfigured");

  function persistFormsState() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(formsState));
    } catch (_err) {}
  }

  function showNotice(msg) {
    if (!noticeBarEl || !noticeTextEl) return;
    noticeTextEl.textContent = msg;
    noticeBarEl.hidden = false;
  }

  function findForm(slug) {
    return formsState.find(function (f) { return f.slug === slug; });
  }

  function updateKpis() {
    var total = formsState.length;
    var pub = formsState.filter(function (f) { return f.status === "PUBLISHED"; }).length;
    var draft = formsState.filter(function (f) { return f.status === "DRAFT"; }).length;
    var configuredSlugs = new Set(formsState.map(function (f) { return f.slug; }));
    var unconfiguredCount = unconfiguredServices.filter(function (s) { return !configuredSlugs.has(s.slug); }).length;

    if (kpiTotal) kpiTotal.textContent = String(total);
    if (kpiPublished) kpiPublished.textContent = String(pub);
    if (kpiDraft) kpiDraft.textContent = String(draft);
    if (kpiUnconfigured) kpiUnconfigured.textContent = String(unconfiguredCount);
  }

  function statusBadgeClass(status) {
    if (status === "PUBLISHED") return "is-published";
    if (status === "DRAFT") return "is-draft";
    return "is-archived";
  }

  function renderTable() {
    var query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    var category = categorySelect ? categorySelect.value : "ALL";
    var status = statusSelect ? statusSelect.value : "ALL";

    var filtered = formsState.filter(function (form) {
      if (category !== "ALL" && form.categoryName !== category) return false;
      if (status !== "ALL" && form.status !== status) return false;
      if (query) {
        var haystack = [form.formTitle, form.serviceName, form.slug, form.categoryName]
          .join(" ")
          .toLowerCase();
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    tbodyEl.textContent = "";
    if (filteredCountEl) {
      filteredCountEl.textContent = filtered.length + (filtered.length === 1 ? " form shown" : " forms shown");
    }
    if (emptyStateEl) emptyStateEl.hidden = filtered.length > 0;

    filtered.forEach(function (form) {
      var tr = document.createElement("tr");
      tr.setAttribute("data-form-row", form.slug);

      // Col 1: Service & Form
      var tdTitle = document.createElement("td");
      var titleBox = document.createElement("div");
      titleBox.className = "us-fb-form-title-cell";
      var strongTitle = document.createElement("strong");
      strongTitle.textContent = form.formTitle;
      var subSpan = document.createElement("span");
      subSpan.textContent = form.serviceName + " · ";
      var slugCode = document.createElement("code");
      slugCode.textContent = form.slug;
      subSpan.appendChild(slugCode);
      titleBox.appendChild(strongTitle);
      titleBox.appendChild(subSpan);
      tdTitle.appendChild(titleBox);

      // Col 2: Category & Mode
      var tdCat = document.createElement("td");
      var catDiv = document.createElement("div");
      catDiv.textContent = form.categoryName;
      var modeSmall = document.createElement("small");
      modeSmall.className = "us-app-req-tag";
      modeSmall.textContent = "Mode: ";
      var modeCode = document.createElement("code");
      modeCode.textContent = form.processingMode;
      modeSmall.appendChild(modeCode);
      tdCat.appendChild(catDiv);
      tdCat.appendChild(modeSmall);

      // Col 3: Version
      var tdVer = document.createElement("td");
      var verTag = document.createElement("span");
      verTag.className = "us-fb-version-tag";
      verTag.textContent = form.currentVersion;
      var verDate = document.createElement("div");
      verDate.className = "us-app-req-tag";
      verDate.textContent = form.updatedAt;
      tdVer.appendChild(verTag);
      tdVer.appendChild(verDate);

      // Col 4: Status
      var tdStatus = document.createElement("td");
      var badge = document.createElement("span");
      badge.className = "us-fb-status-badge " + statusBadgeClass(form.status);
      badge.textContent = form.status;
      tdStatus.appendChild(badge);

      // Col 5: Schema counts
      var tdSchema = document.createElement("td");
      tdSchema.className = "us-tabular";
      var fDiv = document.createElement("div");
      fDiv.textContent = (form.fields || []).length + " fields";
      var dSmall = document.createElement("small");
      dSmall.className = "us-app-req-tag";
      dSmall.textContent = (form.documents || []).length + " documents";
      tdSchema.appendChild(fDiv);
      tdSchema.appendChild(dSmall);

      // Col 6: Actions
      var tdActions = document.createElement("td");
      var actionWrap = document.createElement("div");
      actionWrap.className = "us-fb-row-actions";

      var editLink = document.createElement("a");
      editLink.className = "us-fb-mini-btn is-primary";
      editLink.href = "/preview/admin/forms/" + encodeURIComponent(form.slug) + "/";
      editLink.textContent = "Edit";

      var previewBtn = document.createElement("button");
      previewBtn.type = "button";
      previewBtn.className = "us-fb-mini-btn";
      previewBtn.setAttribute("data-action", "preview");
      previewBtn.setAttribute("data-slug", form.slug);
      previewBtn.textContent = "Preview";

      var dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "us-fb-mini-btn";
      dupBtn.setAttribute("data-action", "duplicate");
      dupBtn.setAttribute("data-slug", form.slug);
      dupBtn.textContent = "Duplicate";

      var verBtn = document.createElement("button");
      verBtn.type = "button";
      verBtn.className = "us-fb-mini-btn";
      verBtn.setAttribute("data-action", "versions");
      verBtn.setAttribute("data-slug", form.slug);
      verBtn.textContent = "Versions (" + (form.versions || []).length + ")";

      var archBtn = document.createElement("button");
      archBtn.type = "button";
      archBtn.className = "us-fb-mini-btn is-danger";
      archBtn.setAttribute("data-action", "archive");
      archBtn.setAttribute("data-slug", form.slug);
      archBtn.textContent = form.status === "ARCHIVED" ? "Restore" : "Archive";

      actionWrap.appendChild(editLink);
      actionWrap.appendChild(previewBtn);
      actionWrap.appendChild(dupBtn);
      actionWrap.appendChild(verBtn);
      actionWrap.appendChild(archBtn);
      tdActions.appendChild(actionWrap);

      tr.appendChild(tdTitle);
      tr.appendChild(tdCat);
      tr.appendChild(tdVer);
      tr.appendChild(tdStatus);
      tr.appendChild(tdSchema);
      tr.appendChild(tdActions);
      tbodyEl.appendChild(tr);
    });

    updateKpis();
  }

  function openModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.hidden = false;
  }

  function closeModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.hidden = true;
  }

  document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeModal(btn.getAttribute("data-close-modal"));
    });
  });

  // Safe structured condition evaluator (no eval)
  function evalConditionGroup(group, values) {
    if (!group || !Array.isArray(group.rules) || group.rules.length === 0) return true;
    var checkRule = function (rule) {
      var raw = values[rule.field];
      var str = Array.isArray(raw) ? raw.join(",") : typeof raw === "boolean" ? (raw ? "true" : "") : String(raw || "").trim();
      var target = String(rule.value || "").trim();
      if (rule.operator === "equals") return Array.isArray(raw) ? raw.indexOf(target) !== -1 : str === target;
      if (rule.operator === "not_equals") return Array.isArray(raw) ? raw.indexOf(target) === -1 : str !== target;
      if (rule.operator === "contains") return str.toLowerCase().indexOf(target.toLowerCase()) !== -1;
      if (rule.operator === "is_empty") return str.length === 0;
      if (rule.operator === "is_not_empty") return str.length > 0;
      return true;
    };
    return group.combinator === "OR" ? group.rules.some(checkRule) : group.rules.every(checkRule);
  }

  function openFormPreviewModal(form) {
    var titleEl = document.getElementById("usFbPreviewModalTitle");
    var bodyEl = document.getElementById("usFbPreviewModalBody");
    var footEl = document.getElementById("usFbPreviewModalFoot");
    if (!titleEl || !bodyEl || !footEl) return;

    titleEl.textContent = "Live Preview: " + form.formTitle;
    bodyEl.textContent = "";
    footEl.textContent = "";

    var infoBanner = document.createElement("div");
    infoBanner.className = "us-app-info-callout";
    var infoTextWrap = document.createElement("div");
    var infoStrong = document.createElement("strong");
    infoStrong.textContent = "Safe Interactive Form Preview (" + form.currentVersion + " · " + form.status + ")";
    var infoP = document.createElement("p");
    infoP.textContent = "Test applicant inputs and watch conditional fields & document requirements update live. No data is persisted.";
    infoTextWrap.appendChild(infoStrong);
    infoTextWrap.appendChild(infoP);
    infoBanner.appendChild(infoTextWrap);
    bodyEl.appendChild(infoBanner);

    var previewForm = document.createElement("form");
    previewForm.className = "us-app-fields-grid";
    previewForm.addEventListener("submit", function (e) { e.preventDefault(); });

    var fieldNodes = [];
    var docNodes = [];

    (form.fields || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).forEach(function (f) {
      var wrap = document.createElement("div");
      var wide = Boolean(f.fullWidth) || ["section_heading", "info_message", "textarea", "radio", "checkbox", "address", "file", "consent"].indexOf(f.type) !== -1;
      wrap.className = "us-app-field-wrap" + (wide ? " is-wide" : "");

      if (f.type === "section_heading") {
        var secHead = document.createElement("div");
        secHead.className = "us-app-form-section-head";
        var h3 = document.createElement("h3");
        h3.textContent = f.label;
        secHead.appendChild(h3);
        if (f.description) {
          var hp = document.createElement("p");
          hp.textContent = f.description;
          secHead.appendChild(hp);
        }
        wrap.appendChild(secHead);
      } else if (f.type === "info_message") {
        var callout = document.createElement("div");
        callout.className = "us-app-info-callout";
        var cDiv = document.createElement("div");
        var cStrong = document.createElement("strong");
        cStrong.textContent = f.label;
        cDiv.appendChild(cStrong);
        if (f.description) {
          var cP = document.createElement("p");
          cP.textContent = f.description;
          cDiv.appendChild(cP);
        }
        callout.appendChild(cDiv);
        wrap.appendChild(callout);
      } else if (f.type === "consent") {
        var cBox = document.createElement("div");
        cBox.className = "us-app-consent-box";
        var cLbl = document.createElement("label");
        cLbl.className = "us-app-consent-label";
        var cInp = document.createElement("input");
        cInp.type = "checkbox";
        cInp.setAttribute("data-prev-field", f.name);
        var cSpan = document.createElement("span");
        cSpan.textContent = f.label;
        cLbl.appendChild(cInp);
        cLbl.appendChild(cSpan);
        cBox.appendChild(cLbl);
        wrap.appendChild(cBox);
      } else {
        var lbl = document.createElement("label");
        lbl.className = "us-app-label";
        lbl.textContent = f.label + (f.required ? " *" : " (Optional)");
        wrap.appendChild(lbl);

        if (f.type === "select") {
          var sel = document.createElement("select");
          sel.className = "us-app-select";
          sel.setAttribute("data-prev-field", f.name);
          var emptyOpt = document.createElement("option");
          emptyOpt.value = "";
          emptyOpt.textContent = "Select an option...";
          sel.appendChild(emptyOpt);
          (f.options || []).forEach(function (opt) {
            var o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            if (f.defaultValue === opt.value) o.selected = true;
            sel.appendChild(o);
          });
          wrap.appendChild(sel);
        } else if (f.type === "radio" || f.type === "checkbox") {
          var list = document.createElement("div");
          list.className = f.type === "radio" ? "us-app-radio-list" : "us-app-checkbox-list";
          (f.options || []).forEach(function (opt) {
            var card = document.createElement("label");
            card.className = "us-app-choice-card";
            var inp = document.createElement("input");
            inp.type = f.type;
            inp.name = "prev_" + f.name;
            inp.value = opt.value;
            inp.setAttribute("data-prev-field", f.name);
            if (f.type === "radio" && f.defaultValue === opt.value) inp.checked = true;
            if (f.type === "checkbox" && Array.isArray(f.defaultValues) && f.defaultValues.indexOf(opt.value) !== -1) inp.checked = true;
            var body = document.createElement("span");
            body.className = "us-app-choice-body";
            var st = document.createElement("strong");
            st.textContent = opt.label;
            body.appendChild(st);
            card.appendChild(inp);
            card.appendChild(body);
            list.appendChild(card);
          });
          wrap.appendChild(list);
        } else if (f.type === "textarea") {
          var ta = document.createElement("textarea");
          ta.className = "us-app-textarea";
          ta.placeholder = f.placeholder || "";
          ta.setAttribute("data-prev-field", f.name);
          ta.value = f.defaultValue || "";
          wrap.appendChild(ta);
        } else {
          var inpEl = document.createElement("input");
          inpEl.className = "us-app-input";
          inpEl.type = f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "mobile" ? "tel" : f.type === "file" ? "file" : "text";
          if (f.type !== "file") {
            inpEl.placeholder = f.placeholder || "";
            inpEl.value = f.defaultValue || "";
          }
          inpEl.setAttribute("data-prev-field", f.name);
          wrap.appendChild(inpEl);
        }
        if (f.description) {
          var desc = document.createElement("p");
          desc.className = "us-app-field-desc";
          desc.textContent = f.description;
          wrap.appendChild(desc);
        }
      }

      previewForm.appendChild(wrap);
      fieldNodes.push({ field: f, el: wrap });
    });

    bodyEl.appendChild(previewForm);

    if (form.documents && form.documents.length > 0) {
      var docHead = document.createElement("h4");
      docHead.textContent = "Document Requirements Checklist";
      bodyEl.appendChild(docHead);
      var docList = document.createElement("div");
      docList.className = "us-app-doc-list";
      form.documents.forEach(function (doc) {
        var card = document.createElement("div");
        card.className = "us-app-doc-card";
        var h5 = document.createElement("strong");
        h5.textContent = doc.title + (doc.required ? " (Mandatory)" : " (Optional)");
        var p = document.createElement("p");
        p.className = "us-app-doc-desc";
        p.textContent = (doc.description || "") + " · Allowed: " + (doc.allowedFileTypes || []).join(", ") + " · Max " + doc.maxFileSizeMb + " MB · Up to " + doc.maxFileCount + " file(s)";
        card.appendChild(h5);
        card.appendChild(p);
        docList.appendChild(card);
        docNodes.push({ doc: doc, el: card });
      });
      bodyEl.appendChild(docList);
    }

    function refreshPreviewConditions() {
      var vals = {};
      previewForm.querySelectorAll("[data-prev-field]").forEach(function (el) {
        var k = el.getAttribute("data-prev-field");
        if (el.type === "radio") {
          if (el.checked) vals[k] = el.value;
          else if (!(k in vals)) vals[k] = "";
        } else if (el.type === "checkbox") {
          if (el.name) {
            if (!Array.isArray(vals[k])) vals[k] = [];
            if (el.checked) vals[k].push(el.value);
          } else {
            vals[k] = el.checked;
          }
        } else {
          vals[k] = el.value;
        }
      });

      fieldNodes.forEach(function (item) {
        item.el.hidden = !evalConditionGroup(item.field.conditionGroup, vals);
      });
      docNodes.forEach(function (item) {
        item.el.hidden = !evalConditionGroup(item.doc.conditionGroup, vals);
      });
    }

    previewForm.addEventListener("input", refreshPreviewConditions);
    previewForm.addEventListener("change", refreshPreviewConditions);
    refreshPreviewConditions();

    var editBtn = document.createElement("a");
    editBtn.className = "us-btn us-btn-primary us-btn-sm";
    editBtn.href = "/preview/admin/forms/" + encodeURIComponent(form.slug) + "/";
    editBtn.textContent = "Edit in Form Builder";

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "us-btn us-btn-secondary us-btn-sm";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", function () { closeModal("usFbPreviewModal"); });

    footEl.appendChild(closeBtn);
    footEl.appendChild(editBtn);
    openModal("usFbPreviewModal");
  }

  function openVersionsModal(form) {
    var titleEl = document.getElementById("usFbVersionsModalTitle");
    var bodyEl = document.getElementById("usFbVersionsModalBody");
    if (!titleEl || !bodyEl) return;

    titleEl.textContent = "Version History · " + form.formTitle;
    bodyEl.textContent = "";

    var ul = document.createElement("ul");
    ul.className = "us-fb-version-list";

    (form.versions || []).forEach(function (ver) {
      var li = document.createElement("li");
      li.className = "us-fb-version-item";

      var info = document.createElement("div");
      info.className = "us-fb-version-info";
      var row = document.createElement("div");
      row.className = "us-fb-builder-meta";
      var vTag = document.createElement("span");
      vTag.className = "us-fb-version-tag";
      vTag.textContent = ver.versionNumber;
      var sBadge = document.createElement("span");
      sBadge.className = "us-fb-status-badge " + statusBadgeClass(ver.status);
      sBadge.textContent = ver.status;
      row.appendChild(vTag);
      row.appendChild(sBadge);

      var summaryP = document.createElement("p");
      summaryP.textContent = ver.changeSummary;

      var metaDiv = document.createElement("div");
      metaDiv.className = "us-fb-version-meta";
      metaDiv.textContent = ver.updatedAt + " · " + ver.updatedBy + " · " + ver.fieldCount + " fields, " + ver.documentCount + " docs";

      info.appendChild(row);
      info.appendChild(summaryP);
      info.appendChild(metaDiv);

      var actions = document.createElement("div");
      actions.className = "us-fb-row-actions";
      if (ver.status === "DRAFT") {
        var pubBtn = document.createElement("button");
        pubBtn.type = "button";
        pubBtn.className = "us-fb-mini-btn is-primary";
        pubBtn.textContent = "Publish Draft (Preview)";
        pubBtn.addEventListener("click", function () {
          form.versions.forEach(function (v) {
            if (v.status === "PUBLISHED") v.status = "ARCHIVED";
          });
          ver.status = "PUBLISHED";
          form.status = "PUBLISHED";
          form.currentVersion = ver.versionNumber;
          form.updatedAt = "Just now (Preview)";
          persistFormsState();
          renderTable();
          openVersionsModal(form);
          showNotice("Published " + form.formTitle + " (" + ver.versionNumber + ") in synthetic preview state.");
        });
        actions.appendChild(pubBtn);
      }

      li.appendChild(info);
      li.appendChild(actions);
      ul.appendChild(li);
    });

    bodyEl.appendChild(ul);
    openModal("usFbVersionsModal");
  }

  tbodyEl.addEventListener("click", function (event) {
    var btn = event.target.closest("button[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    var slug = btn.getAttribute("data-slug");
    var form = findForm(slug);
    if (!form) return;

    if (action === "preview") {
      openFormPreviewModal(form);
    } else if (action === "versions") {
      openVersionsModal(form);
    } else if (action === "duplicate") {
      var copy = cloneJson(form);
      var suffix = Math.floor(100 + Math.random() * 900);
      copy.slug = form.slug + "-copy-" + suffix;
      copy.formTitle = form.formTitle + " (Copy)";
      copy.status = "DRAFT";
      copy.currentVersion = "v1.0";
      copy.updatedAt = "Just now (Preview)";
      copy.versions = [
        {
          versionNumber: "v1.0",
          status: "DRAFT",
          updatedAt: "Just now (Preview)",
          updatedBy: "Admin Studio (Preview)",
          changeSummary: "Duplicated from " + form.formTitle + " (" + form.currentVersion + ")",
          fieldCount: (copy.fields || []).length,
          documentCount: (copy.documents || []).length,
        },
      ];
      formsState.unshift(copy);
      persistFormsState();
      renderTable();
      showNotice("Duplicated \"" + form.formTitle + "\" as a new Draft (" + copy.slug + ") in preview state.");
    } else if (action === "archive") {
      pendingArchiveSlug = slug;
      var msgEl = document.getElementById("usFbArchiveModalMessage");
      var titleEl = document.getElementById("usFbArchiveModalTitle");
      if (titleEl) {
        titleEl.textContent = form.status === "ARCHIVED" ? "Restore Archived Form" : "Archive Service Form";
      }
      if (msgEl) {
        msgEl.textContent = form.status === "ARCHIVED"
          ? "Restore \"" + form.formTitle + "\" back to DRAFT status in synthetic preview state?"
          : "Archive \"" + form.formTitle + "\"? Archived forms remain preserved in version history and can be restored anytime.";
      }
      openModal("usFbArchiveModal");
    }
  });

  var confirmArchiveBtn = document.getElementById("usFbConfirmArchiveBtn");
  if (confirmArchiveBtn) {
    confirmArchiveBtn.addEventListener("click", function () {
      if (!pendingArchiveSlug) return;
      var form = findForm(pendingArchiveSlug);
      if (form) {
        if (form.status === "ARCHIVED") {
          form.status = "DRAFT";
          if (form.versions && form.versions[0]) form.versions[0].status = "DRAFT";
          showNotice("Restored \"" + form.formTitle + "\" to Draft status (preview).");
        } else {
          form.status = "ARCHIVED";
          if (form.versions && form.versions[0]) form.versions[0].status = "ARCHIVED";
          showNotice("Archived \"" + form.formTitle + "\" (preview).");
        }
        form.updatedAt = "Just now (Preview)";
        persistFormsState();
        renderTable();
      }
      pendingArchiveSlug = null;
      closeModal("usFbArchiveModal");
    });
  }

  if (searchInput) searchInput.addEventListener("input", renderTable);
  if (categorySelect) categorySelect.addEventListener("change", renderTable);
  if (statusSelect) statusSelect.addEventListener("change", renderTable);
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", function () {
      if (searchInput) searchInput.value = "";
      if (categorySelect) categorySelect.value = "ALL";
      if (statusSelect) statusSelect.value = "ALL";
      renderTable();
    });
  }

  if (resetStoreBtn) {
    resetStoreBtn.addEventListener("click", function () {
      try { window.sessionStorage.removeItem(STORAGE_KEY); } catch (_err) {}
      formsState = cloneJson(baseForms);
      renderTable();
      if (noticeBarEl) noticeBarEl.hidden = true;
    });
  }

  renderTable();
})();
