(function () {
  var bootstrapEl = document.getElementById("usAdminFormBuilderBootstrap");
  var dropStep2 = document.getElementById("usFbDropStep2");
  var dropStep3 = document.getElementById("usFbDropStep3");
  var dropDocs = document.getElementById("usFbDropDocs");
  var inspectorBody = document.getElementById("usFbInspectorBody");
  if (!bootstrapEl || !dropStep2 || !dropStep3 || !dropDocs || !inspectorBody) return;

  var STORAGE_KEY = "userStore_stage16b_forms_preview_v1";
  var bootstrap = {};
  try {
    bootstrap = JSON.parse(bootstrapEl.textContent || "{}");
  } catch (_err) {
    bootstrap = {};
  }

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  var initialForm = cloneJson(bootstrap.formRecord || {});
  var processingModes = bootstrap.processingModes || {};
  var sensitivityLabels = bootstrap.sensitivityLabels || {};
  var isNewForm = Boolean(bootstrap.isNewForm);

  function loadEditableForm() {
    if (!isNewForm) {
      try {
        var raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          var list = JSON.parse(raw);
          if (Array.isArray(list)) {
            var found = list.find(function (item) { return item.slug === initialForm.slug; });
            if (found) return found;
          }
        }
      } catch (_err) {}
    }
    return cloneJson(initialForm);
  }

  var formState = loadEditableForm();
  if (!Array.isArray(formState.fields)) formState.fields = [];
  if (!Array.isArray(formState.documents)) formState.documents = [];
  if (!Array.isArray(formState.versions)) formState.versions = [];

  var selectedTarget = formState.fields[0]
    ? { kind: "field", id: formState.fields[0].id }
    : formState.documents[0]
      ? { kind: "document", id: formState.documents[0].id }
      : null;

  var activeInspectorTab = "properties"; // "properties" | "logic"
  var dragPayload = null;

  var formTitleInput = document.getElementById("usFbFormTitleInput");
  var categoryInput = document.getElementById("usFbCategoryInput");
  var modeInput = document.getElementById("usFbModeInput");
  var topStatusBadge = document.getElementById("usFbTopStatusBadge");
  var topVersionTag = document.getElementById("usFbTopVersionTag");
  var saveStateBadge = document.getElementById("usFbSaveStateBadge");
  var versionCountEl = document.getElementById("usFbVersionCount");
  var archiveToggleBtn = document.getElementById("usFbArchiveToggleBtn");
  var noticeEl = document.getElementById("usFbBuilderNotice");
  var noticeTextEl = document.getElementById("usFbBuilderNoticeText");
  var inspectorHeading = document.getElementById("usFbInspectorHeading");
  var inspectorSub = document.getElementById("usFbInspectorSub");

  function showNotice(msg) {
    if (!noticeEl || !noticeTextEl) return;
    noticeTextEl.textContent = msg;
    noticeEl.hidden = false;
  }

  var dismissNoticeBtn = document.getElementById("usFbDismissNoticeBtn");
  if (dismissNoticeBtn) {
    dismissNoticeBtn.addEventListener("click", function () {
      if (noticeEl) noticeEl.hidden = true;
    });
  }

  function normalizeOrders() {
    formState.fields.forEach(function (f, idx) {
      f.order = idx + 1;
    });
    formState.documents.forEach(function (d, idx) {
      d.order = idx + 1;
    });
  }

  function persistToPreviewStorage(stateLabel) {
    normalizeOrders();
    try {
      var raw = window.sessionStorage.getItem(STORAGE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];
      var idx = list.findIndex(function (item) { return item.slug === formState.slug; });
      if (idx >= 0) {
        list[idx] = cloneJson(formState);
      } else {
        list.unshift(cloneJson(formState));
      }
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_err) {}
    if (saveStateBadge && stateLabel) {
      saveStateBadge.textContent = stateLabel;
    }
  }

  function updateTopBar() {
    var status = formState.status || "DRAFT";
    if (topStatusBadge) {
      topStatusBadge.textContent = status;
      topStatusBadge.className = "us-fb-status-badge " +
        (status === "PUBLISHED" ? "is-published" : status === "DRAFT" ? "is-draft" : "is-archived");
    }
    if (topVersionTag) topVersionTag.textContent = formState.currentVersion || "v1.0";
    if (versionCountEl) versionCountEl.textContent = String((formState.versions || []).length);
    if (archiveToggleBtn) {
      archiveToggleBtn.textContent = status === "ARCHIVED" ? "Restore Draft" : "Archive Form";
    }
    var pageTitleEl = document.getElementById("usFbPageTitle");
    var crumbTitleEl = document.getElementById("usFbBreadcrumbTitle");
    if (pageTitleEl) pageTitleEl.textContent = formState.formTitle;
    if (crumbTitleEl) crumbTitleEl.textContent = formState.formTitle;
  }

  function summarizeCondition(group) {
    if (!group || !Array.isArray(group.rules) || group.rules.length === 0) {
      return "";
    }
    var ops = {
      equals: "equals",
      not_equals: "does not equal",
      contains: "contains",
      is_empty: "is empty",
      is_not_empty: "is not empty",
    };
    var joiner = group.combinator === "OR" ? " OR " : " AND ";
    return group.rules.map(function (r) {
      var opLabel = ops[r.operator] || r.operator;
      if (r.operator === "is_empty" || r.operator === "is_not_empty") {
        return (r.field || "?") + " " + opLabel;
      }
      return (r.field || "?") + " " + opLabel + ' "' + (r.value || "") + '"';
    }).join(joiner);
  }

  function fieldTypeDisplay(type) {
    var map = {
      text: "Short Text",
      textarea: "Long Text",
      email: "Email",
      mobile: "Mobile Number",
      number: "Number",
      date: "Date",
      select: "Dropdown",
      radio: "Radio Buttons",
      checkbox: "Checkboxes",
      address: "Address",
      file: "File Upload",
      consent: "Consent Checkbox",
      section_heading: "Section Heading",
      info_message: "Info Message",
    };
    return map[type] || type;
  }

  function createUniqueIdentifier(baseName) {
    var cleaned = String(baseName || "customField")
      .replace(/[^a-zA-Z0-9_]/g, "_")
      .replace(/^[^a-zA-Z]+/, "f");
    if (!cleaned) cleaned = "customField";
    var candidate = cleaned;
    var counter = 1;
    var existingNames = new Set(formState.fields.map(function (f) { return f.name; }));
    while (existingNames.has(candidate)) {
      counter += 1;
      candidate = cleaned + counter;
    }
    return candidate;
  }

  function createFieldFromPalette(kind, targetStep) {
    if (kind === "document_requirement") {
      var docId = "doc-" + Date.now() + "-" + Math.floor(Math.random() * 100);
      var newDoc = {
        id: docId,
        title: "Supporting Document Requirement",
        description: "Describe the checklist document required from the applicant.",
        required: true,
        allowedFileTypes: ["PDF", "JPG", "PNG"],
        maxFileSizeMb: 2,
        maxFileCount: 1,
        order: formState.documents.length + 1,
        conditionGroup: null,
      };
      formState.documents.push(newDoc);
      selectedTarget = { kind: "document", id: newDoc.id };
      renderAll("Unsaved preview changes");
      return;
    }

    var actualType = kind === "conditional_field" ? "text" : kind;
    var stepNum = targetStep === 2 || targetStep === 3
      ? targetStep
      : (["email", "mobile", "date", "address"].indexOf(actualType) !== -1 ? 2 : 3);

    var baseIdMap = {
      text: "customText",
      textarea: "additionalRemarks",
      email: "contactEmail",
      mobile: "contactMobile",
      number: "declaredAmount",
      date: "effectiveDate",
      select: "serviceOption",
      radio: "applicationType",
      checkbox: "optionalServices",
      address: "correspondenceAddress",
      file: "supportingAttachment",
      consent: "applicantDeclaration",
      section_heading: "sectionHeading",
      info_message: "guidanceBanner",
      conditional_field: "dependentDetail",
    };

    var name = createUniqueIdentifier(baseIdMap[kind] || "field");
    var id = name + "_" + Math.floor(100 + Math.random() * 900);

    var defaultCondition = null;
    if (kind === "conditional_field") {
      var triggerField = formState.fields.find(function (f) {
        return f.type === "select" || f.type === "radio" || f.type === "text";
      });
      var firstOpt = triggerField && triggerField.options && triggerField.options[0]
        ? triggerField.options[0].value
        : "yes";
      defaultCondition = {
        combinator: "AND",
        rules: [
          {
            id: id + "_r1",
            field: triggerField ? triggerField.name : "applicantCategory",
            operator: "equals",
            value: firstOpt,
          },
        ],
      };
    }

    var labelMap = {
      text: "New Short Text Field",
      textarea: "Detailed Notes / Remarks",
      email: "Email Address",
      mobile: "Mobile Number",
      number: "Numeric Value",
      date: "Select Date",
      select: "Dropdown Choice",
      radio: "Select One Option",
      checkbox: "Select Applicable Options",
      address: "Residential Address",
      file: "Supporting Attachment",
      consent: "I confirm these preview details are accurate.",
      section_heading: "New Section Heading",
      info_message: "Helpful Applicant Notice",
      conditional_field: "Conditional Supporting Detail",
    };

    var newField = {
      id: id,
      name: name,
      step: stepNum,
      type: actualType,
      label: labelMap[kind] || "New Field",
      placeholder: "",
      description: kind === "info_message" ? "Helpful guidance for applicants." : "",
      required: actualType !== "section_heading" && actualType !== "info_message",
      minLength: undefined,
      maxLength: actualType === "textarea" ? 300 : actualType === "text" ? 120 : undefined,
      min: undefined,
      max: undefined,
      options: (actualType === "select" || actualType === "radio" || actualType === "checkbox")
        ? [
            { value: "option_1", label: "Option 1" },
            { value: "option_2", label: "Option 2" },
          ]
        : [],
      defaultValue: "",
      order: formState.fields.length + 1,
      validationMessage: "Please complete this field.",
      fullWidth: ["section_heading", "info_message", "textarea", "radio", "checkbox", "address", "file", "consent"].indexOf(actualType) !== -1,
      sensitivity: actualType === "email" || actualType === "mobile" || actualType === "address"
        ? "PII_STANDARD"
        : actualType === "file"
          ? "RESTRICTED_IDENTITY"
          : "PUBLIC",
      conditionGroup: defaultCondition,
    };

    formState.fields.push(newField);
    selectedTarget = { kind: "field", id: newField.id };
    if (kind === "conditional_field") activeInspectorTab = "logic";
    renderAll("Unsaved preview changes");
  }

  function getSelectedField() {
    if (!selectedTarget || selectedTarget.kind !== "field") return null;
    return formState.fields.find(function (f) { return f.id === selectedTarget.id; }) || null;
  }

  function getSelectedDocument() {
    if (!selectedTarget || selectedTarget.kind !== "document") return null;
    return formState.documents.find(function (d) { return d.id === selectedTarget.id; }) || null;
  }

  function moveFieldInStep(fieldId, stepNum, direction) {
    var stepIndices = [];
    formState.fields.forEach(function (f, idx) {
      if (f.step === stepNum) stepIndices.push(idx);
    });
    var globalIdx = formState.fields.findIndex(function (f) { return f.id === fieldId; });
    var posInStep = stepIndices.indexOf(globalIdx);
    if (posInStep === -1) return;
    var swapPos = posInStep + direction;
    if (swapPos < 0 || swapPos >= stepIndices.length) return;
    var targetIdx = stepIndices[swapPos];
    var temp = formState.fields[globalIdx];
    formState.fields[globalIdx] = formState.fields[targetIdx];
    formState.fields[targetIdx] = temp;
    renderAll("Unsaved preview changes");
  }

  function moveDocument(docId, direction) {
    var idx = formState.documents.findIndex(function (d) { return d.id === docId; });
    var nextIdx = idx + direction;
    if (idx === -1 || nextIdx < 0 || nextIdx >= formState.documents.length) return;
    var temp = formState.documents[idx];
    formState.documents[idx] = formState.documents[nextIdx];
    formState.documents[nextIdx] = temp;
    renderAll("Unsaved preview changes");
  }

  function renderFieldCard(field, stepIndex, stepTotal) {
    var card = document.createElement("div");
    var isSelected = selectedTarget && selectedTarget.kind === "field" && selectedTarget.id === field.id;
    card.className = "us-fb-canvas-card" + (isSelected ? " is-selected" : "");
    card.setAttribute("draggable", "true");
    card.setAttribute("data-canvas-field", field.id);
    card.setAttribute("tabindex", "0");

    var topRow = document.createElement("div");
    topRow.className = "us-fb-card-top";

    var main = document.createElement("div");
    main.className = "us-fb-card-main";

    var handle = document.createElement("span");
    handle.className = "us-fb-drag-handle";
    handle.setAttribute("aria-hidden", "true");
    handle.textContent = "::";

    var titleWrap = document.createElement("div");
    titleWrap.className = "us-fb-card-title-wrap";
    var strong = document.createElement("strong");
    strong.textContent = field.label || "(Untitled field)";

    var metaLine = document.createElement("div");
    metaLine.className = "us-fb-card-meta-line";

    var typeChip = document.createElement("span");
    typeChip.className = "us-fb-chip";
    typeChip.textContent = fieldTypeDisplay(field.type);
    metaLine.appendChild(typeChip);

    var idChip = document.createElement("code");
    idChip.className = "us-fb-chip";
    idChip.textContent = field.name;
    metaLine.appendChild(idChip);

    if (field.required) {
      var reqChip = document.createElement("span");
      reqChip.className = "us-fb-chip is-required";
      reqChip.textContent = "Required";
      metaLine.appendChild(reqChip);
    }

    var sensMeta = sensitivityLabels[field.sensitivity] || { label: field.sensitivity, badgeTone: "neutral" };
    var sensChip = document.createElement("span");
    sensChip.className = "us-fb-chip is-sens-" + sensMeta.badgeTone;
    sensChip.textContent = sensMeta.label;
    metaLine.appendChild(sensChip);

    var condText = summarizeCondition(field.conditionGroup);
    if (condText) {
      var logicChip = document.createElement("span");
      logicChip.className = "us-fb-chip is-logic";
      logicChip.textContent = "Conditional";
      metaLine.appendChild(logicChip);
    }

    titleWrap.appendChild(strong);
    titleWrap.appendChild(metaLine);
    main.appendChild(handle);
    main.appendChild(titleWrap);

    var controls = document.createElement("div");
    controls.className = "us-fb-card-controls";

    var upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "us-fb-icon-action";
    upBtn.textContent = "↑";
    upBtn.setAttribute("aria-label", "Move " + field.label + " up");
    upBtn.disabled = stepIndex === 0;
    upBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      moveFieldInStep(field.id, field.step, -1);
    });

    var downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "us-fb-icon-action";
    downBtn.textContent = "↓";
    downBtn.setAttribute("aria-label", "Move " + field.label + " down");
    downBtn.disabled = stepIndex === stepTotal - 1;
    downBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      moveFieldInStep(field.id, field.step, 1);
    });

    var dupBtn = document.createElement("button");
    dupBtn.type = "button";
    dupBtn.className = "us-fb-icon-action";
    dupBtn.textContent = "+";
    dupBtn.setAttribute("title", "Duplicate field");
    dupBtn.setAttribute("aria-label", "Duplicate " + field.label);
    dupBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var copy = cloneJson(field);
      copy.name = createUniqueIdentifier(field.name + "_copy");
      copy.id = copy.name + "_" + Math.floor(100 + Math.random() * 900);
      copy.label = field.label + " (Copy)";
      var idx = formState.fields.findIndex(function (f) { return f.id === field.id; });
      formState.fields.splice(idx + 1, 0, copy);
      selectedTarget = { kind: "field", id: copy.id };
      renderAll("Unsaved preview changes");
    });

    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "us-fb-icon-action is-danger";
    delBtn.textContent = "×";
    delBtn.setAttribute("title", "Remove field");
    delBtn.setAttribute("aria-label", "Remove " + field.label);
    delBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      formState.fields = formState.fields.filter(function (f) { return f.id !== field.id; });
      if (selectedTarget && selectedTarget.id === field.id) {
        selectedTarget = formState.fields[0] ? { kind: "field", id: formState.fields[0].id } : null;
      }
      renderAll("Unsaved preview changes");
    });

    controls.appendChild(upBtn);
    controls.appendChild(downBtn);
    controls.appendChild(dupBtn);
    controls.appendChild(delBtn);

    topRow.appendChild(main);
    topRow.appendChild(controls);
    card.appendChild(topRow);

    if (condText) {
      var condBanner = document.createElement("p");
      condBanner.className = "us-fb-card-condition-preview";
      condBanner.textContent = "Show when: " + condText;
      card.appendChild(condBanner);
    }

    card.addEventListener("click", function () {
      selectedTarget = { kind: "field", id: field.id };
      renderCanvas();
      renderInspector();
    });

    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectedTarget = { kind: "field", id: field.id };
        renderCanvas();
        renderInspector();
      }
    });

    card.addEventListener("dragstart", function (e) {
      dragPayload = { source: "canvas-field", id: field.id, step: field.step };
      card.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", field.id);
      }
    });

    card.addEventListener("dragend", function () {
      dragPayload = null;
      card.classList.remove("is-dragging");
    });

    card.addEventListener("dragover", function (e) {
      if (dragPayload && dragPayload.source === "canvas-field" && dragPayload.id !== field.id) {
        e.preventDefault();
      }
    });

    card.addEventListener("drop", function (e) {
      if (dragPayload && dragPayload.source === "canvas-field" && dragPayload.id !== field.id) {
        e.preventDefault();
        e.stopPropagation();
        var fromIdx = formState.fields.findIndex(function (f) { return f.id === dragPayload.id; });
        var toIdx = formState.fields.findIndex(function (f) { return f.id === field.id; });
        if (fromIdx !== -1 && toIdx !== -1) {
          var moved = formState.fields.splice(fromIdx, 1)[0];
          moved.step = field.step;
          var newToIdx = formState.fields.findIndex(function (f) { return f.id === field.id; });
          formState.fields.splice(newToIdx, 0, moved);
          dragPayload = null;
          renderAll("Unsaved preview changes");
        }
      }
    });

    return card;
  }

  function renderDocumentCard(doc, index, total) {
    var card = document.createElement("div");
    var isSelected = selectedTarget && selectedTarget.kind === "document" && selectedTarget.id === doc.id;
    card.className = "us-fb-canvas-card" + (isSelected ? " is-selected" : "");
    card.setAttribute("draggable", "true");
    card.setAttribute("data-canvas-doc", doc.id);
    card.setAttribute("tabindex", "0");

    var topRow = document.createElement("div");
    topRow.className = "us-fb-card-top";

    var main = document.createElement("div");
    main.className = "us-fb-card-main";

    var handle = document.createElement("span");
    handle.className = "us-fb-drag-handle";
    handle.setAttribute("aria-hidden", "true");
    handle.textContent = "::";

    var titleWrap = document.createElement("div");
    titleWrap.className = "us-fb-card-title-wrap";
    var strong = document.createElement("strong");
    strong.textContent = doc.title || "Untitled Document";

    var metaLine = document.createElement("div");
    metaLine.className = "us-fb-card-meta-line";

    var reqChip = document.createElement("span");
    reqChip.className = "us-fb-chip " + (doc.required ? "is-required" : "");
    reqChip.textContent = doc.required ? "Mandatory" : "Optional";
    metaLine.appendChild(reqChip);

    var fmtChip = document.createElement("span");
    fmtChip.className = "us-fb-chip";
    fmtChip.textContent = (doc.allowedFileTypes || []).join(", ") + " · Max " + doc.maxFileSizeMb + " MB · Up to " + doc.maxFileCount + " file(s)";
    metaLine.appendChild(fmtChip);

    var condText = summarizeCondition(doc.conditionGroup);
    if (condText) {
      var condChip = document.createElement("span");
      condChip.className = "us-fb-chip is-logic";
      condChip.textContent = "Conditional";
      metaLine.appendChild(condChip);
    }

    titleWrap.appendChild(strong);
    titleWrap.appendChild(metaLine);
    main.appendChild(handle);
    main.appendChild(titleWrap);

    var controls = document.createElement("div");
    controls.className = "us-fb-card-controls";

    var upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "us-fb-icon-action";
    upBtn.textContent = "↑";
    upBtn.disabled = index === 0;
    upBtn.setAttribute("aria-label", "Move " + doc.title + " up");
    upBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      moveDocument(doc.id, -1);
    });

    var downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "us-fb-icon-action";
    downBtn.textContent = "↓";
    downBtn.disabled = index === total - 1;
    downBtn.setAttribute("aria-label", "Move " + doc.title + " down");
    downBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      moveDocument(doc.id, 1);
    });

    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "us-fb-icon-action is-danger";
    delBtn.textContent = "×";
    delBtn.setAttribute("aria-label", "Remove " + doc.title);
    delBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      formState.documents = formState.documents.filter(function (d) { return d.id !== doc.id; });
      if (selectedTarget && selectedTarget.id === doc.id) {
        selectedTarget = formState.documents[0] ? { kind: "document", id: formState.documents[0].id } : null;
      }
      renderAll("Unsaved preview changes");
    });

    controls.appendChild(upBtn);
    controls.appendChild(downBtn);
    controls.appendChild(delBtn);

    topRow.appendChild(main);
    topRow.appendChild(controls);
    card.appendChild(topRow);

    if (condText) {
      var condBanner = document.createElement("p");
      condBanner.className = "us-fb-card-condition-preview";
      condBanner.textContent = "Required when: " + condText;
      card.appendChild(condBanner);
    }

    card.addEventListener("click", function () {
      selectedTarget = { kind: "document", id: doc.id };
      renderCanvas();
      renderInspector();
    });

    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectedTarget = { kind: "document", id: doc.id };
        renderCanvas();
        renderInspector();
      }
    });

    card.addEventListener("dragstart", function (e) {
      dragPayload = { source: "canvas-doc", id: doc.id };
      card.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", doc.id);
      }
    });

    card.addEventListener("dragend", function () {
      dragPayload = null;
      card.classList.remove("is-dragging");
    });

    card.addEventListener("dragover", function (e) {
      if (dragPayload && dragPayload.source === "canvas-doc" && dragPayload.id !== doc.id) {
        e.preventDefault();
      }
    });

    card.addEventListener("drop", function (e) {
      if (dragPayload && dragPayload.source === "canvas-doc" && dragPayload.id !== doc.id) {
        e.preventDefault();
        e.stopPropagation();
        var fromIdx = formState.documents.findIndex(function (d) { return d.id === dragPayload.id; });
        var toIdx = formState.documents.findIndex(function (d) { return d.id === doc.id; });
        if (fromIdx !== -1 && toIdx !== -1) {
          var moved = formState.documents.splice(fromIdx, 1)[0];
          formState.documents.splice(toIdx, 0, moved);
          dragPayload = null;
          renderAll("Unsaved preview changes");
        }
      }
    });

    return card;
  }

  function renderCanvas() {
    normalizeOrders();
    var step2Fields = formState.fields.filter(function (f) { return f.step === 2; });
    var step3Fields = formState.fields.filter(function (f) { return f.step === 3; });

    dropStep2.textContent = "";
    if (step2Fields.length === 0) {
      var emp2 = document.createElement("div");
      emp2.className = "us-fb-empty-state";
      emp2.textContent = "Drop applicant fields here or click a component on the left.";
      dropStep2.appendChild(emp2);
    } else {
      step2Fields.forEach(function (f, i) {
        dropStep2.appendChild(renderFieldCard(f, i, step2Fields.length));
      });
    }

    dropStep3.textContent = "";
    if (step3Fields.length === 0) {
      var emp3 = document.createElement("div");
      emp3.className = "us-fb-empty-state";
      emp3.textContent = "Drop service-specific or conditional fields here.";
      dropStep3.appendChild(emp3);
    } else {
      step3Fields.forEach(function (f, i) {
        dropStep3.appendChild(renderFieldCard(f, i, step3Fields.length));
      });
    }

    dropDocs.textContent = "";
    if (formState.documents.length === 0) {
      var empD = document.createElement("div");
      empD.className = "us-fb-empty-state";
      empD.textContent = "No document requirements configured yet. Click '+ Add Document Requirement' above.";
      dropDocs.appendChild(empD);
    } else {
      formState.documents.forEach(function (d, i) {
        dropDocs.appendChild(renderDocumentCard(d, i, formState.documents.length));
      });
    }
  }

  function buildConditionEditor(targetObj, excludeFieldName, onUpdate) {
    var box = document.createElement("div");
    box.className = "us-fb-config-form";

    var hasLogic = Boolean(targetObj.conditionGroup && Array.isArray(targetObj.conditionGroup.rules) && targetObj.conditionGroup.rules.length > 0);

    var toggleLabel = document.createElement("label");
    toggleLabel.className = "us-fb-checkbox-toggle";
    var toggleCb = document.createElement("input");
    toggleCb.type = "checkbox";
    toggleCb.checked = hasLogic;
    var toggleSpan = document.createElement("span");
    toggleSpan.textContent = "Enable conditional visibility rules";
    toggleLabel.appendChild(toggleCb);
    toggleLabel.appendChild(toggleSpan);
    box.appendChild(toggleLabel);

    toggleCb.addEventListener("change", function () {
      if (toggleCb.checked) {
        var candidate = formState.fields.find(function (f) {
          return f.name !== excludeFieldName && f.type !== "section_heading" && f.type !== "info_message";
        });
        targetObj.conditionGroup = {
          combinator: "AND",
          rules: [
            {
              id: "rule_" + Date.now(),
              field: candidate ? candidate.name : "applicantCategory",
              operator: "equals",
              value: candidate && candidate.options && candidate.options[0] ? candidate.options[0].value : "",
            },
          ],
        };
      } else {
        targetObj.conditionGroup = null;
      }
      onUpdate();
    });

    if (!targetObj.conditionGroup || !Array.isArray(targetObj.conditionGroup.rules) || targetObj.conditionGroup.rules.length === 0) {
      var alwaysP = document.createElement("p");
      alwaysP.className = "us-fb-prop-hint";
      alwaysP.textContent = "Currently always visible. Enable conditional rules above to show or require this item dynamically based on applicant answers.";
      box.appendChild(alwaysP);
      return box;
    }

    var group = targetObj.conditionGroup;

    var combGroup = document.createElement("div");
    combGroup.className = "us-fb-prop-group";
    var combLabel = document.createElement("label");
    combLabel.textContent = "Logical Rule Combinator";
    var combSelect = document.createElement("select");
    combSelect.className = "us-fb-select";
    [
      { val: "AND", text: "AND — Match all rules below" },
      { val: "OR", text: "OR — Match any rule below" },
    ].forEach(function (opt) {
      var o = document.createElement("option");
      o.value = opt.val;
      o.textContent = opt.text;
      if (group.combinator === opt.val) o.selected = true;
      combSelect.appendChild(o);
    });
    combSelect.addEventListener("change", function () {
      group.combinator = combSelect.value === "OR" ? "OR" : "AND";
      onUpdate();
    });
    combGroup.appendChild(combLabel);
    combGroup.appendChild(combSelect);
    box.appendChild(combGroup);

    var candidateFields = formState.fields.filter(function (f) {
      return f.name !== excludeFieldName && f.type !== "section_heading" && f.type !== "info_message";
    });

    group.rules.forEach(function (rule, ruleIdx) {
      var rCard = document.createElement("div");
      rCard.className = "us-fb-rule-card";

      var rHead = document.createElement("div");
      rHead.className = "us-fb-card-top";
      var rTitle = document.createElement("strong");
      rTitle.textContent = "Rule " + (ruleIdx + 1);
      var rDel = document.createElement("button");
      rDel.type = "button";
      rDel.className = "us-fb-mini-btn is-danger";
      rDel.textContent = "Remove";
      rDel.addEventListener("click", function () {
        group.rules.splice(ruleIdx, 1);
        if (group.rules.length === 0) targetObj.conditionGroup = null;
        onUpdate();
      });
      rHead.appendChild(rTitle);
      rHead.appendChild(rDel);
      rCard.appendChild(rHead);

      var fieldSel = document.createElement("select");
      fieldSel.className = "us-fb-select";
      fieldSel.setAttribute("aria-label", "Condition target field");
      candidateFields.forEach(function (cf) {
        var o = document.createElement("option");
        o.value = cf.name;
        o.textContent = cf.label + " (" + cf.name + ")";
        if (rule.field === cf.name) o.selected = true;
        fieldSel.appendChild(o);
      });
      if (rule.field && !candidateFields.some(function (cf) { return cf.name === rule.field; })) {
        var customO = document.createElement("option");
        customO.value = rule.field;
        customO.textContent = rule.field;
        customO.selected = true;
        fieldSel.appendChild(customO);
      }
      fieldSel.addEventListener("change", function () {
        rule.field = fieldSel.value;
        onUpdate();
      });
      rCard.appendChild(fieldSel);

      var opSel = document.createElement("select");
      opSel.className = "us-fb-select";
      opSel.setAttribute("aria-label", "Condition operator");
      [
        { val: "equals", label: "Equals" },
        { val: "not_equals", label: "Does not equal" },
        { val: "contains", label: "Contains" },
        { val: "is_empty", label: "Is empty" },
        { val: "is_not_empty", label: "Is not empty" },
      ].forEach(function (op) {
        var o = document.createElement("option");
        o.value = op.val;
        o.textContent = op.label;
        if (rule.operator === op.val) o.selected = true;
        opSel.appendChild(o);
      });
      opSel.addEventListener("change", function () {
        rule.operator = opSel.value;
        onUpdate();
      });
      rCard.appendChild(opSel);

      if (rule.operator !== "is_empty" && rule.operator !== "is_not_empty") {
        var matchedField = candidateFields.find(function (cf) { return cf.name === rule.field; });
        if (matchedField && Array.isArray(matchedField.options) && matchedField.options.length > 0 && rule.operator !== "contains") {
          var valSel = document.createElement("select");
          valSel.className = "us-fb-select";
          valSel.setAttribute("aria-label", "Condition option value");
          matchedField.options.forEach(function (opt) {
            var o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label + " (" + opt.value + ")";
            if (rule.value === opt.value) o.selected = true;
            valSel.appendChild(o);
          });
          valSel.addEventListener("change", function () {
            rule.value = valSel.value;
            onUpdate();
          });
          rCard.appendChild(valSel);
        } else {
          var valInp = document.createElement("input");
          valInp.type = "text";
          valInp.className = "us-fb-input";
          valInp.placeholder = "Comparison value...";
          valInp.value = rule.value || "";
          valInp.addEventListener("input", function () {
            rule.value = valInp.value;
            renderCanvas();
            summaryBox.textContent = "Rule preview: " + summarizeCondition(group);
          });
          rCard.appendChild(valInp);
        }
      }

      box.appendChild(rCard);
    });

    var addRuleBtn = document.createElement("button");
    addRuleBtn.type = "button";
    addRuleBtn.className = "us-btn us-btn-secondary us-btn-sm";
    addRuleBtn.textContent = "+ Add Condition Rule";
    addRuleBtn.addEventListener("click", function () {
      var firstCand = candidateFields[0];
      group.rules.push({
        id: "rule_" + Date.now() + "_" + group.rules.length,
        field: firstCand ? firstCand.name : "applicantCategory",
        operator: "equals",
        value: firstCand && firstCand.options && firstCand.options[0] ? firstCand.options[0].value : "",
      });
      onUpdate();
    });
    box.appendChild(addRuleBtn);

    var summaryBox = document.createElement("div");
    summaryBox.className = "us-fb-rule-summary-box";
    summaryBox.textContent = "Rule preview: " + summarizeCondition(group);
    box.appendChild(summaryBox);

    return box;
  }

  function makeInputGroup(labelText, inputEl, hintText) {
    var wrap = document.createElement("div");
    wrap.className = "us-fb-prop-group";
    var lbl = document.createElement("label");
    lbl.textContent = labelText;
    wrap.appendChild(lbl);
    wrap.appendChild(inputEl);
    if (hintText) {
      var hint = document.createElement("span");
      hint.className = "us-fb-prop-hint";
      hint.textContent = hintText;
      wrap.appendChild(hint);
    }
    return wrap;
  }

  function renderFieldInspector(field) {
    if (inspectorHeading) inspectorHeading.textContent = "Field Configuration";
    if (inspectorSub) inspectorSub.textContent = field.label + " (" + fieldTypeDisplay(field.type) + ")";

    var tabs = document.createElement("div");
    tabs.className = "us-fb-config-tabs";

    var propTabBtn = document.createElement("button");
    propTabBtn.type = "button";
    propTabBtn.className = "us-fb-config-tab" + (activeInspectorTab === "properties" ? " is-active" : "");
    propTabBtn.textContent = "Properties & Rules";
    propTabBtn.addEventListener("click", function () {
      activeInspectorTab = "properties";
      renderInspector();
    });

    var logicTabBtn = document.createElement("button");
    logicTabBtn.type = "button";
    logicTabBtn.className = "us-fb-config-tab" + (activeInspectorTab === "logic" ? " is-active" : "");
    logicTabBtn.textContent = "Conditional Logic";
    logicTabBtn.addEventListener("click", function () {
      activeInspectorTab = "logic";
      renderInspector();
    });

    tabs.appendChild(propTabBtn);
    tabs.appendChild(logicTabBtn);
    inspectorBody.appendChild(tabs);

    if (activeInspectorTab === "logic") {
      inspectorBody.appendChild(
        buildConditionEditor(field, field.name, function () {
          renderCanvas();
          renderInspector();
        })
      );
      return;
    }

    var form = document.createElement("div");
    form.className = "us-fb-config-form";

    // Label
    var lblInput = document.createElement("input");
    lblInput.type = "text";
    lblInput.className = "us-fb-input";
    lblInput.value = field.label || "";
    lblInput.addEventListener("input", function () {
      field.label = lblInput.value;
      renderCanvas();
      if (inspectorSub) inspectorSub.textContent = (field.label || "Untitled") + " (" + fieldTypeDisplay(field.type) + ")";
    });
    form.appendChild(makeInputGroup("Field Label", lblInput));

    // Stable Internal Identifier
    var idInput = document.createElement("input");
    idInput.type = "text";
    idInput.className = "us-fb-input";
    idInput.value = field.name || "";
    var idGroup = makeInputGroup("Stable Internal Field Identifier", idInput, "Letters, numbers, underscores (e.g. incomeSource).");
    var idErr = document.createElement("span");
    idErr.className = "us-fb-prop-error";
    idErr.hidden = true;
    idGroup.appendChild(idErr);
    idInput.addEventListener("input", function () {
      var val = idInput.value.trim();
      var validFormat = /^[a-zA-Z][a-zA-Z0-9_.]*$/.test(val);
      var duplicate = formState.fields.some(function (f) { return f.id !== field.id && f.name === val; });
      if (!validFormat) {
        idErr.textContent = "Start with a letter and use only letters, digits, or underscores.";
        idErr.hidden = false;
        return;
      }
      if (duplicate) {
        idErr.textContent = "Identifier already used by another field.";
        idErr.hidden = false;
        return;
      }
      idErr.hidden = true;
      field.name = val;
      renderCanvas();
    });
    form.appendChild(idGroup);

    // Field Type & Section Row
    var rowTypeSec = document.createElement("div");
    rowTypeSec.className = "us-fb-prop-row-2";

    var typeSel = document.createElement("select");
    typeSel.className = "us-fb-select";
    ["text", "textarea", "email", "mobile", "number", "date", "select", "radio", "checkbox", "address", "file", "consent", "section_heading", "info_message"].forEach(function (t) {
      var o = document.createElement("option");
      o.value = t;
      o.textContent = fieldTypeDisplay(t);
      if (field.type === t) o.selected = true;
      typeSel.appendChild(o);
    });
    typeSel.addEventListener("change", function () {
      field.type = typeSel.value;
      if ((field.type === "select" || field.type === "radio" || field.type === "checkbox") && (!field.options || field.options.length === 0)) {
        field.options = [{ value: "option_1", label: "Option 1" }, { value: "option_2", label: "Option 2" }];
      }
      renderAll("Unsaved preview changes");
    });

    var stepSel = document.createElement("select");
    stepSel.className = "us-fb-select";
    [
      { v: 2, label: "Step 2 · Applicant Details" },
      { v: 3, label: "Step 3 · Service Info" },
    ].forEach(function (s) {
      var o = document.createElement("option");
      o.value = String(s.v);
      o.textContent = s.label;
      if (field.step === s.v) o.selected = true;
      stepSel.appendChild(o);
    });
    stepSel.addEventListener("change", function () {
      field.step = Number(stepSel.value) === 2 ? 2 : 3;
      renderAll("Unsaved preview changes");
    });

    rowTypeSec.appendChild(makeInputGroup("Field Type", typeSel));
    rowTypeSec.appendChild(makeInputGroup("Customer Form Section", stepSel));
    form.appendChild(rowTypeSec);

    // Placeholder & Description
    if (field.type !== "section_heading" && field.type !== "info_message" && field.type !== "consent") {
      var phInput = document.createElement("input");
      phInput.type = "text";
      phInput.className = "us-fb-input";
      phInput.value = field.placeholder || "";
      phInput.addEventListener("input", function () {
        field.placeholder = phInput.value;
      });
      form.appendChild(makeInputGroup("Placeholder", phInput));
    }

    var descInput = document.createElement("textarea");
    descInput.className = "us-fb-textarea";
    descInput.value = field.description || "";
    descInput.addEventListener("input", function () {
      field.description = descInput.value;
    });
    form.appendChild(makeInputGroup("Helper Description", descInput));

    // Required Toggle & Display Order
    var reqToggle = document.createElement("label");
    reqToggle.className = "us-fb-checkbox-toggle";
    var reqCb = document.createElement("input");
    reqCb.type = "checkbox";
    reqCb.checked = Boolean(field.required);
    reqCb.addEventListener("change", function () {
      field.required = reqCb.checked;
      renderCanvas();
    });
    var reqSpan = document.createElement("span");
    reqSpan.textContent = "Required field";
    reqToggle.appendChild(reqCb);
    reqToggle.appendChild(reqSpan);
    form.appendChild(reqToggle);

    var orderInput = document.createElement("input");
    orderInput.type = "number";
    orderInput.min = "1";
    orderInput.max = String(Math.max(1, formState.fields.length));
    orderInput.className = "us-fb-input";
    orderInput.value = String(field.order || 1);
    orderInput.addEventListener("change", function () {
      var desired = Math.max(1, Math.min(formState.fields.length, Number(orderInput.value) || 1)) - 1;
      var curIdx = formState.fields.findIndex(function (f) { return f.id === field.id; });
      if (curIdx !== -1 && curIdx !== desired) {
        var moved = formState.fields.splice(curIdx, 1)[0];
        formState.fields.splice(desired, 0, moved);
        renderAll("Unsaved preview changes");
      }
    });
    form.appendChild(makeInputGroup("Display Order Position", orderInput));

    // Length bounds (text-like) or Numeric min/max (number)
    if (["text", "textarea", "email", "mobile"].indexOf(field.type) !== -1) {
      var lenRow = document.createElement("div");
      lenRow.className = "us-fb-prop-row-2";
      var minL = document.createElement("input");
      minL.type = "number";
      minL.min = "0";
      minL.className = "us-fb-input";
      minL.value = typeof field.minLength === "number" ? String(field.minLength) : "";
      minL.addEventListener("input", function () {
        field.minLength = minL.value ? Number(minL.value) : undefined;
      });
      var maxL = document.createElement("input");
      maxL.type = "number";
      maxL.min = "1";
      maxL.className = "us-fb-input";
      maxL.value = typeof field.maxLength === "number" ? String(field.maxLength) : "";
      maxL.addEventListener("input", function () {
        field.maxLength = maxL.value ? Number(maxL.value) : undefined;
      });
      lenRow.appendChild(makeInputGroup("Min Length", minL));
      lenRow.appendChild(makeInputGroup("Max Length", maxL));
      form.appendChild(lenRow);
    }

    if (field.type === "number") {
      var numRow = document.createElement("div");
      numRow.className = "us-fb-prop-row-2";
      var minN = document.createElement("input");
      minN.type = "number";
      minN.className = "us-fb-input";
      minN.value = typeof field.min === "number" ? String(field.min) : "";
      minN.addEventListener("input", function () {
        field.min = minN.value !== "" ? Number(minN.value) : undefined;
      });
      var maxN = document.createElement("input");
      maxN.type = "number";
      maxN.className = "us-fb-input";
      maxN.value = typeof field.max === "number" ? String(field.max) : "";
      maxN.addEventListener("input", function () {
        field.max = maxN.value !== "" ? Number(maxN.value) : undefined;
      });
      numRow.appendChild(makeInputGroup("Min Numeric Value", minN));
      numRow.appendChild(makeInputGroup("Max Numeric Value", maxN));
      form.appendChild(numRow);
    }

    // Options Editor for select, radio, checkbox
    if (["select", "radio", "checkbox"].indexOf(field.type) !== -1) {
      var optsWrap = document.createElement("div");
      optsWrap.className = "us-fb-prop-group";
      var optsLbl = document.createElement("label");
      optsLbl.textContent = "Options Configuration";
      optsWrap.appendChild(optsLbl);

      var optsEditor = document.createElement("div");
      optsEditor.className = "us-fb-options-editor";
      (field.options || []).forEach(function (opt, oIdx) {
        var row = document.createElement("div");
        row.className = "us-fb-option-row";

        var oLabel = document.createElement("input");
        oLabel.type = "text";
        oLabel.className = "us-fb-input";
        oLabel.placeholder = "Option label";
        oLabel.value = opt.label || "";
        oLabel.addEventListener("input", function () {
          opt.label = oLabel.value;
        });

        var oVal = document.createElement("input");
        oVal.type = "text";
        oVal.className = "us-fb-input";
        oVal.placeholder = "Option value";
        oVal.value = opt.value || "";
        oVal.addEventListener("input", function () {
          opt.value = oVal.value;
        });

        var oDel = document.createElement("button");
        oDel.type = "button";
        oDel.className = "us-fb-icon-action is-danger";
        oDel.textContent = "×";
        oDel.disabled = field.options.length <= 1;
        oDel.addEventListener("click", function () {
          field.options.splice(oIdx, 1);
          renderInspector();
        });

        row.appendChild(oLabel);
        row.appendChild(oVal);
        row.appendChild(oDel);
        optsEditor.appendChild(row);
      });

      var addOptBtn = document.createElement("button");
      addOptBtn.type = "button";
      addOptBtn.className = "us-fb-mini-btn";
      addOptBtn.textContent = "+ Add Option";
      addOptBtn.addEventListener("click", function () {
        var nextIdx = (field.options || []).length + 1;
        field.options.push({ value: "option_" + nextIdx, label: "Option " + nextIdx });
        renderInspector();
      });
      optsEditor.appendChild(addOptBtn);
      optsWrap.appendChild(optsEditor);
      form.appendChild(optsWrap);
    }

    // Default Value
    if (field.type !== "file" && field.type !== "section_heading" && field.type !== "info_message") {
      var defInput = document.createElement("input");
      defInput.type = "text";
      defInput.className = "us-fb-input";
      defInput.value = field.defaultValue || "";
      defInput.addEventListener("input", function () {
        field.defaultValue = defInput.value;
      });
      form.appendChild(makeInputGroup("Default Value", defInput));
    }

    // Validation Message
    var valMsgInput = document.createElement("input");
    valMsgInput.type = "text";
    valMsgInput.className = "us-fb-input";
    valMsgInput.value = field.validationMessage || "";
    valMsgInput.addEventListener("input", function () {
      field.validationMessage = valMsgInput.value;
    });
    form.appendChild(makeInputGroup("Validation Message", valMsgInput));

    // Sensitivity Classification
    var sensSel = document.createElement("select");
    sensSel.className = "us-fb-select";
    Object.keys(sensitivityLabels).forEach(function (key) {
      var o = document.createElement("option");
      o.value = key;
      o.textContent = sensitivityLabels[key].label;
      if (field.sensitivity === key) o.selected = true;
      sensSel.appendChild(o);
    });
    sensSel.addEventListener("change", function () {
      field.sensitivity = sensSel.value;
      renderCanvas();
      renderInspector();
    });
    var sensGuidance = sensitivityLabels[field.sensitivity] ? sensitivityLabels[field.sensitivity].guidance : "";
    form.appendChild(makeInputGroup("Sensitive-Data Classification", sensSel, sensGuidance));

    inspectorBody.appendChild(form);
  }

  function renderDocumentInspector(doc) {
    if (inspectorHeading) inspectorHeading.textContent = "Document Requirement Config";
    if (inspectorSub) inspectorSub.textContent = doc.title || "Document checklist item";

    var form = document.createElement("div");
    form.className = "us-fb-config-form";

    var titleInp = document.createElement("input");
    titleInp.type = "text";
    titleInp.className = "us-fb-input";
    titleInp.value = doc.title || "";
    titleInp.addEventListener("input", function () {
      doc.title = titleInp.value;
      renderCanvas();
    });
    form.appendChild(makeInputGroup("Document Name", titleInp));

    var descInp = document.createElement("textarea");
    descInp.className = "us-fb-textarea";
    descInp.value = doc.description || "";
    descInp.addEventListener("input", function () {
      doc.description = descInp.value;
    });
    form.appendChild(makeInputGroup("Description", descInp));

    var reqToggle = document.createElement("label");
    reqToggle.className = "us-fb-checkbox-toggle";
    var reqCb = document.createElement("input");
    reqCb.type = "checkbox";
    reqCb.checked = Boolean(doc.required);
    reqCb.addEventListener("change", function () {
      doc.required = reqCb.checked;
      renderCanvas();
    });
    var reqSpan = document.createElement("span");
    reqSpan.textContent = "Mandatory document requirement";
    reqToggle.appendChild(reqCb);
    reqToggle.appendChild(reqSpan);
    form.appendChild(reqToggle);

    // Allowed File Types
    var ftGroup = document.createElement("div");
    ftGroup.className = "us-fb-prop-group";
    var ftLbl = document.createElement("label");
    ftLbl.textContent = "Allowed File Types (Configuration Only)";
    ftGroup.appendChild(ftLbl);
    var ftGrid = document.createElement("div");
    ftGrid.className = "us-fb-filetype-grid";
    ["PDF", "JPG", "JPEG", "PNG"].forEach(function (ext) {
      var cbLbl = document.createElement("label");
      cbLbl.className = "us-fb-checkbox-toggle";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = (doc.allowedFileTypes || []).indexOf(ext) !== -1;
      cb.addEventListener("change", function () {
        var set = new Set(doc.allowedFileTypes || []);
        if (cb.checked) set.add(ext);
        else if (set.size > 1) set.delete(ext);
        else cb.checked = true;
        doc.allowedFileTypes = Array.from(set);
        renderCanvas();
      });
      var sp = document.createElement("span");
      sp.textContent = ext;
      cbLbl.appendChild(cb);
      cbLbl.appendChild(sp);
      ftGrid.appendChild(cbLbl);
    });
    ftGroup.appendChild(ftGrid);
    form.appendChild(ftGroup);

    // Max Size & Count
    var limitsRow = document.createElement("div");
    limitsRow.className = "us-fb-prop-row-2";
    var sizeInp = document.createElement("input");
    sizeInp.type = "number";
    sizeInp.min = "1";
    sizeInp.max = "20";
    sizeInp.className = "us-fb-input";
    sizeInp.value = String(doc.maxFileSizeMb || 2);
    sizeInp.addEventListener("input", function () {
      doc.maxFileSizeMb = Math.max(1, Math.min(20, Number(sizeInp.value) || 1));
      renderCanvas();
    });

    var countInp = document.createElement("input");
    countInp.type = "number";
    countInp.min = "1";
    countInp.max = "5";
    countInp.className = "us-fb-input";
    countInp.value = String(doc.maxFileCount || 1);
    countInp.addEventListener("input", function () {
      doc.maxFileCount = Math.max(1, Math.min(5, Number(countInp.value) || 1));
      renderCanvas();
    });

    limitsRow.appendChild(makeInputGroup("Max File Size (MB)", sizeInp));
    limitsRow.appendChild(makeInputGroup("Max File Count", countInp));
    form.appendChild(limitsRow);

    // Conditional Requirements Builder
    var condHeading = document.createElement("strong");
    condHeading.textContent = "Conditional Document Requirement";
    form.appendChild(condHeading);
    form.appendChild(
      buildConditionEditor(doc, "", function () {
        renderCanvas();
        renderInspector();
      })
    );

    inspectorBody.appendChild(form);
  }

  function renderInspector() {
    inspectorBody.textContent = "";
    var field = getSelectedField();
    if (field) {
      renderFieldInspector(field);
      return;
    }
    var doc = getSelectedDocument();
    if (doc) {
      renderDocumentInspector(doc);
      return;
    }

    if (inspectorHeading) inspectorHeading.textContent = "Configuration";
    if (inspectorSub) inspectorSub.textContent = "Select a field or document card on the canvas.";
    var empty = document.createElement("div");
    empty.className = "us-fb-empty-state";
    empty.textContent = "Click any field or document requirement card in the center canvas to edit its properties and conditional rules.";
    inspectorBody.appendChild(empty);
  }

  function renderAll(saveLabel) {
    updateTopBar();
    renderCanvas();
    renderInspector();
    if (saveLabel && saveStateBadge) {
      saveStateBadge.textContent = saveLabel;
    }
  }

  // Palette Click + Drag
  document.querySelectorAll("[data-palette-kind]").forEach(function (btn) {
    var kind = btn.getAttribute("data-palette-kind");
    var defStep = Number(btn.getAttribute("data-default-step")) || 3;

    btn.addEventListener("click", function () {
      createFieldFromPalette(kind, defStep);
    });

    btn.addEventListener("dragstart", function (e) {
      dragPayload = { source: "palette", kind: kind, defaultStep: defStep };
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("text/plain", kind);
      }
    });

    btn.addEventListener("dragend", function () {
      dragPayload = null;
    });
  });

  // Drop Zones for Step 2, Step 3, Step 4
  [dropStep2, dropStep3, dropDocs].forEach(function (zone) {
    var zoneStep = Number(zone.getAttribute("data-drop-step"));
    zone.addEventListener("dragover", function (e) {
      e.preventDefault();
      zone.classList.add("is-drop-target");
    });
    zone.addEventListener("dragleave", function () {
      zone.classList.remove("is-drop-target");
    });
    zone.addEventListener("drop", function (e) {
      e.preventDefault();
      zone.classList.remove("is-drop-target");
      if (!dragPayload) return;

      if (dragPayload.source === "palette") {
        var targetStep = zoneStep === 4 ? 4 : zoneStep;
        var kindToCreate = zoneStep === 4 ? "document_requirement" : dragPayload.kind;
        createFieldFromPalette(kindToCreate, targetStep);
      } else if (dragPayload.source === "canvas-field" && (zoneStep === 2 || zoneStep === 3)) {
        var movedField = formState.fields.find(function (f) { return f.id === dragPayload.id; });
        if (movedField) {
          movedField.step = zoneStep;
          renderAll("Unsaved preview changes");
        }
      }
      dragPayload = null;
    });
  });

  document.querySelectorAll("[data-quick-add-step]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var stepNum = Number(btn.getAttribute("data-quick-add-step")) === 2 ? 2 : 3;
      createFieldFromPalette(stepNum === 2 ? "text" : "conditional_field", stepNum);
    });
  });

  var addDocBtn = document.getElementById("usFbAddDocumentBtn");
  if (addDocBtn) {
    addDocBtn.addEventListener("click", function () {
      createFieldFromPalette("document_requirement", 4);
    });
  }

  // Form Metadata Bindings
  if (formTitleInput) {
    formTitleInput.addEventListener("input", function () {
      formState.formTitle = formTitleInput.value;
      updateTopBar();
      if (saveStateBadge) saveStateBadge.textContent = "Unsaved preview changes";
    });
  }
  if (categoryInput) {
    categoryInput.addEventListener("change", function () {
      formState.categoryName = categoryInput.value;
      if (saveStateBadge) saveStateBadge.textContent = "Unsaved preview changes";
    });
  }
  if (modeInput) {
    modeInput.addEventListener("change", function () {
      formState.processingMode = modeInput.value;
      if (saveStateBadge) saveStateBadge.textContent = "Unsaved preview changes";
    });
  }

  // Mobile Tabs
  document.querySelectorAll("[data-mobile-panel]").forEach(function (tabBtn) {
    tabBtn.addEventListener("click", function () {
      var targetRole = tabBtn.getAttribute("data-mobile-panel");
      document.querySelectorAll("[data-mobile-panel]").forEach(function (b) {
        var active = b.getAttribute("data-mobile-panel") === targetRole;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      document.querySelectorAll("[data-panel-role]").forEach(function (panel) {
        panel.setAttribute("data-mobile-hidden", panel.getAttribute("data-panel-role") === targetRole ? "false" : "true");
      });
    });
  });

  // Top Bar Version & Draft Actions
  var saveDraftBtn = document.getElementById("usFbSaveDraftBtn");
  if (saveDraftBtn) {
    saveDraftBtn.addEventListener("click", function () {
      formState.updatedAt = "Just now (Preview)";
      persistToPreviewStorage("Draft saved in browser preview");
      showNotice("Saved draft schema for \"" + formState.formTitle + "\" in browser preview session.");
    });
  }

  function incrementVersion(verStr) {
    var m = String(verStr || "v1.0").match(/^v?(\d+)\.(\d+)$/);
    if (!m) return "v1.1";
    return "v" + m[1] + "." + String(Number(m[2]) + 1);
  }

  var publishBtn = document.getElementById("usFbPublishBtn");
  if (publishBtn) {
    publishBtn.addEventListener("click", function () {
      formState.versions.forEach(function (v) {
        if (v.status === "PUBLISHED") v.status = "ARCHIVED";
      });
      var nextVer = incrementVersion(formState.currentVersion);
      formState.currentVersion = nextVer;
      formState.status = "PUBLISHED";
      formState.updatedAt = "Just now (Preview)";
      formState.versions.unshift({
        versionNumber: nextVer,
        status: "PUBLISHED",
        updatedAt: "Just now (Preview)",
        updatedBy: "Admin Studio (Preview)",
        changeSummary: "Published snapshot from visual builder preview",
        fieldCount: formState.fields.length,
        documentCount: formState.documents.length,
      });
      persistToPreviewStorage("Published " + nextVer + " (preview)");
      updateTopBar();
      showNotice("Published version " + nextVer + " in synthetic preview state.");
    });
  }

  if (archiveToggleBtn) {
    archiveToggleBtn.addEventListener("click", function () {
      if (formState.status === "ARCHIVED") {
        formState.status = "DRAFT";
        if (formState.versions[0]) formState.versions[0].status = "DRAFT";
        persistToPreviewStorage("Restored to Draft (preview)");
        showNotice("Restored form to DRAFT status in preview.");
      } else {
        formState.status = "ARCHIVED";
        if (formState.versions[0]) formState.versions[0].status = "ARCHIVED";
        persistToPreviewStorage("Archived (preview)");
        showNotice("Archived form in synthetic preview state.");
      }
      updateTopBar();
    });
  }

  var resetFixtureBtn = document.getElementById("usFbResetFixtureBtn");
  if (resetFixtureBtn) {
    resetFixtureBtn.addEventListener("click", function () {
      formState = cloneJson(initialForm);
      if (formTitleInput) formTitleInput.value = formState.formTitle;
      if (categoryInput) categoryInput.value = formState.categoryName;
      if (modeInput) modeInput.value = formState.processingMode;
      selectedTarget = formState.fields[0] ? { kind: "field", id: formState.fields[0].id } : null;
      try {
        var raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (raw) {
          var list = JSON.parse(raw);
          if (Array.isArray(list)) {
            var filtered = list.filter(function (i) { return i.slug !== initialForm.slug; });
            window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
          }
        }
      } catch (_err) {}
      renderAll("Reset to synthetic fixture");
      showNotice("Restored initial synthetic fixture schema.");
    });
  }

  // Modal Helpers
  function closeBuilderModal(id) {
    var m = document.getElementById(id);
    if (m) m.hidden = true;
  }

  document.querySelectorAll("[data-close-builder-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      closeBuilderModal(btn.getAttribute("data-close-builder-modal"));
    });
  });

  // Version History Modal
  var openVersionsBtn = document.getElementById("usFbOpenVersionsBtn");
  if (openVersionsBtn) {
    openVersionsBtn.addEventListener("click", function () {
      var bodyEl = document.getElementById("usFbBuilderVersionsBody");
      var modalEl = document.getElementById("usFbBuilderVersionsModal");
      if (!bodyEl || !modalEl) return;
      bodyEl.textContent = "";

      var ul = document.createElement("ul");
      ul.className = "us-fb-version-list";

      (formState.versions || []).forEach(function (ver) {
        var li = document.createElement("li");
        li.className = "us-fb-version-item";

        var info = document.createElement("div");
        info.className = "us-fb-version-info";
        var metaRow = document.createElement("div");
        metaRow.className = "us-fb-builder-meta";
        var vTag = document.createElement("span");
        vTag.className = "us-fb-version-tag";
        vTag.textContent = ver.versionNumber;
        var sBadge = document.createElement("span");
        sBadge.className = "us-fb-status-badge " + (ver.status === "PUBLISHED" ? "is-published" : ver.status === "DRAFT" ? "is-draft" : "is-archived");
        sBadge.textContent = ver.status;
        metaRow.appendChild(vTag);
        metaRow.appendChild(sBadge);

        var p = document.createElement("p");
        p.textContent = ver.changeSummary;
        var small = document.createElement("div");
        small.className = "us-fb-version-meta";
        small.textContent = ver.updatedAt + " · " + ver.updatedBy + " · " + ver.fieldCount + " fields, " + ver.documentCount + " documents";

        info.appendChild(metaRow);
        info.appendChild(p);
        info.appendChild(small);

        var acts = document.createElement("div");
        acts.className = "us-fb-row-actions";
        if (ver.status === "ARCHIVED" || ver.status === "PUBLISHED") {
          var cloneDraftBtn = document.createElement("button");
          cloneDraftBtn.type = "button";
          cloneDraftBtn.className = "us-fb-mini-btn";
          cloneDraftBtn.textContent = "Create New Draft from " + ver.versionNumber;
          cloneDraftBtn.addEventListener("click", function () {
            var nextDraftVer = incrementVersion(formState.currentVersion);
            formState.status = "DRAFT";
            formState.currentVersion = nextDraftVer;
            formState.versions.unshift({
              versionNumber: nextDraftVer,
              status: "DRAFT",
              updatedAt: "Just now (Preview)",
              updatedBy: "Admin Studio (Preview)",
              changeSummary: "New draft branched from " + ver.versionNumber,
              fieldCount: formState.fields.length,
              documentCount: formState.documents.length,
            });
            persistToPreviewStorage("New draft " + nextDraftVer + " created");
            updateTopBar();
            closeBuilderModal("usFbBuilderVersionsModal");
            showNotice("Created draft version " + nextDraftVer + " from " + ver.versionNumber + ".");
          });
          acts.appendChild(cloneDraftBtn);
        }

        li.appendChild(info);
        li.appendChild(acts);
        ul.appendChild(li);
      });

      bodyEl.appendChild(ul);
      modalEl.hidden = false;
    });
  }

  // Safe Live Customer Form Preview Modal (zero eval)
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

  var livePreviewBtn = document.getElementById("usFbLivePreviewBtn");
  if (livePreviewBtn) {
    livePreviewBtn.addEventListener("click", function () {
      var modalEl = document.getElementById("usFbBuilderPreviewModal");
      var bodyEl = document.getElementById("usFbBuilderPreviewBody");
      var titleEl = document.getElementById("usFbBuilderPreviewTitle");
      if (!modalEl || !bodyEl || !titleEl) return;

      titleEl.textContent = "Preview: " + formState.formTitle + " (" + formState.currentVersion + ")";
      bodyEl.textContent = "";

      var modeMeta = processingModes[formState.processingMode] || { badgeLabel: formState.processingMode, customerDescription: "" };
      var callout = document.createElement("div");
      callout.className = "us-app-info-callout";
      var cText = document.createElement("div");
      var cStrong = document.createElement("strong");
      cStrong.textContent = "Processing Mode: " + formState.processingMode + " (" + modeMeta.badgeLabel + ")";
      var cP = document.createElement("p");
      cP.textContent = modeMeta.customerDescription || "Live schema preview using current unsaved builder edits.";
      cText.appendChild(cStrong);
      cText.appendChild(cP);
      callout.appendChild(cText);
      bodyEl.appendChild(callout);

      var previewForm = document.createElement("form");
      previewForm.className = "us-app-fields-grid";
      previewForm.addEventListener("submit", function (e) { e.preventDefault(); });

      var fieldWraps = [];
      var docCards = [];

      formState.fields.forEach(function (f) {
        var wrap = document.createElement("div");
        var wide = Boolean(f.fullWidth) || ["section_heading", "info_message", "textarea", "radio", "checkbox", "address", "file", "consent"].indexOf(f.type) !== -1;
        wrap.className = "us-app-field-wrap" + (wide ? " is-wide" : "");

        if (f.type === "section_heading") {
          var sh = document.createElement("div");
          sh.className = "us-app-form-section-head";
          var h3 = document.createElement("h3");
          h3.textContent = f.label;
          sh.appendChild(h3);
          if (f.description) {
            var sp = document.createElement("p");
            sp.textContent = f.description;
            sh.appendChild(sp);
          }
          wrap.appendChild(sh);
        } else if (f.type === "info_message") {
          var infoBox = document.createElement("div");
          infoBox.className = "us-app-info-callout";
          var infoD = document.createElement("div");
          var infoS = document.createElement("strong");
          infoS.textContent = f.label;
          infoD.appendChild(infoS);
          if (f.description) {
            var infoP = document.createElement("p");
            infoP.textContent = f.description;
            infoD.appendChild(infoP);
          }
          infoBox.appendChild(infoD);
          wrap.appendChild(infoBox);
        } else if (f.type === "consent") {
          var cBox = document.createElement("div");
          cBox.className = "us-app-consent-box";
          var cLbl = document.createElement("label");
          cLbl.className = "us-app-consent-label";
          var cb = document.createElement("input");
          cb.type = "checkbox";
          cb.setAttribute("data-builder-prev", f.name);
          var cSpan = document.createElement("span");
          cSpan.textContent = f.label;
          cLbl.appendChild(cb);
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
            sel.setAttribute("data-builder-prev", f.name);
            var defOpt = document.createElement("option");
            defOpt.value = "";
            defOpt.textContent = "Select an option...";
            sel.appendChild(defOpt);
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
              inp.name = "bp_" + f.name;
              inp.value = opt.value;
              inp.setAttribute("data-builder-prev", f.name);
              if (f.type === "radio" && f.defaultValue === opt.value) inp.checked = true;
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
            ta.value = f.defaultValue || "";
            ta.setAttribute("data-builder-prev", f.name);
            wrap.appendChild(ta);
          } else {
            var inpEl = document.createElement("input");
            inpEl.className = "us-app-input";
            inpEl.type = f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "mobile" ? "tel" : f.type === "file" ? "file" : "text";
            if (f.type !== "file") {
              inpEl.placeholder = f.placeholder || "";
              inpEl.value = f.defaultValue || "";
            }
            inpEl.setAttribute("data-builder-prev", f.name);
            wrap.appendChild(inpEl);
          }
          if (f.description) {
            var fd = document.createElement("p");
            fd.className = "us-app-field-desc";
            fd.textContent = f.description;
            wrap.appendChild(fd);
          }
        }
        previewForm.appendChild(wrap);
        fieldWraps.push({ field: f, el: wrap });
      });

      bodyEl.appendChild(previewForm);

      if (formState.documents.length > 0) {
        var dh = document.createElement("h4");
        dh.textContent = "Document Requirements";
        bodyEl.appendChild(dh);
        var dList = document.createElement("div");
        dList.className = "us-app-doc-list";
        formState.documents.forEach(function (doc) {
          var dc = document.createElement("div");
          dc.className = "us-app-doc-card";
          var ds = document.createElement("strong");
          ds.textContent = doc.title + (doc.required ? " (Mandatory)" : " (Optional)");
          var dp = document.createElement("p");
          dp.className = "us-app-doc-desc";
          dp.textContent = (doc.description || "") + " · " + (doc.allowedFileTypes || []).join(", ") + " · Max " + doc.maxFileSizeMb + " MB · Up to " + doc.maxFileCount + " file(s)";
          dc.appendChild(ds);
          dc.appendChild(dp);
          dList.appendChild(dc);
          docCards.push({ doc: doc, el: dc });
        });
        bodyEl.appendChild(dList);
      }

      function refreshLive() {
        var vals = {};
        previewForm.querySelectorAll("[data-builder-prev]").forEach(function (el) {
          var k = el.getAttribute("data-builder-prev");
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

        fieldWraps.forEach(function (item) {
          item.el.hidden = !evalConditionGroup(item.field.conditionGroup, vals);
        });
        docCards.forEach(function (item) {
          item.el.hidden = !evalConditionGroup(item.doc.conditionGroup, vals);
        });
      }

      previewForm.addEventListener("input", refreshLive);
      previewForm.addEventListener("change", refreshLive);
      refreshLive();

      modalEl.hidden = false;
    });
  }

  renderAll();
})();
