(function () {
  var dataEl = document.getElementById("usAdminPricingData");
  if (!dataEl) return;

  var initialPayload = {};
  try {
    initialPayload = JSON.parse(dataEl.textContent || "{}");
  } catch (_err) {
    initialPayload = {};
  }

  function cloneData(val) {
    return JSON.parse(JSON.stringify(val));
  }

  var records = cloneData(initialPayload.records || []);
  var snapshots = cloneData(initialPayload.snapshots || []);
  var documentPackages = cloneData(initialPayload.documentPackages || []);
  var statusCatalog = initialPayload.statusCatalog || {};
  var selectedSlug = records[0] ? records[0].slug : "";
  var selectedAppRef = documentPackages[0] ? documentPackages[0].applicationRef : "";
  var pendingReplaceTarget = null;
  var pendingAckFileMeta = null;

  var searchInput = document.getElementById("usPricingSearchInput");
  var categoryFilter = document.getElementById("usPricingCategoryFilter");
  var clearFiltersBtn = document.getElementById("usPricingClearFiltersBtn");
  var tableBody = document.getElementById("usPricingTableBody");
  var countLabel = document.getElementById("usPricingCountLabel");
  var toastEl = document.getElementById("usPricingToast");
  var toastTextEl = document.getElementById("usPricingToastText");
  var resetAllBtn = document.getElementById("usPricingResetAllBtn");

  var titleEl = document.getElementById("usPrSelectedServiceTitle");
  var metaEl = document.getElementById("usPrSelectedServiceMeta");
  var govInput = document.getElementById("usPrGovFee");
  var assistInput = document.getElementById("usPrAssistFee");
  var providerInput = document.getElementById("usPrProviderCost");
  var availabilitySelect = document.getElementById("usPrAvailability");
  var effectiveDateInput = document.getElementById("usPrEffectiveDate");
  var discountAmountInput = document.getElementById("usPrDiscountAmount");
  var discountActiveInput = document.getElementById("usPrDiscountActive");
  var optionalListEl = document.getElementById("usPrOptionalList");
  var addOptionalBtn = document.getElementById("usPrAddOptionalBtn");
  var taxEnabledInput = document.getElementById("usPrTaxEnabled");
  var taxLabelInput = document.getElementById("usPrTaxLabel");
  var taxAmountInput = document.getElementById("usPrTaxAmount");
  var marginValueEl = document.getElementById("usPrMarginValue");
  var customerTotalValueEl = document.getElementById("usPrCustomerTotalValue");
  var reasonInput = document.getElementById("usPrChangeReason");
  var reasonErrorEl = document.getElementById("usPrReasonError");
  var publishBtn = document.getElementById("usPrPublishBtn");
  var historyBody = document.getElementById("usPrHistoryBody");
  var snapshotGrid = document.getElementById("usPrSnapshotGrid");

  var previewServiceNameEl = document.getElementById("usPrPreviewServiceName");
  var previewGovNoteEl = document.getElementById("usPrPreviewGovNote");
  var custGovEl = document.getElementById("usPrCustGov");
  var custAssistEl = document.getElementById("usPrCustAssist");
  var custOptRow = document.getElementById("usPrCustOptRow");
  var custOptLabels = document.getElementById("usPrCustOptLabels");
  var custOptEl = document.getElementById("usPrCustOpt");
  var custDiscRow = document.getElementById("usPrCustDiscRow");
  var custDiscLabel = document.getElementById("usPrCustDiscLabel");
  var custDiscEl = document.getElementById("usPrCustDisc");
  var custTaxRow = document.getElementById("usPrCustTaxRow");
  var custTaxLabel = document.getElementById("usPrCustTaxLabel");
  var custTaxEl = document.getElementById("usPrCustTax");
  var custTotalEl = document.getElementById("usPrCustTotal");

  var confirmModal = document.getElementById("usPrConfirmModal");
  var confirmSummary = document.getElementById("usPrConfirmModalSummary");
  var confirmPublishBtn = document.getElementById("usPrConfirmPublishBtn");

  function rupeesToPaise(val) {
    var num = Number(val);
    if (!Number.isFinite(num) || num < 0) return 0;
    return Math.round(num * 100);
  }

  function formatPaise(paise) {
    var safe = Math.round(Number.isFinite(Number(paise)) ? Number(paise) : 0);
    var sign = safe < 0 ? "-" : "";
    var abs = Math.abs(safe);
    var r = Math.floor(abs / 100);
    var p = abs % 100;
    return sign + "₹" + r + "." + String(p).padStart(2, "0");
  }

  function getSelectedRecord() {
    return records.find(function (r) { return r.slug === selectedSlug; }) || records[0];
  }

  function showToast(msg) {
    if (!toastEl || !toastTextEl) return;
    toastTextEl.textContent = msg;
    toastEl.hidden = false;
  }

  function computeDraftPricing(rec) {
    var govPaise = rupeesToPaise(govInput ? govInput.value : rec.governmentFeePaise / 100);
    var assistPaise = rupeesToPaise(assistInput ? assistInput.value : rec.assistanceFeePaise / 100);
    var providerPaise = rupeesToPaise(providerInput ? providerInput.value : rec.providerCostPaise / 100);

    var optionalPaise = 0;
    var optionalLabels = [];
    (rec.optionalCharges || []).forEach(function (opt) {
      if (opt.selectedByDefault) {
        optionalPaise += Math.max(0, Math.round(Number(opt.amountPaise) || 0));
        optionalLabels.push(opt.label);
      }
    });

    var discountActive = Boolean(discountActiveInput && discountActiveInput.checked);
    var discountPaise = discountActive ? rupeesToPaise(discountAmountInput ? discountAmountInput.value : 0) : 0;

    var taxEnabled = Boolean(taxEnabledInput && taxEnabledInput.checked);
    var taxPaise = taxEnabled ? rupeesToPaise(taxAmountInput ? taxAmountInput.value : 0) : 0;

    var customerTotalPaise = Math.max(0, govPaise + assistPaise + optionalPaise + taxPaise - discountPaise);
    var netStoreRevenuePaise = Math.max(0, assistPaise + optionalPaise - discountPaise);
    var marginPaise = netStoreRevenuePaise - providerPaise;
    var marginPct = netStoreRevenuePaise > 0 ? Math.round((marginPaise / netStoreRevenuePaise) * 100) : 0;

    return {
      govPaise: govPaise,
      assistPaise: assistPaise,
      providerPaise: providerPaise,
      optionalPaise: optionalPaise,
      optionalLabels: optionalLabels,
      discountActive: discountActive,
      discountPaise: discountPaise,
      taxEnabled: taxEnabled,
      taxPaise: taxPaise,
      customerTotalPaise: customerTotalPaise,
      marginPaise: marginPaise,
      marginPct: marginPct,
    };
  }

  function renderCustomerAndMarginPreview() {
    var rec = getSelectedRecord();
    if (!rec) return;
    var calc = computeDraftPricing(rec);

    if (marginValueEl) {
      marginValueEl.textContent = formatPaise(calc.marginPaise) + " (" + calc.marginPct + "%)";
    }
    if (customerTotalValueEl) {
      customerTotalValueEl.textContent = formatPaise(calc.customerTotalPaise);
    }

    if (previewServiceNameEl) previewServiceNameEl.textContent = rec.serviceName;
    if (previewGovNoteEl) previewGovNoteEl.textContent = rec.governmentFeeNote || "";
    if (custGovEl) custGovEl.textContent = formatPaise(calc.govPaise);
    if (custAssistEl) custAssistEl.textContent = formatPaise(calc.assistPaise);

    if (custOptRow) {
      custOptRow.hidden = calc.optionalPaise <= 0;
      if (custOptLabels) custOptLabels.textContent = calc.optionalLabels.join(", ");
      if (custOptEl) custOptEl.textContent = formatPaise(calc.optionalPaise);
    }
    if (custDiscRow) {
      custDiscRow.hidden = calc.discountPaise <= 0;
      if (custDiscLabel) custDiscLabel.textContent = rec.discount ? rec.discount.label : "Discount";
      if (custDiscEl) custDiscEl.textContent = "-" + formatPaise(calc.discountPaise);
    }
    if (custTaxRow) {
      custTaxRow.hidden = !calc.taxEnabled;
      if (custTaxLabel && taxLabelInput) custTaxLabel.textContent = taxLabelInput.value.trim() || "Applicable Taxes";
      if (custTaxEl) custTaxEl.textContent = formatPaise(calc.taxPaise);
    }
    if (custTotalEl) custTotalEl.textContent = formatPaise(calc.customerTotalPaise);
  }

  function renderOptionalList(rec) {
    if (!optionalListEl) return;
    optionalListEl.textContent = "";
    if (!rec.optionalCharges || rec.optionalCharges.length === 0) {
      var emptyP = document.createElement("p");
      emptyP.className = "us-app-field-desc";
      emptyP.textContent = "No optional charges configured for this service.";
      optionalListEl.appendChild(emptyP);
      return;
    }

    rec.optionalCharges.forEach(function (opt, idx) {
      var row = document.createElement("div");
      row.className = "us-pr-optional-row";

      var checkWrap = document.createElement("label");
      checkWrap.className = "us-pr-check-inline";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(opt.selectedByDefault);
      cb.setAttribute("aria-label", "Preview " + opt.label);
      cb.addEventListener("change", function () {
        opt.selectedByDefault = cb.checked;
        renderCustomerAndMarginPreview();
      });
      var cbSpan = document.createElement("span");
      cbSpan.textContent = "Preview";
      checkWrap.appendChild(cb);
      checkWrap.appendChild(cbSpan);

      var nameInp = document.createElement("input");
      nameInp.type = "text";
      nameInp.className = "us-fb-input";
      nameInp.value = opt.label;
      nameInp.setAttribute("aria-label", "Optional charge label");
      nameInp.addEventListener("input", function () {
        opt.label = nameInp.value.trim() || "Optional Service";
        renderCustomerAndMarginPreview();
      });

      var amtInp = document.createElement("input");
      amtInp.type = "number";
      amtInp.step = "0.01";
      amtInp.min = "0";
      amtInp.className = "us-fb-input us-tabular";
      amtInp.value = (opt.amountPaise / 100).toFixed(2);
      amtInp.setAttribute("aria-label", "Optional charge amount in INR");
      amtInp.addEventListener("input", function () {
        opt.amountPaise = rupeesToPaise(amtInp.value);
        renderCustomerAndMarginPreview();
      });

      var remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.className = "us-fb-mini-btn is-danger";
      remBtn.textContent = "Remove";
      remBtn.addEventListener("click", function () {
        rec.optionalCharges.splice(idx, 1);
        renderOptionalList(rec);
        renderCustomerAndMarginPreview();
      });

      row.appendChild(checkWrap);
      row.appendChild(nameInp);
      row.appendChild(amtInp);
      row.appendChild(remBtn);
      optionalListEl.appendChild(row);
    });
  }

  function renderHistory(rec) {
    if (!historyBody) return;
    historyBody.textContent = "";
    (rec.priceHistory || []).forEach(function (entry) {
      var tr = document.createElement("tr");

      var tdVer = document.createElement("td");
      var verTag = document.createElement("span");
      verTag.className = "us-fb-version-tag";
      verTag.textContent = "v" + entry.version;
      tdVer.appendChild(verTag);

      var tdDate = document.createElement("td");
      tdDate.className = "us-tabular";
      tdDate.textContent = entry.effectiveDate;

      var tdFees = document.createElement("td");
      tdFees.className = "us-tabular";
      tdFees.textContent = formatPaise(entry.governmentFeePaise) + " / " + formatPaise(entry.assistanceFeePaise);

      var tdProv = document.createElement("td");
      tdProv.className = "us-tabular";
      tdProv.textContent = formatPaise(entry.providerCostPaise);

      var tdTot = document.createElement("td");
      tdTot.className = "us-tabular";
      tdTot.textContent = formatPaise(entry.totalPayablePaise) + " (Margin " + formatPaise(entry.estimatedMarginPaise) + ")";

      var tdReason = document.createElement("td");
      tdReason.textContent = entry.reason;

      tr.appendChild(tdVer);
      tr.appendChild(tdDate);
      tr.appendChild(tdFees);
      tr.appendChild(tdProv);
      tr.appendChild(tdTot);
      tr.appendChild(tdReason);
      historyBody.appendChild(tr);
    });
  }

  function loadRecordIntoEditor(slug) {
    selectedSlug = slug;
    var rec = getSelectedRecord();
    if (!rec) return;

    if (titleEl) titleEl.textContent = rec.serviceName;
    if (metaEl) metaEl.textContent = "Active Version: v" + rec.currentVersion + " · Effective " + rec.effectiveDate;
    if (govInput) govInput.value = (rec.governmentFeePaise / 100).toFixed(2);
    if (assistInput) assistInput.value = (rec.assistanceFeePaise / 100).toFixed(2);
    if (providerInput) providerInput.value = (rec.providerCostPaise / 100).toFixed(2);
    if (availabilitySelect) availabilitySelect.value = rec.availabilityStatus;
    if (effectiveDateInput) effectiveDateInput.value = rec.effectiveDate;
    if (discountAmountInput) discountAmountInput.value = ((rec.discount ? rec.discount.amountPaise : 0) / 100).toFixed(2);
    if (discountActiveInput) discountActiveInput.checked = Boolean(rec.discount && rec.discount.active);
    if (taxEnabledInput) taxEnabledInput.checked = Boolean(rec.tax && rec.tax.enabled);
    if (taxLabelInput) taxLabelInput.value = rec.tax ? rec.tax.label : "Applicable Taxes";
    if (taxAmountInput) taxAmountInput.value = ((rec.tax ? rec.tax.amountPaise : 0) / 100).toFixed(2);
    if (reasonInput) reasonInput.value = "";
    if (reasonErrorEl) reasonErrorEl.hidden = true;

    renderOptionalList(rec);
    renderHistory(rec);
    renderCustomerAndMarginPreview();
    renderTable();
  }

  function renderTable() {
    if (!tableBody) return;
    var q = (searchInput ? searchInput.value : "").trim().toLowerCase();
    var cat = categoryFilter ? categoryFilter.value : "ALL";

    var filtered = records.filter(function (rec) {
      var catOk = cat === "ALL" || rec.categoryName === cat;
      var qOk =
        !q ||
        rec.serviceName.toLowerCase().indexOf(q) !== -1 ||
        rec.slug.toLowerCase().indexOf(q) !== -1;
      return catOk && qOk;
    });

    tableBody.textContent = "";
    filtered.forEach(function (rec) {
      var tr = document.createElement("tr");
      if (rec.slug === selectedSlug) tr.className = "is-selected";

      var tdName = document.createElement("td");
      var titleBox = document.createElement("div");
      titleBox.className = "us-fb-form-title-cell";
      var strong = document.createElement("strong");
      strong.textContent = rec.serviceName;
      var codeEl = document.createElement("code");
      codeEl.textContent = rec.slug;
      titleBox.appendChild(strong);
      titleBox.appendChild(codeEl);
      tdName.appendChild(titleBox);

      var tdCat = document.createElement("td");
      var catDiv = document.createElement("div");
      catDiv.textContent = rec.categoryName;
      var availSmall = document.createElement("small");
      availSmall.className = "us-app-req-tag";
      availSmall.textContent = rec.availabilityStatus;
      tdCat.appendChild(catDiv);
      tdCat.appendChild(availSmall);

      var tdVer = document.createElement("td");
      tdVer.className = "us-tabular";
      var verSpan = document.createElement("span");
      verSpan.className = "us-fb-version-tag";
      verSpan.textContent = "v" + rec.currentVersion;
      var dateDiv = document.createElement("div");
      dateDiv.className = "us-app-req-tag";
      dateDiv.textContent = rec.effectiveDate;
      tdVer.appendChild(verSpan);
      tdVer.appendChild(dateDiv);

      var baseCustTotal = rec.governmentFeePaise + rec.assistanceFeePaise + (rec.tax && rec.tax.enabled ? rec.tax.amountPaise : 0);
      var tdCust = document.createElement("td");
      tdCust.className = "us-tabular";
      var custStrong = document.createElement("strong");
      custStrong.textContent = formatPaise(baseCustTotal);
      tdCust.appendChild(custStrong);

      var tdProv = document.createElement("td");
      tdProv.className = "us-tabular";
      tdProv.textContent = formatPaise(rec.providerCostPaise);

      var tdMargin = document.createElement("td");
      tdMargin.className = "us-tabular";
      var marginStrong = document.createElement("strong");
      marginStrong.textContent = formatPaise(rec.assistanceFeePaise - rec.providerCostPaise);
      tdMargin.appendChild(marginStrong);

      var tdAct = document.createElement("td");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "us-fb-mini-btn is-primary";
      btn.textContent = rec.slug === selectedSlug ? "Editing" : "Configure";
      btn.addEventListener("click", function () {
        loadRecordIntoEditor(rec.slug);
      });
      tdAct.appendChild(btn);

      tr.appendChild(tdName);
      tr.appendChild(tdCat);
      tr.appendChild(tdVer);
      tr.appendChild(tdCust);
      tr.appendChild(tdProv);
      tr.appendChild(tdMargin);
      tr.appendChild(tdAct);
      tableBody.appendChild(tr);
    });

    if (countLabel) countLabel.textContent = filtered.length + " services shown";
  }

  function renderSnapshots() {
    if (!snapshotGrid) return;
    snapshotGrid.textContent = "";

    snapshots.forEach(function (snap) {
      var card = document.createElement("article");
      card.className = "us-pr-snapshot-card" + (snap.snapshotBehavior === "EXPIRED_RECALCULATION_REQUIRED" ? " is-expired" : "");
      card.setAttribute("data-snapshot-ref", snap.applicationRef);

      var head = document.createElement("div");
      head.className = "us-pr-snapshot-head";

      var refEl = document.createElement("strong");
      refEl.className = "us-pr-snapshot-ref us-tabular";
      refEl.textContent = snap.applicationRef;

      var statusMeta = statusCatalog[snap.status] || { label: snap.status, tone: "neutral", stageGroup: "" };
      var statusWrap = document.createElement("div");
      statusWrap.className = "us-status-item is-tone-" + statusMeta.tone;
      var chip = document.createElement("span");
      chip.className = "us-status-chip";
      var marker = document.createElement("span");
      marker.className = "us-status-marker";
      marker.setAttribute("aria-hidden", "true");
      var lbl = document.createElement("span");
      lbl.className = "us-status-label";
      lbl.textContent = statusMeta.label;
      chip.appendChild(marker);
      chip.appendChild(lbl);
      statusWrap.appendChild(chip);

      head.appendChild(refEl);
      head.appendChild(statusWrap);

      var title = document.createElement("div");
      title.textContent = snap.applicantDisplayName + " · " + snap.serviceName;

      var dl = document.createElement("dl");
      dl.className = "us-pr-snapshot-dl";

      function addRow(k, v) {
        var r = document.createElement("div");
        var dt = document.createElement("dt");
        dt.textContent = k;
        var dd = document.createElement("dd");
        dd.className = "us-tabular";
        dd.textContent = v;
        r.appendChild(dt);
        r.appendChild(dd);
        dl.appendChild(r);
      }

      addRow("Price Version Snapshot", "v" + snap.quotedVersion);
      addRow("Government Fee", formatPaise(snap.quotedBreakdown.governmentFeePaise));
      addRow("Assistance Fee", formatPaise(snap.quotedBreakdown.assistanceFeePaise));
      addRow("Quoted Total", formatPaise(snap.quotedBreakdown.totalPayablePaise));
      addRow("Quote State", snap.quoteExpiresAt);

      var note = document.createElement("p");
      note.className = "us-pr-snapshot-note";
      note.textContent = snap.snapshotExplanation;

      card.appendChild(head);
      card.appendChild(title);
      card.appendChild(dl);
      card.appendChild(note);

      if (snap.snapshotBehavior === "EXPIRED_RECALCULATION_REQUIRED") {
        var svc = records.find(function (r) { return r.slug === snap.serviceSlug; });
        var latestTotal = svc
          ? svc.governmentFeePaise + svc.assistanceFeePaise + (svc.tax && svc.tax.enabled ? svc.tax.amountPaise : 0)
          : snap.quotedBreakdown.totalPayablePaise;

        var recalcBtn = document.createElement("button");
        recalcBtn.type = "button";
        recalcBtn.className = "us-btn us-btn-secondary us-btn-sm";
        recalcBtn.textContent = "Recalculate at v" + (svc ? svc.currentVersion : snap.quotedVersion) + " (" + formatPaise(latestTotal) + ") & Confirm";
        recalcBtn.addEventListener("click", function () {
          if (!svc) return;
          snap.quotedVersion = svc.currentVersion;
          snap.quotedBreakdown.governmentFeePaise = svc.governmentFeePaise;
          snap.quotedBreakdown.assistanceFeePaise = svc.assistanceFeePaise;
          snap.quotedBreakdown.taxPaise = svc.tax && svc.tax.enabled ? svc.tax.amountPaise : 0;
          snap.quotedBreakdown.totalPayablePaise = Math.max(
            0,
            svc.governmentFeePaise + svc.assistanceFeePaise + snap.quotedBreakdown.taxPaise
          );
          snap.quoteExpiresAt = "Re-quoted & customer-confirmed (Preview)";
          snap.snapshotBehavior = "LOCKED_EXISTING";
          snap.snapshotExplanation =
            "Customer confirmed recalculated quotation at v" + svc.currentVersion + " (" + formatPaise(snap.quotedBreakdown.totalPayablePaise) + ").";
          renderSnapshots();
          showToast("Recalculated expired quote " + snap.applicationRef + " to v" + svc.currentVersion + " after simulated customer confirmation.");
        });
        card.appendChild(recalcBtn);
      }

      snapshotGrid.appendChild(card);
    });
  }

  function closeModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.hidden = true;
  }

  document.querySelectorAll("[data-close-pr-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeModal(btn.getAttribute("data-close-pr-modal"));
    });
  });

  ["usPrConfirmModal", "usAdminDocViewModal", "usAdminReplaceModal"].forEach(function (modalId) {
    var m = document.getElementById(modalId);
    if (!m) return;
    m.addEventListener("click", function (event) {
      if (event.target === m) closeModal(modalId);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    ["usPrConfirmModal", "usAdminDocViewModal", "usAdminReplaceModal"].forEach(closeModal);
  });

  if (addOptionalBtn) {
    addOptionalBtn.addEventListener("click", function () {
      var rec = getSelectedRecord();
      if (!rec) return;
      rec.optionalCharges.push({
        id: "custom-" + Date.now(),
        label: "Additional Preparation Service",
        amountPaise: 2500,
        selectedByDefault: true,
      });
      renderOptionalList(rec);
      renderCustomerAndMarginPreview();
    });
  }

  [govInput, assistInput, providerInput, discountAmountInput, discountActiveInput, taxEnabledInput, taxLabelInput, taxAmountInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener("input", renderCustomerAndMarginPreview);
    el.addEventListener("change", renderCustomerAndMarginPreview);
  });

  if (searchInput) searchInput.addEventListener("input", renderTable);
  if (categoryFilter) categoryFilter.addEventListener("change", renderTable);
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", function () {
      if (searchInput) searchInput.value = "";
      if (categoryFilter) categoryFilter.value = "ALL";
      renderTable();
    });
  }

  if (publishBtn) {
    publishBtn.addEventListener("click", function () {
      var rec = getSelectedRecord();
      if (!rec) return;
      var reason = reasonInput ? reasonInput.value.trim() : "";
      if (!reason) {
        if (reasonErrorEl) reasonErrorEl.hidden = false;
        if (reasonInput) reasonInput.focus();
        return;
      }
      if (reasonErrorEl) reasonErrorEl.hidden = true;
      var calc = computeDraftPricing(rec);
      var nextVersion = rec.currentVersion + 1;
      if (confirmSummary) {
        confirmSummary.textContent =
          "Publish simulated v" + nextVersion + " for " + rec.serviceName +
          " with customer base total " + formatPaise(calc.customerTotalPaise) +
          " (Internal margin " + formatPaise(calc.marginPaise) + ")? Existing submitted applications keep their locked quote; new applications adopt v" + nextVersion + ".";
      }
      if (confirmModal) confirmModal.hidden = false;
    });
  }

  if (confirmPublishBtn) {
    confirmPublishBtn.addEventListener("click", function () {
      var rec = getSelectedRecord();
      if (!rec) return;
      var calc = computeDraftPricing(rec);
      var reason = (reasonInput ? reasonInput.value.trim() : "") || "Simulated preview update";
      var effDate = (effectiveDateInput ? effectiveDateInput.value : "") || rec.effectiveDate;

      rec.currentVersion += 1;
      rec.effectiveDate = effDate;
      rec.availabilityStatus = availabilitySelect ? availabilitySelect.value : rec.availabilityStatus;
      rec.governmentFeePaise = calc.govPaise;
      rec.assistanceFeePaise = calc.assistPaise;
      rec.providerCostPaise = calc.providerPaise;
      rec.discount.amountPaise = rupeesToPaise(discountAmountInput ? discountAmountInput.value : 0);
      rec.discount.active = calc.discountActive;
      rec.tax.enabled = calc.taxEnabled;
      rec.tax.label = (taxLabelInput ? taxLabelInput.value.trim() : "") || rec.tax.label;
      rec.tax.amountPaise = calc.taxPaise;
      rec.lastChangeReason = reason;

      rec.priceHistory.unshift({
        version: rec.currentVersion,
        effectiveDate: effDate,
        governmentFeePaise: calc.govPaise,
        assistanceFeePaise: calc.assistPaise,
        providerCostPaise: calc.providerPaise,
        optionalChargesPaise: calc.optionalPaise,
        discountPaise: calc.discountPaise,
        taxPaise: calc.taxPaise,
        totalPayablePaise: calc.customerTotalPaise,
        estimatedMarginPaise: calc.marginPaise,
        reason: reason,
        updatedBy: "Admin Preview Operator",
        updatedAt: "Simulated preview update",
      });

      snapshots.forEach(function (snap) {
        if (snap.serviceSlug === rec.slug && snap.snapshotBehavior === "FOLLOWS_LATEST") {
          snap.quotedVersion = rec.currentVersion;
          snap.quotedBreakdown.governmentFeePaise = calc.govPaise;
          snap.quotedBreakdown.assistanceFeePaise = calc.assistPaise;
          snap.quotedBreakdown.optionalTotalPaise = calc.optionalPaise;
          snap.quotedBreakdown.discountPaise = calc.discountPaise;
          snap.quotedBreakdown.taxPaise = calc.taxPaise;
          snap.quotedBreakdown.totalPayablePaise = calc.customerTotalPaise;
          snap.snapshotExplanation =
            "Automatically updated to newly published v" + rec.currentVersion + " (" + formatPaise(calc.customerTotalPaise) + "), while existing submitted applications retained their locked quote.";
        }
      });

      closeModal("usPrConfirmModal");
      loadRecordIntoEditor(rec.slug);
      renderSnapshots();
      showToast("Simulated price v" + rec.currentVersion + " published for " + rec.serviceName + ". Existing submitted quotes remain locked.");
    });
  }

  if (resetAllBtn) {
    resetAllBtn.addEventListener("click", function () {
      records = cloneData(initialPayload.records || []);
      snapshots = cloneData(initialPayload.snapshots || []);
      documentPackages = cloneData(initialPayload.documentPackages || []);
      selectedSlug = records[0] ? records[0].slug : "";
      selectedAppRef = documentPackages[0] ? documentPackages[0].applicationRef : "";
      pendingAckFileMeta = null;
      loadRecordIntoEditor(selectedSlug);
      renderSnapshots();
      renderAdminDocumentQueue();
      if (toastEl) toastEl.hidden = true;
    });
  }

  // Stage 16F Frontend Structure: Administrator Document Verification & Acknowledgement Queue
  var docAppListEl = document.getElementById("usAdminDocAppList");
  var docSelectedMetaEl = document.getElementById("usAdminDocSelectedAppMeta");
  var docSelectedTitleEl = document.getElementById("usAdminDocSelectedAppTitle");
  var docConsentBadgeEl = document.getElementById("usAdminDocConsentBadge");
  var docItemsListEl = document.getElementById("usAdminDocItemsList");

  var ackStatusPillEl = document.getElementById("usAdminAckStatusPill");
  var ackSummaryEl = document.getElementById("usAdminAckCurrentSummary");
  var ackRefInput = document.getElementById("usAdminAckRefInput");
  var ackPortalInput = document.getElementById("usAdminAckPortalInput");
  var ackFileInput = document.getElementById("usAdminAckFileInput");
  var ackChooseBtn = document.getElementById("usAdminAckChooseFileBtn");
  var ackSampleBtn = document.getElementById("usAdminAckUseSampleBtn");
  var ackSaveBtn = document.getElementById("usAdminAckSaveBtn");
  var ackRemoveBtn = document.getElementById("usAdminAckRemoveBtn");

  var replaceReasonInput = document.getElementById("usAdminReplaceReasonInput");
  var replaceReasonErr = document.getElementById("usAdminReplaceReasonError");
  var replaceDocLabel = document.getElementById("usAdminReplaceDocLabel");
  var confirmReplaceBtn = document.getElementById("usAdminConfirmReplaceBtn");

  var DOC_STATUS_LABELS = {
    VERIFIED: { label: "Verified", cls: "is-verified" },
    PENDING_VERIFICATION: { label: "Pending Verification", cls: "is-pending" },
    REPLACEMENT_REQUESTED: { label: "Replacement Requested", cls: "is-replacement" },
    MISSING: { label: "Missing", cls: "is-missing" },
  };

  function getSelectedDocPackage() {
    return documentPackages.find(function (p) { return p.applicationRef === selectedAppRef; }) || documentPackages[0];
  }

  function openAdminDocViewer(pkg, doc) {
    var modal = document.getElementById("usAdminDocViewModal");
    if (!modal || !doc) return;
    var statusMeta = DOC_STATUS_LABELS[doc.verificationStatus] || DOC_STATUS_LABELS.PENDING_VERIFICATION;
    var nameEl = document.getElementById("usAdminViewDocName");
    var statusEl = document.getElementById("usAdminViewDocStatus");
    var fileEl = document.getElementById("usAdminViewFileMeta");
    var scanEl = document.getElementById("usAdminViewScanGate");
    var epEl = document.getElementById("usAdminViewEndpoint");
    var noteEl = document.getElementById("usAdminViewOperatorNote");

    if (nameEl) nameEl.textContent = pkg.applicationRef + " · " + doc.title;
    if (statusEl) statusEl.textContent = statusMeta.label;
    if (fileEl) fileEl.textContent = doc.fileName ? (doc.fileName + " (" + (doc.fileSizeLabel || "—") + ")") : "No file uploaded";
    if (scanEl) scanEl.textContent = doc.malwareScanPlaceholder;
    if (epEl) epEl.textContent = doc.secureViewEndpoint;
    if (noteEl) {
      noteEl.textContent =
        (doc.replacementReason ? "Replacement note: " + doc.replacementReason + " · " : "") +
        (doc.operatorNote || "Stage 16F signed viewer stream inactive in preview mode.");
    }
    modal.hidden = false;
  }

  function renderAdminDocumentQueue() {
    if (!docAppListEl || !docItemsListEl || documentPackages.length === 0) return;
    var activePkg = getSelectedDocPackage();
    if (!activePkg) return;
    selectedAppRef = activePkg.applicationRef;

    docAppListEl.textContent = "";
    documentPackages.forEach(function (pkg) {
      var btn = document.createElement("button");
      btn.type = "button";
      var isAppSelected = pkg.applicationRef === selectedAppRef;
      btn.className = "us-admin-doc-app-btn" + (isAppSelected ? " is-selected" : "");
      btn.setAttribute("data-admin-app-ref", pkg.applicationRef);
      btn.setAttribute("aria-pressed", isAppSelected ? "true" : "false");

      var strong = document.createElement("strong");
      strong.textContent = pkg.applicationRef + " · " + pkg.applicantDisplayName;
      var sub = document.createElement("span");
      sub.textContent = pkg.serviceName + " (" + pkg.documents.length + " items)";

      btn.appendChild(strong);
      btn.appendChild(sub);
      btn.addEventListener("click", function () {
        selectedAppRef = pkg.applicationRef;
        pendingAckFileMeta = null;
        renderAdminDocumentQueue();
      });
      docAppListEl.appendChild(btn);
    });

    var appStatusMeta = statusCatalog[activePkg.applicationStatus] || { label: activePkg.applicationStatus };
    if (docSelectedMetaEl) {
      docSelectedMetaEl.textContent = activePkg.applicationRef + " · " + activePkg.serviceName + " · Status: " + appStatusMeta.label;
    }
    if (docSelectedTitleEl) {
      docSelectedTitleEl.textContent = activePkg.applicantDisplayName + " — Submitted Documents";
    }
    if (docConsentBadgeEl) {
      docConsentBadgeEl.textContent = activePkg.manualProcessingConsentConfirmed
        ? "Authorized Manual Processing Consent: Confirmed (" + activePkg.manualProcessingConsentTimestamp + ")"
        : "Authorized Manual Processing Consent: Pending";
    }

    docItemsListEl.textContent = "";
    activePkg.documents.forEach(function (doc) {
      var stMeta = DOC_STATUS_LABELS[doc.verificationStatus] || DOC_STATUS_LABELS.PENDING_VERIFICATION;
      var card = document.createElement("article");
      card.className = "us-admin-doc-card";
      card.setAttribute("data-admin-doc-id", doc.docId);

      var top = document.createElement("div");
      top.className = "us-admin-doc-card-top";

      var titleWrap = document.createElement("div");
      titleWrap.className = "us-review-doc-title-line";
      var h4 = document.createElement("strong");
      h4.textContent = doc.title;
      var reqBadge = document.createElement("span");
      reqBadge.className = "us-app-doc-badge " + (doc.required ? "is-required" : "is-optional");
      reqBadge.textContent = doc.required ? "Mandatory" : "Optional";
      var stBadge = document.createElement("span");
      stBadge.className = "us-doc-verify-pill " + stMeta.cls;
      stBadge.textContent = stMeta.label;
      titleWrap.appendChild(h4);
      titleWrap.appendChild(reqBadge);
      titleWrap.appendChild(stBadge);

      top.appendChild(titleWrap);
      card.appendChild(top);

      var grid = document.createElement("div");
      grid.className = "us-admin-doc-meta-grid";

      function addMeta(label, val) {
        var box = document.createElement("div");
        var sp = document.createElement("span");
        sp.textContent = label;
        var st = document.createElement("strong");
        st.textContent = val;
        box.appendChild(sp);
        box.appendChild(st);
        grid.appendChild(box);
      }

      addMeta("Uploaded File & Size", doc.fileName ? (doc.fileName + " (" + (doc.fileSizeLabel || "—") + ")") : "Missing — Not uploaded");
      addMeta("Format & Timestamp", doc.fileName ? ((doc.mimeType || "Unknown") + " · " + (doc.uploadedAt || "—")) : "Awaiting customer upload");
      addMeta("Security & Malware Gate", doc.malwareScanPlaceholder);
      card.appendChild(grid);

      if (doc.replacementReason || doc.operatorNote) {
        var note = document.createElement("div");
        note.className = "us-review-doc-note";
        note.textContent = doc.replacementReason
          ? "Replacement requested: " + doc.replacementReason
          : doc.operatorNote;
        card.appendChild(note);
      }

      var actions = document.createElement("div");
      actions.className = "us-admin-doc-actions";

      var viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "us-btn us-btn-secondary us-btn-sm";
      viewBtn.textContent = "Secure View";
      viewBtn.disabled = !doc.fileName;
      viewBtn.addEventListener("click", function () {
        openAdminDocViewer(activePkg, doc);
      });

      var dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "us-btn us-btn-secondary us-btn-sm";
      dlBtn.textContent = "Secure Download";
      dlBtn.disabled = !doc.fileName;
      dlBtn.addEventListener("click", function () {
        showToast("Stage 16F secure download endpoint prepared (" + doc.secureDownloadEndpoint + "). Disabled in preview mode.");
      });

      var verifyBtn = document.createElement("button");
      verifyBtn.type = "button";
      verifyBtn.className = "us-btn us-btn-secondary us-btn-sm";
      verifyBtn.textContent = "Mark Verified";
      verifyBtn.disabled = !doc.fileName || doc.verificationStatus === "VERIFIED";
      verifyBtn.addEventListener("click", function () {
        doc.verificationStatus = "VERIFIED";
        doc.replacementReason = "";
        doc.operatorNote = "Verified by administrator in Stage 16C preview.";
        renderAdminDocumentQueue();
        showToast("Marked " + doc.title + " as Verified for " + activePkg.applicationRef + " (Preview).");
      });

      var reqReplaceBtn = document.createElement("button");
      reqReplaceBtn.type = "button";
      reqReplaceBtn.className = "us-btn us-btn-secondary us-btn-sm";
      reqReplaceBtn.textContent = "Request Replacement";
      reqReplaceBtn.addEventListener("click", function () {
        pendingReplaceTarget = { pkg: activePkg, doc: doc };
        if (replaceDocLabel) {
          replaceDocLabel.textContent = activePkg.applicationRef + " · " + doc.title;
        }
        if (replaceReasonInput) replaceReasonInput.value = doc.replacementReason || "";
        if (replaceReasonErr) replaceReasonErr.hidden = true;
        var modal = document.getElementById("usAdminReplaceModal");
        if (modal) modal.hidden = false;
      });

      actions.appendChild(viewBtn);
      actions.appendChild(dlBtn);
      actions.appendChild(verifyBtn);
      actions.appendChild(reqReplaceBtn);
      card.appendChild(actions);

      docItemsListEl.appendChild(card);
    });

    // Official Acknowledgement summary
    var ack = activePkg.officialAcknowledgement;
    if (ackStatusPillEl) {
      ackStatusPillEl.className = "us-doc-verify-pill " + (ack ? "is-verified" : "is-pending");
      ackStatusPillEl.textContent = ack ? "Uploaded (Preview)" : "Not Uploaded";
    }
    if (ackSummaryEl) {
      if (ack) {
        ackSummaryEl.textContent =
          "Attached: " + ack.fileName + " (" + ack.fileSizeLabel + ") · Ref: " + ack.acknowledgementRef + " · " + ack.portalName + " (" + ack.uploadedAt + ")";
      } else if (pendingAckFileMeta) {
        ackSummaryEl.textContent =
          "Selected locally: " + pendingAckFileMeta.fileName + " (" + pendingAckFileMeta.fileSizeLabel + "). Click 'Stage Official Acknowledgement (Preview)' to attach.";
      } else {
        ackSummaryEl.textContent =
          "Attach the official government or portal acknowledgement PDF/receipt once the application has been filed.";
      }
    }
    if (ackRefInput) ackRefInput.value = ack ? ack.acknowledgementRef : (ackRefInput.value || "");
    if (ackPortalInput) ackPortalInput.value = ack ? ack.portalName : (ackPortalInput.value || "");
    if (ackRemoveBtn) ackRemoveBtn.hidden = !ack;
  }

  if (confirmReplaceBtn) {
    confirmReplaceBtn.addEventListener("click", function () {
      if (!pendingReplaceTarget) return;
      var reason = replaceReasonInput ? replaceReasonInput.value.trim() : "";
      if (!reason) {
        if (replaceReasonErr) replaceReasonErr.hidden = false;
        if (replaceReasonInput) replaceReasonInput.focus();
        return;
      }
      if (replaceReasonErr) replaceReasonErr.hidden = true;
      pendingReplaceTarget.doc.verificationStatus = "REPLACEMENT_REQUESTED";
      pendingReplaceTarget.doc.replacementReason = reason;
      pendingReplaceTarget.pkg.applicationStatus = "ADDITIONAL_DETAILS_REQUIRED";
      closeModal("usAdminReplaceModal");
      renderAdminDocumentQueue();
      showToast("Replacement requested for " + pendingReplaceTarget.doc.title + " (" + pendingReplaceTarget.pkg.applicationRef + ").");
      pendingReplaceTarget = null;
    });
  }

  if (ackChooseBtn && ackFileInput) {
    ackChooseBtn.addEventListener("click", function () {
      ackFileInput.click();
    });
    ackFileInput.addEventListener("change", function () {
      if (!ackFileInput.files || !ackFileInput.files[0]) return;
      var f = ackFileInput.files[0];
      var kb = Math.max(1, Math.round(f.size / 1024));
      pendingAckFileMeta = {
        fileName: f.name,
        fileSizeLabel: kb >= 1024 ? (f.size / (1024 * 1024)).toFixed(1) + " MB" : kb + " KB",
      };
      renderAdminDocumentQueue();
    });
  }

  if (ackSampleBtn) {
    ackSampleBtn.addEventListener("click", function () {
      var pkg = getSelectedDocPackage();
      if (!pkg) return;
      pendingAckFileMeta = {
        fileName: "official_ack_" + pkg.applicationRef + "_synthetic.pdf",
        fileSizeLabel: "164 KB",
      };
      if (ackRefInput && !ackRefInput.value.trim()) {
        ackRefInput.value = "PORTAL-ACK-" + pkg.applicationRef.slice(-4) + " (Synthetic)";
      }
      if (ackPortalInput && !ackPortalInput.value.trim()) {
        ackPortalInput.value = "Official Authority Portal (Synthetic Preview)";
      }
      renderAdminDocumentQueue();
    });
  }

  if (ackSaveBtn) {
    ackSaveBtn.addEventListener("click", function () {
      var pkg = getSelectedDocPackage();
      if (!pkg) return;
      var fileMeta = pendingAckFileMeta || {
        fileName: "official_ack_" + pkg.applicationRef + "_synthetic.pdf",
        fileSizeLabel: "164 KB",
      };
      pkg.officialAcknowledgement = {
        fileName: fileMeta.fileName,
        fileSizeLabel: fileMeta.fileSizeLabel,
        acknowledgementRef: (ackRefInput ? ackRefInput.value.trim() : "") || ("ACK-" + pkg.applicationRef + " (Synthetic)"),
        portalName: (ackPortalInput ? ackPortalInput.value.trim() : "") || "Official Authority Portal (Synthetic)",
        uploadedAt: "Staged in preview memory",
      };
      pendingAckFileMeta = null;
      renderAdminDocumentQueue();
      showToast("Staged official acknowledgement receipt for " + pkg.applicationRef + " (Preview only — Stage 16F handles real storage).");
    });
  }

  if (ackRemoveBtn) {
    ackRemoveBtn.addEventListener("click", function () {
      var pkg = getSelectedDocPackage();
      if (!pkg) return;
      pkg.officialAcknowledgement = null;
      pendingAckFileMeta = null;
      if (ackRefInput) ackRefInput.value = "";
      if (ackPortalInput) ackPortalInput.value = "";
      if (ackFileInput) ackFileInput.value = "";
      renderAdminDocumentQueue();
      showToast("Removed preview acknowledgement attachment for " + pkg.applicationRef + ".");
    });
  }

  loadRecordIntoEditor(selectedSlug);
  renderSnapshots();
  renderAdminDocumentQueue();
})();

