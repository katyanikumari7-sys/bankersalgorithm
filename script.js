(() => {
  "use strict";

  // Preset datasets for quick testing & viva demonstration
  const PRESETS = {
    safe: {
      name: "Classic Safe (Silberschatz 5×3)",
      n: 5,
      m: 3,
      available: [3, 3, 2],
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 2],
        [2, 1, 1],
        [0, 0, 2],
      ],
      max: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 2],
        [2, 2, 2],
        [4, 3, 3],
      ],
    },
    unsafe: {
      name: "Unsafe / Deadlock State (5×3)",
      n: 5,
      m: 3,
      available: [1, 0, 0],
      allocation: [
        [0, 1, 0],
        [2, 0, 0],
        [3, 0, 3],
        [2, 1, 1],
        [0, 0, 2],
      ],
      max: [
        [7, 5, 3],
        [3, 2, 2],
        [9, 0, 3],
        [4, 2, 2],
        [5, 3, 3],
      ],
    },
    small: {
      name: "Quick Demo (3×3)",
      n: 3,
      m: 3,
      available: [2, 1, 1],
      allocation: [
        [1, 0, 1],
        [0, 1, 0],
        [1, 1, 0],
      ],
      max: [
        [3, 2, 2],
        [2, 1, 1],
        [2, 2, 2],
      ],
    },
  };

  // Application state
  const state = {
    n: 5,
    m: 3,
    available: [],
    allocation: [],
    max: [],
    steps: [],
    currentStepIndex: -1,
    isSafe: null,
    safeSequence: [],
    blockedProcesses: [],
    playTimer: null,
    playDelay: 900,
    pendingRequest: null,
  };

  // DOM references
  const dom = {
    toggleIntroBtn: document.getElementById("toggleIntroBtn"),
    introSection: document.getElementById("introSection"),
    toast: document.getElementById("toast"),
    presetSafeBtn: document.getElementById("presetSafeBtn"),
    presetUnsafeBtn: document.getElementById("presetUnsafeBtn"),
    presetSmallBtn: document.getElementById("presetSmallBtn"),
    presetRandomBtn: document.getElementById("presetRandomBtn"),
    numProcesses: document.getElementById("numProcesses"),
    numResources: document.getElementById("numResources"),
    applyDimBtn: document.getElementById("applyDimBtn"),
    resetAllBtn: document.getElementById("resetAllBtn"),
    availableInputs: document.getElementById("availableInputs"),
    validationAlert: document.getElementById("validationAlert"),
    allocationTable: document.getElementById("allocationTable"),
    maxTable: document.getElementById("maxTable"),
    needTable: document.getElementById("needTable"),
    runSafetyBtn: document.getElementById("runSafetyBtn"),
    stepPrevBtn: document.getElementById("stepPrevBtn"),
    stepNextBtn: document.getElementById("stepNextBtn"),
    autoPlayBtn: document.getElementById("autoPlayBtn"),
    jumpEndBtn: document.getElementById("jumpEndBtn"),
    speedRange: document.getElementById("speedRange"),
    speedLabel: document.getElementById("speedLabel"),
    stepCounter: document.getElementById("stepCounter"),
    resultBanner: document.getElementById("resultBanner"),
    resultIcon: document.getElementById("resultIcon"),
    resultTitle: document.getElementById("resultTitle"),
    resultSubtitle: document.getElementById("resultSubtitle"),
    workVectorDisplay: document.getElementById("workVectorDisplay"),
    safeSequenceDisplay: document.getElementById("safeSequenceDisplay"),
    processCards: document.getElementById("processCards"),
    traceSummary: document.getElementById("traceSummary"),
    traceBody: document.getElementById("traceBody"),
    reqProcessSelect: document.getElementById("reqProcessSelect"),
    requestInputs: document.getElementById("requestInputs"),
    checkRequestBtn: document.getElementById("checkRequestBtn"),
    requestOutcome: document.getElementById("requestOutcome"),
  };

  let toastTimer = null;

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.add("hidden");
    }, 2600);
  }

  function resourceName(idx) {
    return String.fromCharCode(65 + idx); // A, B, C, D, E, F
  }

  function formatVec(vec) {
    return `[${vec.join(", ")}]`;
  }

  function cloneMatrix(mat) {
    return mat.map((row) => [...row]);
  }

  function computeNeed(maxMat, allocMat) {
    return maxMat.map((row, i) => row.map((val, j) => val - allocMat[i][j]));
  }

  function stopAutoPlay() {
    if (state.playTimer !== null) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
    dom.autoPlayBtn.textContent = "Auto-Play";
  }

  function setActivePresetButton(activeBtn) {
    [dom.presetSafeBtn, dom.presetUnsafeBtn, dom.presetSmallBtn, dom.presetRandomBtn].forEach(
      (btn) => btn.classList.remove("active")
    );
    if (activeBtn) activeBtn.classList.add("active");
  }

  function loadPreset(key, buttonEl) {
    stopAutoPlay();
    const p = PRESETS[key];
    state.n = p.n;
    state.m = p.m;
    state.available = [...p.available];
    state.allocation = cloneMatrix(p.allocation);
    state.max = cloneMatrix(p.max);
    dom.numProcesses.value = state.n;
    dom.numResources.value = state.m;
    setActivePresetButton(buttonEl);
    clearSimulationState();
    renderInputs();
    renderRequestControls();
    showToast(`Loaded: ${p.name}`);
  }

  function loadRandomExample() {
    stopAutoPlay();
    const n = Math.max(2, Math.min(8, parseInt(dom.numProcesses.value, 10) || 5));
    const m = Math.max(1, Math.min(6, parseInt(dom.numResources.value, 10) || 3));
    state.n = n;
    state.m = m;
    state.allocation = [];
    state.max = [];
    state.available = [];

    for (let j = 0; j < m; j++) {
      state.available.push(Math.floor(Math.random() * 4) + 1);
    }
    for (let i = 0; i < n; i++) {
      const allocRow = [];
      const maxRow = [];
      for (let j = 0; j < m; j++) {
        const a = Math.floor(Math.random() * 4);
        const need = Math.floor(Math.random() * 5);
        allocRow.push(a);
        maxRow.push(a + need);
      }
      state.allocation.push(allocRow);
      state.max.push(maxRow);
    }
    setActivePresetButton(dom.presetRandomBtn);
    clearSimulationState();
    renderInputs();
    renderRequestControls();
    showToast(`Generated random ${n}×${m} dataset`);
  }

  function resizeMatrices() {
    stopAutoPlay();
    const newN = Math.max(2, Math.min(8, parseInt(dom.numProcesses.value, 10) || 5));
    const newM = Math.max(1, Math.min(6, parseInt(dom.numResources.value, 10) || 3));
    dom.numProcesses.value = newN;
    dom.numResources.value = newM;

    const nextAvail = Array.from({ length: newM }, (_, j) => state.available[j] ?? 1);
    const nextAlloc = Array.from({ length: newN }, (_, i) =>
      Array.from({ length: newM }, (_, j) => (state.allocation[i]?.[j] ?? 0))
    );
    const nextMax = Array.from({ length: newN }, (_, i) =>
      Array.from({ length: newM }, (_, j) => {
        const prev = state.max[i]?.[j];
        if (prev !== undefined) return Math.max(prev, nextAlloc[i][j]);
        return nextAlloc[i][j] + 2;
      })
    );

    state.n = newN;
    state.m = newM;
    state.available = nextAvail;
    state.allocation = nextAlloc;
    state.max = nextMax;
    setActivePresetButton(null);
    clearSimulationState();
    renderInputs();
    renderRequestControls();
    showToast(`Resized to ${newN} processes and ${newM} resources`);
  }

  function clearToZero() {
    stopAutoPlay();
    state.available = Array(state.m).fill(0);
    state.allocation = Array.from({ length: state.n }, () => Array(state.m).fill(0));
    state.max = Array.from({ length: state.n }, () => Array(state.m).fill(0));
    setActivePresetButton(null);
    clearSimulationState();
    renderInputs();
    renderRequestControls();
    showToast("Cleared all matrix values to 0");
  }

  function clearSimulationState() {
    state.steps = [];
    state.currentStepIndex = -1;
    state.isSafe = null;
    state.safeSequence = [];
    state.blockedProcesses = [];
    state.pendingRequest = null;

    dom.stepPrevBtn.disabled = true;
    dom.stepNextBtn.disabled = true;
    dom.autoPlayBtn.disabled = true;
    dom.jumpEndBtn.disabled = true;
    dom.requestOutcome.classList.add("hidden");
    dom.requestOutcome.innerHTML = "";

    renderSimulationView();
  }

  // Validate inputs (non-negative integers and Allocation <= Max)
  function validateMatrices() {
    const errors = [];
    for (let j = 0; j < state.m; j++) {
      if (!Number.isInteger(state.available[j]) || state.available[j] < 0) {
        errors.push(`Available[${resourceName(j)}] must be ≥ 0.`);
      }
    }
    for (let i = 0; i < state.n; i++) {
      for (let j = 0; j < state.m; j++) {
        const a = state.allocation[i][j];
        const mx = state.max[i][j];
        if (a < 0 || mx < 0) {
          errors.push(`P${i} resource ${resourceName(j)} cannot be negative.`);
        } else if (a > mx) {
          errors.push(`P${i} (${resourceName(j)}): Allocation (${a}) exceeds Max (${mx}).`);
        }
      }
    }
    if (errors.length > 0) {
      dom.validationAlert.textContent = `Invalid input: ${errors[0]}`;
      dom.validationAlert.classList.remove("hidden");
      return false;
    }
    dom.validationAlert.classList.add("hidden");
    dom.validationAlert.textContent = "";
    return true;
  }

  // Render editable matrices + auto-computed Need matrix
  function renderInputs() {
    dom.availableInputs.innerHTML = "";
    for (let j = 0; j < state.m; j++) {
      const wrap = document.createElement("div");
      wrap.className = "vec-item";
      const label = document.createElement("span");
      label.textContent = resourceName(j);
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.max = "99";
      input.className = "cell-input";
      input.value = state.available[j];
      input.setAttribute("aria-label", `Available ${resourceName(j)}`);
      input.addEventListener("input", () => {
        const v = parseInt(input.value, 10);
        state.available[j] = Number.isNaN(v) ? 0 : Math.max(0, v);
        clearSimulationState();
        updateNeedAndValidation();
      });
      wrap.append(label, input);
      dom.availableInputs.appendChild(wrap);
    }

    buildMatrixTable(dom.allocationTable, state.allocation, "allocation");
    buildMatrixTable(dom.maxTable, state.max, "max");
    renderNeedTable();
    validateMatrices();
    renderSimulationView();
  }

  function buildMatrixTable(tableEl, matrix, kind) {
    tableEl.innerHTML = "";
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.textContent = "Proc";
    headRow.appendChild(corner);

    for (let j = 0; j < state.m; j++) {
      const th = document.createElement("th");
      th.textContent = resourceName(j);
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    tableEl.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (let i = 0; i < state.n; i++) {
      const tr = document.createElement("tr");
      tr.dataset.proc = String(i);
      const pCell = document.createElement("td");
      pCell.className = "proc-label";
      pCell.textContent = `P${i}`;
      tr.appendChild(pCell);

      for (let j = 0; j < state.m; j++) {
        const td = document.createElement("td");
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.max = "99";
        input.className = "cell-input";
        input.value = matrix[i][j];
        input.dataset.row = String(i);
        input.dataset.col = String(j);
        input.setAttribute("aria-label", `${kind} P${i} ${resourceName(j)}`);
        input.addEventListener("input", () => {
          const v = parseInt(input.value, 10);
          matrix[i][j] = Number.isNaN(v) ? 0 : Math.max(0, v);
          setActivePresetButton(null);
          clearSimulationState();
          updateNeedAndValidation();
        });
        td.appendChild(input);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    tableEl.appendChild(tbody);
  }

  function renderNeedTable() {
    const need = computeNeed(state.max, state.allocation);
    dom.needTable.innerHTML = "";
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.textContent = "Proc";
    headRow.appendChild(corner);

    for (let j = 0; j < state.m; j++) {
      const th = document.createElement("th");
      th.textContent = resourceName(j);
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    dom.needTable.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (let i = 0; i < state.n; i++) {
      const tr = document.createElement("tr");
      tr.dataset.proc = String(i);
      const pCell = document.createElement("td");
      pCell.className = "proc-label";
      pCell.textContent = `P${i}`;
      tr.appendChild(pCell);

      for (let j = 0; j < state.m; j++) {
        const td = document.createElement("td");
        const span = document.createElement("span");
        span.className = "need-cell" + (need[i][j] < 0 ? " invalid" : "");
        span.textContent = String(need[i][j]);
        td.appendChild(span);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    dom.needTable.appendChild(tbody);
  }

  function updateNeedAndValidation() {
    renderNeedTable();
    const allocInputs = dom.allocationTable.querySelectorAll(".cell-input");
    const maxInputs = dom.maxTable.querySelectorAll(".cell-input");
    allocInputs.forEach((inp) => {
      const r = Number(inp.dataset.row);
      const c = Number(inp.dataset.col);
      inp.classList.toggle("invalid", state.allocation[r][c] > state.max[r][c]);
    });
    maxInputs.forEach((inp) => {
      const r = Number(inp.dataset.row);
      const c = Number(inp.dataset.col);
      inp.classList.toggle("invalid", state.allocation[r][c] > state.max[r][c]);
    });
    validateMatrices();
    renderSimulationView();
  }

  // Core Banker's Safety Algorithm (produces full step-by-step trace)
  function executeSafetyAlgorithm(available, allocation, max) {
    const n = allocation.length;
    const m = available.length;
    const need = computeNeed(max, allocation);
    const work = [...available];
    const finish = Array(n).fill(false);
    const safeSequence = [];
    const steps = [];

    let progress = true;
    while (safeSequence.length < n && progress) {
      progress = false;
      for (let i = 0; i < n; i++) {
        if (finish[i]) continue;

        const workBefore = [...work];
        const canRun = need[i].every((val, j) => val <= work[j]);

        if (canRun) {
          for (let j = 0; j < m; j++) {
            work[j] += allocation[i][j];
          }
          finish[i] = true;
          safeSequence.push(i);
          progress = true;

          steps.push({
            stepNum: steps.length + 1,
            proc: i,
            needRow: [...need[i]],
            allocRow: [...allocation[i]],
            workBefore,
            workAfter: [...work],
            status: "granted",
            finishSnapshot: [...finish],
            seqSnapshot: [...safeSequence],
            note: `Need[${i}] ≤ Work → P${i} executes & releases ${formatVec(allocation[i])}`,
          });
        } else {
          steps.push({
            stepNum: steps.length + 1,
            proc: i,
            needRow: [...need[i]],
            allocRow: [...allocation[i]],
            workBefore,
            workAfter: [...workBefore],
            status: "waiting",
            finishSnapshot: [...finish],
            seqSnapshot: [...safeSequence],
            note: `Need[${i}] > Work → P${i} must wait`,
          });
        }
      }
    }

    const blockedProcesses = [];
    for (let i = 0; i < n; i++) {
      if (!finish[i]) blockedProcesses.push(i);
    }

    const isSafe = blockedProcesses.length === 0;
    return { isSafe, safeSequence, blockedProcesses, steps };
  }

  function startSafetySimulation() {
    stopAutoPlay();
    if (!validateMatrices()) {
      showToast("Fix invalid matrix entries before running.");
      return;
    }

    const result = executeSafetyAlgorithm(state.available, state.allocation, state.max);
    state.steps = result.steps;
    state.isSafe = result.isSafe;
    state.safeSequence = result.safeSequence;
    state.blockedProcesses = result.blockedProcesses;
    state.currentStepIndex = 0;

    dom.stepPrevBtn.disabled = false;
    dom.stepNextBtn.disabled = false;
    dom.autoPlayBtn.disabled = false;
    dom.jumpEndBtn.disabled = false;

    renderSimulationView();
    toggleAutoPlay(true);
  }

  function toggleAutoPlay(forceStart = false) {
    if (!forceStart && state.playTimer !== null) {
      stopAutoPlay();
      return;
    }
    if (state.steps.length === 0) return;
    if (state.currentStepIndex >= state.steps.length - 1) {
      state.currentStepIndex = 0;
      renderSimulationView();
    }
    dom.autoPlayBtn.textContent = "Pause";
    state.playTimer = setInterval(() => {
      if (state.currentStepIndex < state.steps.length - 1) {
        state.currentStepIndex += 1;
        renderSimulationView();
      } else {
        stopAutoPlay();
      }
    }, state.playDelay);
  }

  function stepNext() {
    stopAutoPlay();
    if (state.currentStepIndex < state.steps.length - 1) {
      state.currentStepIndex += 1;
      renderSimulationView();
    }
  }

  function stepPrev() {
    stopAutoPlay();
    if (state.currentStepIndex > 0) {
      state.currentStepIndex -= 1;
      renderSimulationView();
    }
  }

  function jumpToEnd() {
    stopAutoPlay();
    if (state.steps.length > 0) {
      state.currentStepIndex = state.steps.length - 1;
      renderSimulationView();
    }
  }

  // Highlight rows across Allocation, Max, and Need tables
  function applyTableRowHighlights(activeStep, isAtEnd) {
    const tables = [dom.allocationTable, dom.maxTable, dom.needTable];
    tables.forEach((tbl) => {
      const rows = tbl.querySelectorAll("tbody tr");
      rows.forEach((tr) => {
        tr.classList.remove("row-checking", "row-finished", "row-blocked");
        if (!activeStep) return;
        const p = Number(tr.dataset.proc);
        if (isAtEnd && !state.isSafe && state.blockedProcesses.includes(p)) {
          tr.classList.add("row-blocked");
        } else if (activeStep.finishSnapshot[p]) {
          tr.classList.add("row-finished");
        } else if (activeStep.proc === p) {
          tr.classList.add("row-checking");
        }
      });
    });
  }

  // Render live Work vector, Safe Sequence, Process cards, Banner, and Trace log
  function renderSimulationView() {
    const hasSteps = state.steps.length > 0 && state.currentStepIndex >= 0;
    const currentStep = hasSteps ? state.steps[state.currentStepIndex] : null;
    const isAtEnd = hasSteps && state.currentStepIndex === state.steps.length - 1;

    if (!hasSteps) {
      dom.stepCounter.textContent = "Ready to simulate";
    } else {
      dom.stepCounter.textContent = `Step ${state.currentStepIndex + 1} of ${state.steps.length}`;
      dom.stepPrevBtn.disabled = state.currentStepIndex <= 0;
      dom.stepNextBtn.disabled = state.currentStepIndex >= state.steps.length - 1;
    }

    dom.resultBanner.className = "result-banner";
    if (!hasSteps) {
      dom.resultBanner.classList.add("result-idle");
      dom.resultIcon.textContent = "●";
      dom.resultTitle.textContent = 'Click "Run Safety Algorithm" to start';
      dom.resultSubtitle.textContent = "Use Next Step or Auto-Play to inspect each Need ≤ Work comparison.";
    } else if (!isAtEnd) {
      dom.resultBanner.classList.add("result-running");
      dom.resultIcon.textContent = "→";
      dom.resultTitle.textContent = `Checking Process P${currentStep.proc}`;
      dom.resultSubtitle.textContent = currentStep.note;
    } else if (state.isSafe) {
      dom.resultBanner.classList.add("result-safe");
      dom.resultIcon.textContent = "✓";
      const seqStr = state.safeSequence.map((p) => `P${p}`).join(" → ");
      dom.resultTitle.textContent = `SAFE STATE FOUND! Sequence: < ${seqStr} >`;
      dom.resultSubtitle.textContent =
        "All processes can complete without deadlock. Resources are safely reclaimed at each step.";
    } else {
      dom.resultBanner.classList.add("result-unsafe");
      dom.resultIcon.textContent = "✕";
      const blockedStr = state.blockedProcesses.map((p) => `P${p}`).join(", ");
      dom.resultTitle.textContent = "UNSAFE STATE — Potential Deadlock Detected!";
      dom.resultSubtitle.textContent = `No remaining process can satisfy Need ≤ Work. Blocked processes: ${blockedStr}.`;
    }

    const displayWork = currentStep ? currentStep.workAfter : state.available;
    dom.workVectorDisplay.innerHTML = "";
    displayWork.forEach((val, j) => {
      const b = document.createElement("div");
      b.className = "vec-badge";
      b.innerHTML = `<span>${resourceName(j)}</span>${val}`;
      dom.workVectorDisplay.appendChild(b);
    });

    const seq = currentStep ? currentStep.seqSnapshot : [];
    dom.safeSequenceDisplay.innerHTML = "";
    if (seq.length === 0) {
      const empty = document.createElement("span");
      empty.className = "muted";
      empty.textContent = hasSteps ? "Waiting for an eligible process..." : "No processes completed yet";
      dom.safeSequenceDisplay.appendChild(empty);
    } else {
      seq.forEach((p, idx) => {
        const node = document.createElement("span");
        node.className = "seq-node";
        node.textContent = `P${p}`;
        dom.safeSequenceDisplay.appendChild(node);
        if (idx < seq.length - 1) {
          const arrow = document.createElement("span");
          arrow.className = "seq-arrow";
          arrow.textContent = "→";
          dom.safeSequenceDisplay.appendChild(arrow);
        }
      });
    }

    const need = computeNeed(state.max, state.allocation);
    dom.processCards.innerHTML = "";
    for (let i = 0; i < state.n; i++) {
      const card = document.createElement("div");
      card.className = "proc-card";
      let statusLabel = "Pending";

      if (currentStep) {
        if (isAtEnd && !state.isSafe && state.blockedProcesses.includes(i)) {
          card.classList.add("blocked");
          statusLabel = "Blocked";
        } else if (currentStep.finishSnapshot[i]) {
          card.classList.add("finished");
          statusLabel = "Finished";
        } else if (currentStep.proc === i) {
          card.classList.add("checking");
          statusLabel = currentStep.status === "waiting" ? "Waiting" : "Checking";
        }
      }

      card.innerHTML = `
        <div class="proc-card-head">
          <span>P${i}</span>
          <span class="proc-status">${statusLabel}</span>
        </div>
        <div class="proc-meta">Need: ${formatVec(need[i])}</div>
      `;
      dom.processCards.appendChild(card);
    }

    applyTableRowHighlights(currentStep, isAtEnd);

    dom.traceBody.innerHTML = "";
    if (!hasSteps) {
      dom.traceSummary.textContent = "0 steps recorded";
      dom.traceBody.innerHTML =
        '<tr class="empty-row"><td colspan="6">Run the simulation to view the step-by-step execution trace.</td></tr>';
      return;
    }

    const visibleCount = state.currentStepIndex + 1;
    dom.traceSummary.textContent = `${visibleCount} / ${state.steps.length} steps shown`;

    for (let k = 0; k < visibleCount; k++) {
      const st = state.steps[k];
      const tr = document.createElement("tr");
      if (k === state.currentStepIndex) tr.className = "active-step";

      const badgeHtml =
        st.status === "granted"
          ? '<span class="tag tag-pass">True — Executed</span>'
          : '<span class="tag tag-wait">False — Skipped</span>';

      tr.innerHTML = `
        <td>#${st.stepNum}</td>
        <td><strong>P${st.proc}</strong></td>
        <td>${formatVec(st.needRow)}</td>
        <td>${formatVec(st.workBefore)}</td>
        <td>${badgeHtml}</td>
        <td>${formatVec(st.workAfter)}</td>
      `;
      dom.traceBody.appendChild(tr);
    }

    const traceWrap = dom.traceBody.closest(".trace-scroll");
    if (traceWrap) {
      traceWrap.scrollTop = traceWrap.scrollHeight;
    }
  }

  // Resource-Request Algorithm UI & Logic
  function renderRequestControls() {
    dom.reqProcessSelect.innerHTML = "";
    for (let i = 0; i < state.n; i++) {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = `Process P${i}`;
      dom.reqProcessSelect.appendChild(opt);
    }

    dom.requestInputs.innerHTML = "";
    for (let j = 0; j < state.m; j++) {
      const wrap = document.createElement("div");
      wrap.className = "vec-item";
      const label = document.createElement("span");
      label.textContent = resourceName(j);
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.max = "99";
      input.className = "cell-input req-cell";
      input.value = j === 0 ? "1" : "0";
      input.setAttribute("aria-label", `Request ${resourceName(j)}`);
      wrap.append(label, input);
      dom.requestInputs.appendChild(wrap);
    }
  }

  function testResourceRequest() {
    stopAutoPlay();
    if (!validateMatrices()) {
      showToast("Fix invalid matrix entries before testing a request.");
      return;
    }

    const proc = parseInt(dom.reqProcessSelect.value, 10) || 0;
    const reqInputs = dom.requestInputs.querySelectorAll(".req-cell");
    const request = Array.from(reqInputs).map((inp) => Math.max(0, parseInt(inp.value, 10) || 0));
    const need = computeNeed(state.max, state.allocation);

    const checks = [];
    const withinNeed = request.every((val, j) => val <= need[proc][j]);
    checks.push(
      `<strong>Step 1 (Request ≤ Need[${proc}]):</strong> ${formatVec(request)} ≤ ${formatVec(need[proc])} → ${
        withinNeed ? "Passed" : "Failed (exceeded max claim)"
      }`
    );

    if (!withinNeed) {
      renderRequestOutcome(
        false,
        `Request Denied for P${proc}: Exceeds Maximum Claim`,
        checks,
        "A process cannot request more resources than its declared remaining Need."
      );
      return;
    }

    const withinAvail = request.every((val, j) => val <= state.available[j]);
    checks.push(
      `<strong>Step 2 (Request ≤ Available):</strong> ${formatVec(request)} ≤ ${formatVec(state.available)} → ${
        withinAvail ? "Passed" : "Failed (insufficient available resources)"
      }`
    );

    if (!withinAvail) {
      renderRequestOutcome(
        false,
        `Request Delayed for P${proc}: Resources Unavailable`,
        checks,
        "P" + proc + " must wait because enough free resource instances are not currently available."
      );
      return;
    }

    // Step 3: Pretend-allocate and run Safety Algorithm
    const testAvail = state.available.map((v, j) => v - request[j]);
    const testAlloc = cloneMatrix(state.allocation);
    for (let j = 0; j < state.m; j++) {
      testAlloc[proc][j] += request[j];
    }
    const safety = executeSafetyAlgorithm(testAvail, testAlloc, state.max);

    if (safety.isSafe) {
      const seqStr = safety.safeSequence.map((p) => `P${p}`).join(" → ");
      checks.push(
        `<strong>Step 3 (Safety Check):</strong> Pretend Available = ${formatVec(
          testAvail
        )} → <strong>SAFE</strong> (&lt; ${seqStr} &gt;)`
      );
      state.pendingRequest = { proc, request, testAvail, testAlloc };
      renderRequestOutcome(
        true,
        `Request Can Be Granted Safely to P${proc}!`,
        checks,
        "Granting this request keeps the system in a safe state. You can apply it directly to the matrices.",
        true
      );
    } else {
      checks.push(
        `<strong>Step 3 (Safety Check):</strong> Pretend Available = ${formatVec(
          testAvail
        )} → <strong>UNSAFE</strong> (would block ${safety.blockedProcesses.map((p) => `P${p}`).join(", ")})`
      );
      state.pendingRequest = null;
      renderRequestOutcome(
        false,
        `Request Denied for P${proc}: Would Lead to Unsafe State`,
        checks,
        "Allocation rolled back to prevent potential deadlock."
      );
    }
  }

  function renderRequestOutcome(isGranted, title, checks, summary, allowCommit = false) {
    dom.requestOutcome.className = "request-outcome " + (isGranted ? "outcome-safe" : "outcome-deny");
    dom.requestOutcome.innerHTML = `
      <h4>${title}</h4>
      <ul>${checks.map((c) => `<li>${c}</li>`).join("")}</ul>
      <p class="muted" style="margin-bottom:${allowCommit ? "12px" : "0"}">${summary}</p>
    `;

    if (allowCommit) {
      const commitBtn = document.createElement("button");
      commitBtn.type = "button";
      commitBtn.className = "btn btn-primary";
      commitBtn.textContent = "Apply Allocation & Re-Run Simulation";
      commitBtn.addEventListener("click", () => {
        if (!state.pendingRequest) return;
        state.available = [...state.pendingRequest.testAvail];
        state.allocation = cloneMatrix(state.pendingRequest.testAlloc);
        const appliedProc = state.pendingRequest.proc;
        setActivePresetButton(null);
        clearSimulationState();
        renderInputs();
        startSafetySimulation();
        showToast(`Applied resource request to P${appliedProc}`);
      });
      dom.requestOutcome.appendChild(commitBtn);
    }

    dom.requestOutcome.classList.remove("hidden");
  }

  // Event listeners
  dom.toggleIntroBtn.addEventListener("click", () => {
    const isHidden = dom.introSection.classList.toggle("hidden");
    dom.toggleIntroBtn.textContent = isHidden ? "Show Concept Guide" : "Hide Concept Guide";
    dom.toggleIntroBtn.setAttribute("aria-expanded", String(!isHidden));
  });

  dom.presetSafeBtn.addEventListener("click", () => loadPreset("safe", dom.presetSafeBtn));
  dom.presetUnsafeBtn.addEventListener("click", () => loadPreset("unsafe", dom.presetUnsafeBtn));
  dom.presetSmallBtn.addEventListener("click", () => loadPreset("small", dom.presetSmallBtn));
  dom.presetRandomBtn.addEventListener("click", loadRandomExample);

  dom.applyDimBtn.addEventListener("click", resizeMatrices);
  dom.resetAllBtn.addEventListener("click", clearToZero);

  dom.runSafetyBtn.addEventListener("click", startSafetySimulation);
  dom.stepPrevBtn.addEventListener("click", stepPrev);
  dom.stepNextBtn.addEventListener("click", stepNext);
  dom.autoPlayBtn.addEventListener("click", () => toggleAutoPlay(false));
  dom.jumpEndBtn.addEventListener("click", jumpToEnd);

  dom.speedRange.addEventListener("input", () => {
    state.playDelay = parseInt(dom.speedRange.value, 10) || 900;
    dom.speedLabel.textContent = `${(state.playDelay / 1000).toFixed(2).replace(/0$/, "")}s`;
    if (state.playTimer !== null) {
      stopAutoPlay();
      toggleAutoPlay(true);
    }
  });

  dom.checkRequestBtn.addEventListener("click", testResourceRequest);

  // Initialize with classic safe example
  loadPreset("safe", dom.presetSafeBtn);
})();