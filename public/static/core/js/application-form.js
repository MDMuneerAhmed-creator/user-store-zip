(function () {
  var configEl = document.getElementById("usApplicationPreviewConfig");
  var formEl = document.getElementById("usApplicationForm");
  if (!configEl || !formEl) return;

  var config = {};
  try {
    config = JSON.parse(configEl.textContent || "{}");
  } catch (_err) {
    config = {};
  }

  var TOTAL_STEPS = 6;
  var STEP_TITLES = [
    "",
    "Service information",
    "Applicant details",
    "Required service information",
    "Document requirements",
    "Review application",
    "Payment summary",
  ];
  var currentStep = 1;
  var maxVisitedStep = 1;
  var isDisabledService = config.processingMode === "DISABLED";
  var inMemoryDraft = null;

  var switcherEl = document.getElementById("usAppPreviewSwitcher");
  if (switcherEl) {
    switcherEl.addEventListener("change", function () {
      if (switcherEl.value) window.location.href = switcherEl.value;
    });
  }

  var prevBtn = document.getElementById("usAppPrevBtn");
  var nextBtn = document.getElementById("usAppNextBtn");
  var progressFill = document.getElementById("usAppProgressFill");
  var sidebarStepLabel = document.getElementById("usAppSidebarStepLabel");
  var sidebarDocsCount = document.getElementById("usAppSidebarDocsCount");
  var draftStatusEl = document.getElementById("usAppDraftStatus");
  var stepAlertEl = document.getElementById("usAppStepAlert");
  var stepAlertListEl = document.getElementById("usAppStepAlertList");

  var stagedDocs = {};
  var activePreviewDocId = null;
  var lastPreviewTrigger = null;

  var VERIFY_LABELS = {
    NOT_UPLOADED: { label: "Not Uploaded", cls: "is-missing" },
    PENDING_VERIFICATION: { label: "Pending Verification", cls: "is-pending" },
    VERIFIED: { label: "Verified", cls: "is-verified" },
    REPLACEMENT_REQUESTED: { label: "Replacement Requested", cls: "is-replacement" },
  };

  function getDocStatusMeta(code) {
    return VERIFY_LABELS[code] || VERIFY_LABELS.NOT_UPLOADED;
  }

  function syncCardStatusBadge(card, statusCode) {
    if (!card) return;
    var badge = card.querySelector("[data-doc-status-badge]");
    if (!badge) return;
    var meta = getDocStatusMeta(statusCode);
    badge.className = "us-doc-verify-pill " + meta.cls;
    badge.textContent = meta.label;
  }

  function getFieldValuesMap() {
    var values = {};
    var inputs = formEl.querySelectorAll("[data-input-for]");
    inputs.forEach(function (el) {
      var name = el.getAttribute("data-input-for");
      if (!name) return;
      if (el.type === "radio") {
        if (el.checked) values[name] = el.value;
        else if (!(name in values)) values[name] = "";
      } else if (el.type === "checkbox") {
        if (el.value === "accepted") {
          values[name] = el.checked;
        } else {
          if (!Array.isArray(values[name])) values[name] = [];
          if (el.checked) values[name].push(el.value);
        }
      } else if (el.type === "file") {
        values[name] = el.files && el.files[0] ? el.files[0].name : "";
      } else {
        values[name] = el.value.trim();
      }
    });
    return values;
  }

  function matchesCondition(el, values) {
    var dependsOn = el.getAttribute("data-depends-on");
    if (!dependsOn) return true;
    var currentVal = values[dependsOn];
    var eq = el.getAttribute("data-depends-equals");
    var inAttr = el.getAttribute("data-depends-in");
    var checkedAttr = el.getAttribute("data-depends-checked");

    if (eq !== null) {
      return String(currentVal || "") === eq;
    }
    if (inAttr !== null) {
      var allowed = inAttr.split(",");
      if (Array.isArray(currentVal)) {
        return currentVal.some(function (v) { return allowed.indexOf(v) !== -1; });
      }
      return allowed.indexOf(String(currentVal || "")) !== -1;
    }
    if (checkedAttr !== null) {
      return Boolean(currentVal) === (checkedAttr === "true");
    }
    return Boolean(currentVal);
  }

  function evaluateConditionals() {
    var values = getFieldValuesMap();
    formEl.querySelectorAll("[data-field-container]").forEach(function (container) {
      if (!container.hasAttribute("data-depends-on")) return;
      var visible = matchesCondition(container, values);
      container.hidden = !visible;
      container.querySelectorAll("input, select, textarea").forEach(function (input) {
        input.disabled = !visible;
      });
    });

    document.querySelectorAll("[data-doc-card]").forEach(function (card) {
      if (!card.hasAttribute("data-depends-on")) return;
      var visible = matchesCondition(card, values);
      card.hidden = !visible;
    });

    updatePricingSummary(values);
    updateDocumentCounter();
  }

  function toPaise(rupeesOrPaise, explicitPaise) {
    if (Number.isFinite(Number(explicitPaise))) {
      return Math.max(0, Math.round(Number(explicitPaise)));
    }
    return Math.max(0, Math.round(Number(rupeesOrPaise || 0) * 100));
  }

  function formatPaiseInr(paise) {
    var safe = Math.round(Number.isFinite(Number(paise)) ? Number(paise) : 0);
    var sign = safe < 0 ? "-" : "";
    var abs = Math.abs(safe);
    var rupees = Math.floor(abs / 100);
    var rem = abs % 100;
    return sign + "₹" + rupees + "." + String(rem).padStart(2, "0");
  }

  function updatePricingSummary(values) {
    var pricing = config.pricing || {};
    var govPaise = toPaise(pricing.governmentFee, pricing.governmentFeePaise);
    var assistPaise = toPaise(pricing.assistanceFee, pricing.assistanceFeePaise);
    var taxPaise = toPaise(0, pricing.taxPaise);

    var optionalPaise = 0;
    var optionalLabels = [];
    (pricing.optionalCharges || []).forEach(function (opt) {
      var selected = values[opt.linkedOptionField];
      var isApplied = Array.isArray(selected)
        ? selected.indexOf(opt.linkedOptionValue) !== -1
        : String(selected || "") === String(opt.linkedOptionValue || "");
      if (isApplied) {
        optionalPaise += toPaise(opt.amount, opt.amountPaise);
        optionalLabels.push(opt.label);
      }
    });

    var discountPaise = 0;
    var discountLabels = [];
    (pricing.discounts || []).forEach(function (disc) {
      var cond = disc.condition || {};
      var currentVal = values[cond.field];
      var match = false;
      if (Array.isArray(cond.in)) {
        match = cond.in.indexOf(String(currentVal || "")) !== -1;
      } else if (typeof cond.equals === "string") {
        match = String(currentVal || "") === cond.equals;
      }
      if (match) {
        discountPaise += toPaise(disc.amount, disc.amountPaise);
        discountLabels.push(disc.label);
      }
    });

    var totalPaise = Math.max(0, govPaise + assistPaise + optionalPaise + taxPaise - discountPaise);

    document.querySelectorAll("[data-pricing-summary]").forEach(function (card) {
      var govEl = card.querySelector("[data-pricing-gov]");
      var assistEl = card.querySelector("[data-pricing-assist]");
      var optRow = card.querySelector("[data-pricing-optional-row]");
      var optLabelEl = card.querySelector("[data-pricing-optional-labels]");
      var optValEl = card.querySelector("[data-pricing-optional]");
      var discRow = card.querySelector("[data-pricing-discount-row]");
      var discLabelEl = card.querySelector("[data-pricing-discount-labels]");
      var discValEl = card.querySelector("[data-pricing-discount]");
      var taxRow = card.querySelector("[data-pricing-tax-row]");
      var taxValEl = card.querySelector("[data-pricing-tax]");
      var totalEl = card.querySelector("[data-pricing-total]");

      if (govEl) govEl.textContent = formatPaiseInr(govPaise);
      if (assistEl) assistEl.textContent = formatPaiseInr(assistPaise);
      if (optRow) {
        optRow.hidden = optionalPaise <= 0;
        if (optLabelEl && optionalLabels.length) optLabelEl.textContent = optionalLabels.join(", ");
        if (optValEl) optValEl.textContent = formatPaiseInr(optionalPaise);
      }
      if (discRow) {
        discRow.hidden = discountPaise <= 0;
        if (discLabelEl && discountLabels.length) discLabelEl.textContent = discountLabels.join(", ");
        if (discValEl) discValEl.textContent = "-" + formatPaiseInr(discountPaise);
      }
      if (taxRow) {
        taxRow.hidden = taxPaise <= 0;
        if (taxValEl) taxValEl.textContent = formatPaiseInr(taxPaise);
      }
      if (totalEl) totalEl.textContent = formatPaiseInr(totalPaise);
    });
  }

  function updateDocumentCounter() {
    var visibleCards = Array.from(document.querySelectorAll("[data-doc-card]")).filter(function (c) {
      return !c.hidden;
    });
    var stagedVisible = visibleCards.filter(function (c) {
      return Boolean(stagedDocs[c.getAttribute("data-doc-card")]);
    });
    var summaryEl = document.getElementById("usAppDocChecklistSummary");
    if (summaryEl) {
      summaryEl.textContent = stagedVisible.length + " of " + visibleCards.length + " documents staged";
    }
    if (sidebarDocsCount) {
      sidebarDocsCount.textContent = stagedVisible.length + " of " + visibleCards.length + " staged (preview)";
    }
  }

  function setStepAlert(errors) {
    if (!stepAlertEl || !stepAlertListEl) return;
    stepAlertListEl.textContent = "";
    if (!errors.length) {
      stepAlertEl.hidden = true;
      return;
    }
    errors.forEach(function (err) {
      var li = document.createElement("li");
      li.textContent = err.message;
      stepAlertListEl.appendChild(li);
    });
    stepAlertEl.hidden = false;
    stepAlertEl.focus();
  }

  function clearContainerError(container) {
    var errEl = container.querySelector(".us-app-field-error");
    if (errEl) errEl.hidden = true;
    container.querySelectorAll("input, select, textarea").forEach(function (el) {
      el.setAttribute("aria-invalid", "false");
    });
  }

  function showContainerError(container, customMessage) {
    var errEl = container.querySelector(".us-app-field-error");
    if (errEl) {
      if (customMessage) errEl.textContent = customMessage;
      errEl.hidden = false;
    }
    container.querySelectorAll("input, select, textarea").forEach(function (el) {
      if (!el.disabled) el.setAttribute("aria-invalid", "true");
    });
  }

  function validateStep(stepNum) {
    var errors = [];
    if (stepNum === 2 || stepNum === 3) {
      var containers = formEl.querySelectorAll('[data-field-container][data-field-step="' + stepNum + '"]');
      containers.forEach(function (container) {
        if (container.hidden) {
          clearContainerError(container);
          return;
        }
        var type = container.getAttribute("data-field-type");
        var label = container.getAttribute("data-field-label") || "Field";
        if (type === "section_heading" || type === "info_message") return;

        clearContainerError(container);

        if (type === "address") {
          var addrInputs = Array.from(container.querySelectorAll("input"));
          var firstInvalid = null;
          for (var i = 0; i < addrInputs.length; i++) {
            var inp = addrInputs[i];
            if (inp.hasAttribute("required") && !inp.value.trim()) {
              firstInvalid = inp;
              break;
            }
            if (inp.name.endsWith(".pinCode") && inp.value.trim() && !/^[0-9]{6}$/.test(inp.value.trim())) {
              firstInvalid = inp;
              break;
            }
          }
          if (firstInvalid) {
            showContainerError(container);
            errors.push({ el: firstInvalid, message: label + ": please complete all required address fields with a 6-digit PIN." });
          }
          return;
        }

        if (type === "radio") {
          var radios = Array.from(container.querySelectorAll('input[type="radio"]'));
          var isReq = radios.some(function (r) { return r.hasAttribute("required"); });
          var anyChecked = radios.some(function (r) { return r.checked; });
          if (isReq && !anyChecked) {
            showContainerError(container);
            errors.push({ el: radios[0], message: label + " is required." });
          }
          return;
        }

        if (type === "consent") {
          var cb = container.querySelector('input[type="checkbox"]');
          if (cb && cb.hasAttribute("required") && !cb.checked) {
            showContainerError(container);
            errors.push({ el: cb, message: "Please accept: " + label });
          }
          return;
        }

        if (type === "checkbox" || type === "file") return;

        var input = container.querySelector("input, select, textarea");
        if (!input) return;
        var val = input.value.trim();
        var required = input.hasAttribute("required");
        if (required && !val) {
          showContainerError(container);
          errors.push({ el: input, message: label + " is required." });
          return;
        }
        if (val && type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          showContainerError(container, "Please enter a valid email address.");
          errors.push({ el: input, message: label + " must be a valid email address." });
          return;
        }
        if (val && type === "mobile" && !/^[6-9][0-9]{9}$/.test(val)) {
          showContainerError(container, "Enter a valid 10-digit Indian mobile number starting with 6–9.");
          errors.push({ el: input, message: label + " must be a valid 10-digit mobile number." });
          return;
        }
        if (val && type === "number") {
          var n = Number(val);
          var minAttr = input.getAttribute("min");
          var maxAttr = input.getAttribute("max");
          if (!Number.isFinite(n) || (minAttr !== null && n < Number(minAttr)) || (maxAttr !== null && n > Number(maxAttr))) {
            showContainerError(container);
            errors.push({ el: input, message: label + " is out of allowed range." });
          }
        }
      });
    } else if (stepNum === 4) {
      document.querySelectorAll("[data-doc-card]").forEach(function (card) {
        var errEl = card.querySelector("[data-doc-error]");
        if (errEl) errEl.hidden = true;
        if (card.hidden) return;
        var docId = card.getAttribute("data-doc-card");
        var isRequired = card.getAttribute("data-doc-required") === "true";
        if (isRequired && !stagedDocs[docId]) {
          if (errEl) errEl.hidden = false;
          errors.push({
            el: card.querySelector("[data-doc-browse]") || card,
            message: (card.getAttribute("data-doc-title") || "Document") + " must be staged for preview.",
          });
        }
      });
    } else if (stepNum === 5) {
      document.querySelectorAll("[data-doc-card]").forEach(function (card) {
        if (card.hidden) return;
        var docId = card.getAttribute("data-doc-card");
        var isRequired = card.getAttribute("data-doc-required") === "true";
        if (isRequired && !stagedDocs[docId]) {
          errors.push({
            el: document.getElementById("usReviewDocList") || card,
            message: (card.getAttribute("data-doc-title") || "Required document") + " is missing. Attach or replace it before payment.",
          });
        }
      });
      var manualConsent = document.getElementById("usReviewManualProcessingConsent");
      var manualConsentErr = document.getElementById("usReviewManualConsentError");
      if (manualConsent) {
        if (!manualConsent.checked) {
          if (manualConsentErr) manualConsentErr.hidden = false;
          manualConsent.setAttribute("aria-invalid", "true");
          errors.push({
            el: manualConsent,
            message: "Please confirm customer consent for authorized manual application processing.",
          });
        } else {
          if (manualConsentErr) manualConsentErr.hidden = true;
          manualConsent.setAttribute("aria-invalid", "false");
        }
      }
    }

    setStepAlert(errors);
    return errors.length === 0;
  }

  function maskSensitiveReviewValue(fieldName, type, rawValue) {
    var text = String(rawValue || "").trim();
    if (!text) return "Not provided";
    if (type === "mobile" || /mobile|phone/i.test(fieldName)) {
      if (text.length <= 4) return "••••";
      return "•".repeat(text.length - 4) + text.slice(-4);
    }
    if (type === "email" || /email/i.test(fieldName)) {
      var parts = text.split("@");
      if (parts.length === 2) {
        var local = parts[0];
        var prefix = local.slice(0, Math.min(2, local.length));
        return prefix + "***@" + parts[1];
      }
    }
    if (type === "date" || /dob/i.test(fieldName)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        return "••••-••-" + text.slice(-2);
      }
    }
    if (/aadhaar|pan|account|license|licence/i.test(fieldName)) {
      if (text.length <= 4) return "••••";
      return "•".repeat(text.length - 4) + text.slice(-4);
    }
    return text;
  }

  function populateReviewScreen() {
    var values = getFieldValuesMap();
    var applicantList = document.getElementById("usReviewApplicantFields");
    var serviceList = document.getElementById("usReviewServiceFields");
    var consentStateEl = document.getElementById("usReviewConsentState");
    var docReviewList = document.getElementById("usReviewDocList");

    function appendReviewRow(parent, label, valueText) {
      var wrap = document.createElement("div");
      var dt = document.createElement("dt");
      dt.textContent = label;
      var dd = document.createElement("dd");
      dd.textContent = valueText || "Not provided";
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      parent.appendChild(wrap);
    }

    if (applicantList) applicantList.textContent = "";
    if (serviceList) serviceList.textContent = "";

    var consentAccepted = false;

    formEl.querySelectorAll("[data-field-container]").forEach(function (container) {
      if (container.hidden) return;
      var step = Number(container.getAttribute("data-field-step"));
      var type = container.getAttribute("data-field-type");
      var name = container.getAttribute("data-field-name") || container.getAttribute("data-field-container");
      var label = container.getAttribute("data-field-label") || name;
      if (type === "section_heading" || type === "info_message") return;

      if (type === "consent") {
        consentAccepted = Boolean(values[name]);
        return;
      }

      var target = step === 2 ? applicantList : serviceList;
      if (!target) return;

      if (type === "address") {
        var addrParts = [
          values[name + ".line1"],
          values[name + ".village"],
          values[name + ".district"],
          values[name + ".state"],
          values[name + ".pinCode"],
        ].filter(Boolean);
        appendReviewRow(target, label, addrParts.join(", "));
        return;
      }

      var rawVal = values[name];
      var displayVal = Array.isArray(rawVal)
        ? (rawVal.length ? rawVal.join(", ") : "None selected")
        : maskSensitiveReviewValue(name, type || "", rawVal);
      appendReviewRow(target, label, displayVal || "Not provided");
    });

    if (consentStateEl) {
      consentStateEl.textContent = consentAccepted
        ? "Confirmed (Synthetic preview notice accepted)"
        : "Not yet confirmed";
    }

    if (docReviewList) {
      docReviewList.textContent = "";
      var visibleCards = Array.from(document.querySelectorAll("[data-doc-card]")).filter(function (c) {
        return !c.hidden;
      });
      var requiredCards = visibleCards.filter(function (c) {
        return c.getAttribute("data-doc-required") === "true";
      });
      var requiredStagedCount = requiredCards.filter(function (c) {
        return Boolean(stagedDocs[c.getAttribute("data-doc-card")]);
      }).length;
      var missingRequiredTitles = requiredCards
        .filter(function (c) { return !stagedDocs[c.getAttribute("data-doc-card")]; })
        .map(function (c) { return c.getAttribute("data-doc-title") || c.getAttribute("data-doc-card"); });

      var readinessEl = document.getElementById("usReviewDocReadiness");
      if (readinessEl) {
        readinessEl.textContent =
          requiredStagedCount + " of " + requiredCards.length + " required documents attached (" + visibleCards.length + " total checklist items)";
      }

      var missingBanner = document.getElementById("usReviewMissingDocsBanner");
      var missingText = document.getElementById("usReviewMissingDocsText");
      if (missingBanner) {
        missingBanner.hidden = missingRequiredTitles.length === 0;
        if (missingText && missingRequiredTitles.length > 0) {
          missingText.textContent =
            "Missing: " + missingRequiredTitles.join(", ") + ". Attach files below before proceeding to payment summary.";
        }
      }

      if (visibleCards.length === 0) {
        var emptyLi = document.createElement("li");
        emptyLi.textContent = "No document uploads required for this service preview.";
        docReviewList.appendChild(emptyLi);
      } else {
        visibleCards.forEach(function (card) {
          var docId = card.getAttribute("data-doc-card");
          var title = card.getAttribute("data-doc-title") || docId;
          var isRequired = card.getAttribute("data-doc-required") === "true";
          var staged = stagedDocs[docId];
          var statusCode = staged ? staged.verificationStatus : "NOT_UPLOADED";
          var statusMeta = getDocStatusMeta(statusCode);

          var li = document.createElement("li");
          li.className = "us-review-doc-row" + (!staged && isRequired ? " is-missing-required" : "");
          li.setAttribute("data-review-doc-id", docId || "");

          var infoCol = document.createElement("div");
          infoCol.className = "us-review-doc-info";

          var titleLine = document.createElement("div");
          titleLine.className = "us-review-doc-title-line";
          var strongTitle = document.createElement("strong");
          strongTitle.textContent = title;
          var reqPill = document.createElement("span");
          reqPill.className = "us-app-doc-badge " + (isRequired ? "is-required" : "is-optional");
          reqPill.textContent = isRequired ? "Mandatory" : "Optional";
          var verifyPill = document.createElement("span");
          verifyPill.className = "us-doc-verify-pill " + statusMeta.cls;
          verifyPill.textContent = statusMeta.label;
          titleLine.appendChild(strongTitle);
          titleLine.appendChild(reqPill);
          titleLine.appendChild(verifyPill);

          var metaLine = document.createElement("div");
          metaLine.className = "us-review-doc-meta";
          if (staged) {
            metaLine.textContent = staged.name + " · " + staged.sizeLabel + (staged.mimeLabel ? " · " + staged.mimeLabel : " · Synthetic preview");
          } else {
            metaLine.className = "us-review-doc-meta " + (isRequired ? "is-missing-text" : "");
            metaLine.textContent = isRequired
              ? "Missing document — mandatory before payment submission."
              : "Missing — optional checklist item.";
          }

          infoCol.appendChild(titleLine);
          infoCol.appendChild(metaLine);

          if (staged && staged.verificationNote) {
            var noteEl = document.createElement("div");
            noteEl.className = "us-review-doc-note";
            noteEl.textContent = staged.verificationNote;
            infoCol.appendChild(noteEl);
          }

          var actionsCol = document.createElement("div");
          actionsCol.className = "us-review-doc-actions";

          if (staged) {
            var previewBtn = document.createElement("button");
            previewBtn.type = "button";
            previewBtn.className = "us-btn us-btn-secondary us-btn-sm";
            previewBtn.textContent = "Preview";
            previewBtn.addEventListener("click", function () {
              openDocPreviewModal(docId, previewBtn);
            });
            actionsCol.appendChild(previewBtn);

            var replaceBtn = document.createElement("button");
            replaceBtn.type = "button";
            replaceBtn.className = "us-btn us-btn-secondary us-btn-sm";
            replaceBtn.textContent = "Replace";
            replaceBtn.addEventListener("click", function () {
              var inp = document.querySelector('[data-doc-file-input="' + docId + '"]');
              if (inp) inp.click();
            });
            actionsCol.appendChild(replaceBtn);
          } else {
            var attachBtn = document.createElement("button");
            attachBtn.type = "button";
            attachBtn.className = "us-btn us-btn-secondary us-btn-sm";
            attachBtn.textContent = "Attach File";
            attachBtn.addEventListener("click", function () {
              var inp = document.querySelector('[data-doc-file-input="' + docId + '"]');
              if (inp) inp.click();
            });
            actionsCol.appendChild(attachBtn);

            if (card.getAttribute("data-sample-name")) {
              var sampleBtn = document.createElement("button");
              sampleBtn.type = "button";
              sampleBtn.className = "us-btn us-btn-secondary us-btn-sm";
              sampleBtn.textContent = "Use Sample";
              sampleBtn.addEventListener("click", function () {
                stageDocumentFile(
                  docId,
                  card.getAttribute("data-sample-name") || "sample_preview_document.pdf",
                  card.getAttribute("data-sample-size") || "256 KB",
                  { isSyntheticSample: true }
                );
              });
              actionsCol.appendChild(sampleBtn);
            }
          }

          li.appendChild(infoCol);
          li.appendChild(actionsCol);
          docReviewList.appendChild(li);
        });
      }
    }
  }

  function goToStep(targetStep) {
    if (isDisabledService && targetStep > 1) return;
    if (targetStep < 1 || targetStep > TOTAL_STEPS) return;
    currentStep = targetStep;
    if (targetStep > maxVisitedStep) maxVisitedStep = targetStep;
    setStepAlert([]);

    if (currentStep === 5) populateReviewScreen();

    document.querySelectorAll("[data-step-panel]").forEach(function (panel) {
      var pNum = Number(panel.getAttribute("data-step-panel"));
      var active = pNum === currentStep;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });

    document.querySelectorAll("[data-step-indicator]").forEach(function (item) {
      var sNum = Number(item.getAttribute("data-step-indicator"));
      var btn = item.querySelector("button");
      item.classList.toggle("is-active", sNum === currentStep);
      item.classList.toggle("is-complete", sNum < currentStep);
      if (btn) btn.setAttribute("aria-current", sNum === currentStep ? "step" : "false");
    });

    if (progressFill) {
      progressFill.style.width = ((currentStep / TOTAL_STEPS) * 100).toFixed(4) + "%";
    }
    if (sidebarStepLabel) {
      sidebarStepLabel.textContent = "Step " + currentStep + " of " + TOTAL_STEPS + " · " + (STEP_TITLES[currentStep] || "");
    }
    if (prevBtn) prevBtn.hidden = currentStep === 1;
    if (nextBtn) {
      nextBtn.hidden = currentStep === TOTAL_STEPS;
      nextBtn.textContent = currentStep === 5 ? "Proceed to Payment Summary →" : "Continue →";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      if (!validateStep(currentStep)) return;
      goToStep(currentStep + 1);
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      goToStep(currentStep - 1);
    });
  }

  var paymentBackBtn = document.getElementById("usAppPaymentBackBtn");
  if (paymentBackBtn) {
    paymentBackBtn.addEventListener("click", function () {
      goToStep(5);
    });
  }

  document.querySelectorAll("[data-step-jump]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var dest = Number(btn.getAttribute("data-step-jump"));
      if (isDisabledService && dest > 1) return;
      if (dest <= currentStep || dest <= maxVisitedStep) {
        goToStep(dest);
      } else if (validateStep(currentStep)) {
        goToStep(dest);
      }
    });
  });

  formEl.addEventListener("input", evaluateConditionals);
  formEl.addEventListener("change", function (event) {
    var target = event.target;
    if (target && target.type === "file" && target.closest("[data-inline-file-wrap]")) {
      var noteEl = target.closest("[data-inline-file-wrap]").querySelector("[data-inline-file-status]");
      if (noteEl) {
        if (target.files && target.files[0]) {
          var f = target.files[0];
          noteEl.textContent = "Preview selected: " + f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB · stays local)";
        } else {
          noteEl.textContent = "No preview file selected (files stay strictly in browser memory).";
        }
      }
    }
    evaluateConditionals();
  });

  formEl.addEventListener("submit", function (event) {
    event.preventDefault();
  });

  // Document Dropzone & Simulated Upload Progress
  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "128 KB";
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function openDocPreviewModal(docId, triggerEl) {
    var modal = document.getElementById("usAppDocPreviewModal");
    var card = document.querySelector('[data-doc-card="' + docId + '"]');
    var staged = stagedDocs[docId];
    if (!modal || !card || !staged) return;
    activePreviewDocId = docId;
    lastPreviewTrigger = triggerEl || document.activeElement;

    var reqTitleEl = document.getElementById("usDocModalReqTitle");
    var statusEl = document.getElementById("usDocModalStatus");
    var fileNameEl = document.getElementById("usDocModalFileName");
    var fileSizeEl = document.getElementById("usDocModalFileSize");
    var summaryEl = document.getElementById("usDocModalSummary");

    var statusMeta = getDocStatusMeta(staged.verificationStatus);
    if (reqTitleEl) reqTitleEl.textContent = card.getAttribute("data-doc-title") || docId;
    if (statusEl) statusEl.textContent = statusMeta.label;
    if (fileNameEl) fileNameEl.textContent = staged.name;
    if (fileSizeEl) fileSizeEl.textContent = staged.sizeLabel + (staged.mimeLabel ? " · " + staged.mimeLabel : "");
    if (summaryEl) {
      summaryEl.textContent =
        staged.summary ||
        staged.verificationNote ||
        "Synthetic preview file metadata staged locally in browser memory.";
    }
    modal.hidden = false;
    var closeBtn = document.getElementById("usAppDocPreviewCloseBtn");
    if (closeBtn) closeBtn.focus();
  }

  function closeDocPreviewModal() {
    var modal = document.getElementById("usAppDocPreviewModal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    activePreviewDocId = null;
    if (lastPreviewTrigger && typeof lastPreviewTrigger.focus === "function" && document.contains(lastPreviewTrigger)) {
      lastPreviewTrigger.focus();
    }
    lastPreviewTrigger = null;
  }

  var docPreviewModal = document.getElementById("usAppDocPreviewModal");
  var docPreviewCloseBtn = document.getElementById("usAppDocPreviewCloseBtn");
  var docPreviewDoneBtn = document.getElementById("usDocModalDoneBtn");
  var docPreviewReplaceBtn = document.getElementById("usDocModalReplaceBtn");
  if (docPreviewCloseBtn) docPreviewCloseBtn.addEventListener("click", closeDocPreviewModal);
  if (docPreviewDoneBtn) docPreviewDoneBtn.addEventListener("click", closeDocPreviewModal);
  if (docPreviewModal) {
    docPreviewModal.addEventListener("click", function (event) {
      if (event.target === docPreviewModal) closeDocPreviewModal();
    });
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeDocPreviewModal();
  });
  if (docPreviewReplaceBtn) {
    docPreviewReplaceBtn.addEventListener("click", function () {
      var targetId = activePreviewDocId;
      closeDocPreviewModal();
      if (targetId) {
        var inp = document.querySelector('[data-doc-file-input="' + targetId + '"]');
        if (inp) inp.click();
      }
    });
  }

  function stageDocumentFile(docId, fileName, sizeLabel, options) {
    var opts = options || {};
    var card = document.querySelector('[data-doc-card="' + docId + '"]');
    if (!card) return;
    var idleEl = card.querySelector("[data-doc-idle]");
    var progEl = card.querySelector("[data-doc-progress]");
    var progPct = card.querySelector("[data-doc-progress-pct]");
    var progFill = card.querySelector("[data-doc-progress-fill]");
    var stagedEl = card.querySelector("[data-doc-staged]");
    var nameEl = card.querySelector("[data-doc-file-name]");
    var sizeEl = card.querySelector("[data-doc-file-size]");
    var errEl = card.querySelector("[data-doc-error]");

    if (errEl) errEl.hidden = true;
    if (idleEl) idleEl.hidden = true;
    if (stagedEl) stagedEl.hidden = true;
    if (progEl) progEl.hidden = false;

    var pct = 0;
    if (progPct) progPct.textContent = "0%";
    if (progFill) progFill.style.width = "0%";

    var nextStatus = opts.isSyntheticSample
      ? (card.getAttribute("data-default-verification-status") || "PENDING_VERIFICATION")
      : "PENDING_VERIFICATION";
    var nextNote = opts.isSyntheticSample
      ? (card.getAttribute("data-verification-note") || "Synthetic sample staged for review.")
      : "Selected replacement file awaiting operator verification (Stage 16F).";
    var nextMime = opts.mimeLabel || (opts.isSyntheticSample ? (card.getAttribute("data-sample-mime") || "Synthetic Preview File") : "Local Preview File");
    var nextSummary = opts.isSyntheticSample
      ? (card.getAttribute("data-sample-summary") || "")
      : "Local file staged strictly in browser memory for preview and replacement demo.";

    var timer = window.setInterval(function () {
      pct += 34;
      if (pct >= 100) {
        pct = 100;
        window.clearInterval(timer);
        if (progEl) progEl.hidden = true;
        if (stagedEl) stagedEl.hidden = false;
        if (nameEl) nameEl.textContent = fileName;
        if (sizeEl) sizeEl.textContent = sizeLabel + " · Staged locally (preview only)";
        stagedDocs[docId] = {
          name: fileName,
          sizeLabel: sizeLabel,
          mimeLabel: nextMime,
          summary: nextSummary,
          verificationStatus: nextStatus,
          verificationNote: nextNote,
        };
        syncCardStatusBadge(card, nextStatus);
        updateDocumentCounter();
        if (currentStep === 5) populateReviewScreen();
      } else {
        if (progPct) progPct.textContent = pct + "%";
        if (progFill) progFill.style.width = pct + "%";
      }
    }, 70);
  }

  function removeStagedDocument(docId) {
    var card = document.querySelector('[data-doc-card="' + docId + '"]');
    if (!card) return;
    delete stagedDocs[docId];
    var idleEl = card.querySelector("[data-doc-idle]");
    var stagedEl = card.querySelector("[data-doc-staged]");
    var progEl = card.querySelector("[data-doc-progress]");
    var fileInput = card.querySelector("[data-doc-file-input]");
    if (idleEl) idleEl.hidden = false;
    if (stagedEl) stagedEl.hidden = true;
    if (progEl) progEl.hidden = true;
    if (fileInput) fileInput.value = "";
    syncCardStatusBadge(card, "NOT_UPLOADED");
    updateDocumentCounter();
    if (currentStep === 5) populateReviewScreen();
  }

  document.querySelectorAll("[data-doc-browse]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var docId = btn.getAttribute("data-doc-browse");
      var inp = document.querySelector('[data-doc-file-input="' + docId + '"]');
      if (inp) inp.click();
    });
  });

  document.querySelectorAll("[data-doc-preview]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openDocPreviewModal(btn.getAttribute("data-doc-preview"), btn);
    });
  });

  document.querySelectorAll("[data-doc-file-input]").forEach(function (inp) {
    inp.addEventListener("change", function () {
      if (!inp.files || !inp.files[0]) return;
      var docId = inp.getAttribute("data-doc-file-input");
      var file = inp.files[0];
      stageDocumentFile(docId, file.name, formatFileSize(file.size), {
        mimeLabel: file.type || "Local File",
        isSyntheticSample: false,
      });
    });
  });

  document.querySelectorAll("[data-doc-use-sample]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var docId = btn.getAttribute("data-doc-use-sample");
      var card = document.querySelector('[data-doc-card="' + docId + '"]');
      if (!card) return;
      stageDocumentFile(
        docId,
        card.getAttribute("data-sample-name") || "sample_preview_document.pdf",
        card.getAttribute("data-sample-size") || "256 KB",
        { isSyntheticSample: true }
      );
    });
  });

  document.querySelectorAll("[data-doc-remove]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      removeStagedDocument(btn.getAttribute("data-doc-remove"));
    });
  });

  document.querySelectorAll("[data-dropzone]").forEach(function (zone) {
    var docId = zone.getAttribute("data-dropzone");
    ["dragenter", "dragover"].forEach(function (evtName) {
      zone.addEventListener(evtName, function (e) {
        e.preventDefault();
        zone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach(function (evtName) {
      zone.addEventListener(evtName, function (e) {
        e.preventDefault();
        zone.classList.remove("is-dragover");
      });
    });
    zone.addEventListener("drop", function (e) {
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files[0]) {
        stageDocumentFile(docId, files[0].name, formatFileSize(files[0].size), {
          mimeLabel: files[0].type || "Local File",
          isSyntheticSample: false,
        });
      }
    });
  });

  var attachAllSamplesBtn = document.getElementById("usAppAttachSyntheticDocsBtn");
  if (attachAllSamplesBtn) {
    attachAllSamplesBtn.addEventListener("click", function () {
      document.querySelectorAll("[data-doc-card]").forEach(function (card) {
        if (card.hidden) return;
        var docId = card.getAttribute("data-doc-card");
        stageDocumentFile(
          docId,
          card.getAttribute("data-sample-name") || ("synthetic_" + docId + ".pdf"),
          card.getAttribute("data-sample-size") || "280 KB",
          { isSyntheticSample: true }
        );
      });
    });
  }

  // Apply Preset / Save Draft / Restore Draft / Reset
  function applyFormValues(preset) {
    Object.keys(preset || {}).forEach(function (key) {
      var val = preset[key];
      var elements = formEl.querySelectorAll('[data-input-for="' + key + '"]');
      elements.forEach(function (el) {
        if (el.type === "radio") {
          el.checked = el.value === String(val);
        } else if (el.type === "checkbox") {
          if (el.value === "accepted") el.checked = Boolean(val);
          else el.checked = Array.isArray(val) && val.indexOf(el.value) !== -1;
        } else {
          el.value = String(val);
        }
      });
    });
    evaluateConditionals();
  }

  var fillPresetBtn = document.getElementById("usAppFillPresetBtn");
  if (fillPresetBtn) {
    fillPresetBtn.addEventListener("click", function () {
      applyFormValues(config.preset || {});
      document.querySelectorAll("[data-doc-card]").forEach(function (card) {
        if (card.hidden) return;
        var docId = card.getAttribute("data-doc-card");
        stageDocumentFile(
          docId,
          card.getAttribute("data-sample-name") || ("synthetic_" + docId + ".pdf"),
          card.getAttribute("data-sample-size") || "280 KB",
          { isSyntheticSample: true }
        );
      });
      var manualConsent = document.getElementById("usReviewManualProcessingConsent");
      if (manualConsent) {
        manualConsent.checked = true;
        manualConsent.setAttribute("aria-invalid", "false");
        var err = document.getElementById("usReviewManualConsentError");
        if (err) err.hidden = true;
      }
      if (currentStep === 5) populateReviewScreen();
      if (draftStatusEl) draftStatusEl.textContent = "Synthetic sample loaded (preview only)";
    });
  }

  var manualConsentCheckbox = document.getElementById("usReviewManualProcessingConsent");
  if (manualConsentCheckbox) {
    manualConsentCheckbox.addEventListener("change", function () {
      if (manualConsentCheckbox.checked) {
        var err = document.getElementById("usReviewManualConsentError");
        if (err) err.hidden = true;
        manualConsentCheckbox.setAttribute("aria-invalid", "false");
      }
    });
  }

  var saveDraftBtn = document.getElementById("usAppSaveDraftBtn");
  if (saveDraftBtn) {
    saveDraftBtn.addEventListener("click", function () {
      var savedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      inMemoryDraft = {
        savedAt: savedAt,
        values: getFieldValuesMap(),
        stagedDocs: Object.assign({}, stagedDocs),
        step: currentStep,
      };
      if (draftStatusEl) {
        draftStatusEl.textContent = "Draft saved in page memory at " + savedAt + " (no PII in browser storage)";
      }
    });
  }

  var resetFormBtn = document.getElementById("usAppResetFormBtn");
  if (resetFormBtn) {
    resetFormBtn.addEventListener("click", function () {
      formEl.reset();
      Object.keys(stagedDocs).forEach(removeStagedDocument);
      inMemoryDraft = null;
      var manualErr = document.getElementById("usReviewManualConsentError");
      if (manualErr) manualErr.hidden = true;
      var manualCb = document.getElementById("usReviewManualProcessingConsent");
      if (manualCb) manualCb.setAttribute("aria-invalid", "false");
      evaluateConditionals();
      goToStep(1);
      if (draftStatusEl) draftStatusEl.textContent = "Unsaved preview session";
    });
  }

  evaluateConditionals();
})();
