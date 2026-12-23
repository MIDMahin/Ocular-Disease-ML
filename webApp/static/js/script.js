// Frontend logic for Ocular Disease Detection

// Entrance + scroll-reveal animation: every ".reveal" element animates in when
// it becomes visible (on page load for the top of the page, on scroll for About).
(function () {
  const items = document.querySelectorAll(".reveal");
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );

  items.forEach(function (el) {
    observer.observe(el);
  });
})();

(function () {
  const API_ENDPOINT = "/predict";
  const ALLOWED_TYPES = ["image/jpeg", "image/png"];
  const ALLOWED_EXTENSIONS = /\.(jpe?g|png)$/i;

  // One scan-beam sweep lasts 1.6s (see .is-analyzing .scan-beam in style.css).
  // The scan always plays at least 2 full sweeps, however fast the result arrives.
  const SCAN_SWEEP_MS = 1600;
  const MIN_SCAN_SWEEPS = 2;

  // Shown in the printed report. Keep equal to THRESHOLD in app.py (0.5 = 50%).
  const DECISION_THRESHOLD_TEXT = "50%";

  const state = {
    leftFile: null,
    rightFile: null,
    leftUrl: null,
    rightUrl: null,
    isAnalyzing: false,
  };

  // data of the last finished analysis (used by the printable report)
  let lastReport = null;

  const leftCard = document.getElementById("left-eye-card");
  const leftInput = document.getElementById("left-eye-input");
  const leftBtn = document.getElementById("left-eye-btn");
  const leftClear = document.getElementById("left-eye-clear");
  const leftPlaceholder = document.getElementById("left-eye-placeholder");
  const leftPreviewBox = document.getElementById("left-eye-preview-box");
  const leftPreviewImg = document.getElementById("left-eye-preview-img");
  const leftFilename = document.getElementById("left-eye-filename");

  const rightCard = document.getElementById("right-eye-card");
  const rightInput = document.getElementById("right-eye-input");
  const rightBtn = document.getElementById("right-eye-btn");
  const rightClear = document.getElementById("right-eye-clear");
  const rightPlaceholder = document.getElementById("right-eye-placeholder");
  const rightPreviewBox = document.getElementById("right-eye-preview-box");
  const rightPreviewImg = document.getElementById("right-eye-preview-img");
  const rightFilename = document.getElementById("right-eye-filename");

  const viewResultBtn = document.getElementById("view-result-btn");
  const viewResultIcon = document.getElementById("view-result-icon");
  const viewResultLabel = document.getElementById("view-result-label");
  const statusMessage = document.getElementById("status-message");
  const resultBadge = document.getElementById("result-badge");
  const processingLoader = document.getElementById("processing-loader");
  const resultContent = document.getElementById("result-content");
  const resultSection = document.getElementById("result-section");
  const workspace = document.getElementById("workspace");
  const leftEyeResult = document.getElementById("left-eye-result");
  const rightEyeResult = document.getElementById("right-eye-result");
  const leftEyeBreakdown = document.getElementById("left-eye-breakdown");
  const rightEyeBreakdown = document.getElementById("right-eye-breakdown");

  const resultInfoList = document.getElementById("result-info-list");

  const printBtn = document.getElementById("print-report-btn");
  const patientDialog = document.getElementById("patient-dialog");
  const patientForm = document.getElementById("patient-form");
  const patientCancel = document.getElementById("patient-cancel");
  const patientName = document.getElementById("patient-name");
  const patientAge = document.getElementById("patient-age");
  const patientSex = document.getElementById("patient-sex");

  function showError(msg) {
    statusMessage.textContent = msg;
    statusMessage.hidden = false;
  }

  function clearError() {
    statusMessage.textContent = "";
    statusMessage.hidden = true;
  }

  function isValidImageFile(file) {
    if (!file) return false;
    return (
      ALLOWED_TYPES.includes(file.type) || ALLOWED_EXTENSIONS.test(file.name)
    );
  }

  function handleFileSelection(side, file) {
    if (state.isAnalyzing) return;
    clearError();
    if (!file) return;

    if (!isValidImageFile(file)) {
      showError(
        "Invalid file format. Please upload a JPG, JPEG, or PNG image.",
      );
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    if (side === "left") {
      if (state.leftUrl) URL.revokeObjectURL(state.leftUrl);
      state.leftFile = file;
      state.leftUrl = objectUrl;
      leftPreviewImg.src = objectUrl;
      leftFilename.textContent = file.name;
      leftPlaceholder.hidden = true;
      leftPreviewBox.hidden = false;
    } else {
      if (state.rightUrl) URL.revokeObjectURL(state.rightUrl);
      state.rightFile = file;
      state.rightUrl = objectUrl;
      rightPreviewImg.src = objectUrl;
      rightFilename.textContent = file.name;
      rightPlaceholder.hidden = true;
      rightPreviewBox.hidden = false;
    }
  }

  function clearSelection(side) {
    if (state.isAnalyzing) return;
    clearError();
    if (side === "left") {
      if (state.leftUrl) URL.revokeObjectURL(state.leftUrl);
      state.leftFile = null;
      state.leftUrl = null;
      leftInput.value = "";
      leftPreviewImg.src = "";
      leftFilename.textContent = "";
      leftPreviewBox.hidden = true;
      leftPlaceholder.hidden = false;
    } else {
      if (state.rightUrl) URL.revokeObjectURL(state.rightUrl);
      state.rightFile = null;
      state.rightUrl = null;
      rightInput.value = "";
      rightPreviewImg.src = "";
      rightFilename.textContent = "";
      rightPreviewBox.hidden = true;
      rightPlaceholder.hidden = false;
    }
  }

  function setAnalyzingState(analyzing) {
    state.isAnalyzing = analyzing;
    viewResultBtn.disabled = analyzing;
    leftBtn.disabled = analyzing;
    rightBtn.disabled = analyzing;
    leftClear.disabled = analyzing;
    rightClear.disabled = analyzing;

    leftCard.classList.toggle("is-analyzing", analyzing);
    rightCard.classList.toggle("is-analyzing", analyzing);

    processingLoader.hidden = !analyzing;
    resultContent.hidden = analyzing;

    if (analyzing) {
      printBtn.hidden = true;
      viewResultIcon.textContent = "hourglass_top";
      viewResultLabel.textContent = "Analyzing Scans...";
      resultBadge.textContent = "Processing";
    } else {
      viewResultIcon.textContent = "biotech";
      viewResultLabel.textContent = "View Result";
    }
  }

  function renderBreakdown(listEl, eyeData) {
    listEl.replaceChildren();
    if (!eyeData || !Array.isArray(eyeData.predictions)) return;

    eyeData.predictions.forEach(function (item) {
      const pct = Math.round(item.probability * 1000) / 10;

      // one compact row: label | bar | percent
      const li = document.createElement("li");
      li.className = "grid items-center gap-2 font-body text-label-sm";
      li.style.gridTemplateColumns = "minmax(8rem, 12rem) 1fr 2.75rem";

      const name = document.createElement("span");
      name.textContent = item.label;
      name.className = item.detected
        ? "text-light-primary font-semibold"
        : "text-light-on-surface-variant";

      const track = document.createElement("div");
      track.className =
        "h-1.5 w-full rounded-full bg-light-surface-container overflow-hidden";

      const fill = document.createElement("div");
      fill.className =
        "h-full rounded-full " +
        (item.detected ? "bg-light-secondary" : "bg-light-outline-variant");
      fill.style.width = Math.max(pct, 1) + "%";
      track.appendChild(fill);

      const value = document.createElement("span");
      value.textContent = pct.toFixed(1) + "%";
      value.className =
        "font-mono tabular-nums text-right " +
        (item.detected
          ? "text-light-primary font-semibold"
          : "text-light-on-surface-variant");

      li.append(name, track, value);
      listEl.appendChild(li);
    });
  }

  // ---------- Condition descriptions ----------
  // The text lives in the About section of index.html (data-condition cards),
  // so it only has to be edited in one place.
  function getConditionInfo(code) {
    const el = document.querySelector(
      '[data-condition="' + code + '"] .condition-desc',
    );
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function eyesLabel(eyes) {
    if (eyes.length === 2) return "Both eyes";
    return eyes[0] === "OS" ? "Left eye (OS)" : "Right eye (OD)";
  }

  // distinct detected conditions of both eyes, most confident first
  function collectDetected(data) {
    const found = {};
    [
      ["left", "OS"],
      ["right", "OD"],
    ].forEach(function (pair) {
      const eye = data && data[pair[0]];
      if (!eye || !Array.isArray(eye.predictions)) return;
      eye.predictions.forEach(function (item) {
        if (!item.detected) return;
        if (!found[item.code]) {
          found[item.code] = {
            code: item.code,
            label: item.label,
            eyes: [],
            best: 0,
          };
        }
        found[item.code].eyes.push(pair[1]);
        found[item.code].best = Math.max(found[item.code].best, item.probability);
      });
    });
    return Object.keys(found)
      .map(function (code) {
        const entry = found[code];
        entry.text = getConditionInfo(code);
        return entry;
      })
      .sort(function (a, b) {
        return b.best - a.best;
      });
  }

  const NO_FINDING_TEXT =
    "No condition passed the decision threshold. This does not rule out eye disease; please see an ophthalmologist if you have symptoms.";

  function renderConditionInfo(listEl, detected) {
    listEl.replaceChildren();

    if (detected.length === 0) {
      const li = document.createElement("li");
      li.className = "result-info-item";
      const p = document.createElement("p");
      p.textContent = NO_FINDING_TEXT;
      li.appendChild(p);
      listEl.appendChild(li);
      return;
    }

    detected.forEach(function (entry) {
      const li = document.createElement("li");
      li.className = "result-info-item";

      const head = document.createElement("div");
      head.className = "result-info-item-head";
      const name = document.createElement("strong");
      name.textContent = entry.label;
      const eyes = document.createElement("span");
      eyes.className = "result-info-eyes";
      eyes.textContent = eyesLabel(entry.eyes);
      head.append(name, eyes);

      const p = document.createElement("p");
      p.textContent = entry.text;

      li.append(head, p);
      listEl.appendChild(li);
    });
  }

  function showResultPanel() {
    workspace.classList.add("has-result");
    resultSection.hidden = false;
    // bring the inputs + result boxes to the top of the screen
    workspace.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }

  function hideResultPanel() {
    resultSection.hidden = true;
    workspace.classList.remove("has-result");
  }

  // Resolves once the scan beam has finished at least MIN_SCAN_SWEEPS full sweeps,
  // and always on a sweep boundary so the beam never stops half-way.
  function waitForScanSweeps(startedAt) {
    const elapsed = performance.now() - startedAt;
    const sweeps = Math.max(
      MIN_SCAN_SWEEPS,
      Math.ceil(elapsed / SCAN_SWEEP_MS),
    );
    const remaining = sweeps * SCAN_SWEEP_MS - elapsed;
    return new Promise(function (resolve) {
      setTimeout(resolve, Math.max(0, remaining));
    });
  }

  function revealMetric(el, text) {
    el.classList.remove("metric-revealed");
    el.textContent = text;
    void el.offsetWidth;
    el.classList.add("metric-revealed");
  }

  // ---------- Printable report ----------
  function formatReportDate(date) {
    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function reportCell(text, className) {
    const td = document.createElement("td");
    td.textContent = text;
    if (className) td.className = className;
    return td;
  }

  function fillReportEye(side, eyeData, imageUrl, fileName) {
    document.getElementById("report-" + side + "-img").src = imageUrl;
    document.getElementById("report-" + side + "-file").textContent = fileName;
    document.getElementById("report-" + side + "-summary").textContent =
      (eyeData && eyeData.summary) || "--";

    const body = document.getElementById("report-" + side + "-body");
    body.replaceChildren();
    if (!eyeData || !Array.isArray(eyeData.predictions)) return;

    eyeData.predictions.forEach(function (item) {
      const pct = Math.round(item.probability * 1000) / 10;
      const tr = document.createElement("tr");
      if (item.detected) tr.className = "is-detected";

      const confCell = document.createElement("td");
      const conf = document.createElement("div");
      conf.className = "rpt-conf";
      const bar = document.createElement("div");
      bar.className = "rpt-bar";
      const fill = document.createElement("i");
      fill.style.width = Math.max(pct, 1) + "%";
      bar.appendChild(fill);
      const value = document.createElement("span");
      value.className = "rpt-pct";
      value.textContent = pct.toFixed(1) + "%";
      conf.append(bar, value);
      confCell.appendChild(conf);

      tr.append(
        reportCell(item.label),
        confCell,
        reportCell(item.detected ? "Detected" : "\u2013"),
      );
      body.appendChild(tr);
    });
  }

  function fillReportConditions(detected) {
    const box = document.getElementById("report-conditions");
    box.replaceChildren();

    if (detected.length === 0) {
      const row = document.createElement("div");
      row.className = "rpt-cond";
      const label = document.createElement("div");
      label.className = "rpt-cond-name";
      label.textContent = "No condition detected";
      const text = document.createElement("div");
      text.className = "rpt-cond-text";
      text.textContent = NO_FINDING_TEXT;
      row.append(label, text);
      box.appendChild(row);
      return;
    }

    detected.forEach(function (entry) {
      const row = document.createElement("div");
      row.className = "rpt-cond";

      const label = document.createElement("div");
      label.className = "rpt-cond-name";
      const name = document.createElement("span");
      name.textContent = entry.label;
      const eyes = document.createElement("span");
      eyes.className = "rpt-cond-eyes";
      eyes.textContent = eyesLabel(entry.eyes);
      label.append(name, eyes);

      const text = document.createElement("div");
      text.className = "rpt-cond-text";
      text.textContent = entry.text;

      row.append(label, text);
      box.appendChild(row);
    });
  }

  function fillReport(patient) {
    document.getElementById("report-date").textContent = formatReportDate(
      lastReport.createdAt,
    );
    document.getElementById("report-name").textContent = patient.name;
    document.getElementById("report-age").textContent = patient.age
      ? patient.age + " years"
      : "";
    document.getElementById("report-sex").textContent = patient.sex;
    document.getElementById("report-threshold").textContent =
      DECISION_THRESHOLD_TEXT;

    fillReportEye(
      "left",
      lastReport.data.left,
      lastReport.leftUrl,
      lastReport.leftName,
    );
    fillReportEye(
      "right",
      lastReport.data.right,
      lastReport.rightUrl,
      lastReport.rightName,
    );
    fillReportConditions(collectDetected(lastReport.data));
  }

  async function printReport(patient) {
    if (!lastReport) return;
    fillReport(patient);

    // make sure both fundus images are ready before the print preview opens
    const images = [
      document.getElementById("report-left-img"),
      document.getElementById("report-right-img"),
    ];
    await Promise.all(
      images.map(function (img) {
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      }),
    );

    // the browser uses the page title as the default PDF file name
    const previousTitle = document.title;
    const day = lastReport.createdAt.toISOString().slice(0, 10);
    document.title = "Ocular Report - " + (patient.name || "Patient") + " - " + day;
    function restoreTitle() {
      document.title = previousTitle;
      window.removeEventListener("afterprint", restoreTitle);
    }
    window.addEventListener("afterprint", restoreTitle);

    window.print();
  }

  printBtn.addEventListener("click", function () {
    if (!lastReport) return;
    if (typeof patientDialog.showModal === "function") {
      patientDialog.showModal();
      patientName.focus();
    } else {
      printReport({ name: "", age: "", sex: "" });
    }
  });

  patientCancel.addEventListener("click", function () {
    patientDialog.close();
  });

  patientForm.addEventListener("submit", function (e) {
    e.preventDefault();
    patientDialog.close();
    printReport({
      name: patientName.value.trim(),
      age: patientAge.value.trim(),
      sex: patientSex.value,
    });
  });

  leftBtn.addEventListener("click", function () {
    leftInput.click();
  });
  rightBtn.addEventListener("click", function () {
    rightInput.click();
  });

  leftInput.addEventListener("change", function (e) {
    handleFileSelection("left", e.target.files && e.target.files[0]);
  });

  rightInput.addEventListener("change", function (e) {
    handleFileSelection("right", e.target.files && e.target.files[0]);
  });

  leftClear.addEventListener("click", function () {
    clearSelection("left");
  });
  rightClear.addEventListener("click", function () {
    clearSelection("right");
  });

  viewResultBtn.addEventListener("click", async function () {
    clearError();

    if (!state.leftFile || !state.rightFile) {
      showError(
        "Please upload both Left Eye (OS) and Right Eye (OD) scan images before viewing results.",
      );
      return;
    }

    const startedAt = performance.now();
    showResultPanel();
    setAnalyzingState(true);

    try {
      const formData = new FormData();
      formData.append("left_eye", state.leftFile);
      formData.append("right_eye", state.rightFile);

      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let detail = "";
        try {
          detail = (await response.json()).error || "";
        } catch (_) {}
        throw new Error(
          detail || `Server responded with status ${response.status}`,
        );
      }

      const payload = await response.json();

      await waitForScanSweeps(startedAt);

      // keep a copy of this result (and its images) for the printable report
      if (lastReport) {
        URL.revokeObjectURL(lastReport.leftUrl);
        URL.revokeObjectURL(lastReport.rightUrl);
      }
      lastReport = {
        data: payload,
        leftUrl: URL.createObjectURL(state.leftFile),
        rightUrl: URL.createObjectURL(state.rightFile),
        leftName: state.leftFile.name,
        rightName: state.rightFile.name,
        createdAt: new Date(),
      };
      patientForm.reset(); // a new analysis starts with empty patient details

      revealMetric(
        leftEyeResult,
        (payload.left && payload.left.summary) || "--",
      );
      revealMetric(
        rightEyeResult,
        (payload.right && payload.right.summary) || "--",
      );
      renderBreakdown(leftEyeBreakdown, payload.left);
      renderBreakdown(rightEyeBreakdown, payload.right);
      renderConditionInfo(resultInfoList, collectDetected(payload));
      resultBadge.textContent = "Completed";
      printBtn.hidden = false;
    } catch (err) {
      hideResultPanel();
      resultBadge.textContent = "Error";
      showError(
        `Could not get results from ${API_ENDPOINT}. Make sure the backend is running (${err.message}).`,
      );
    } finally {
      setAnalyzingState(false);
    }
  });
})();
