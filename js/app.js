// app.js - Controlador principal de la aplicación OptimaSolve
// Utiliza las funciones expuestas en el ámbito global (window)

// --- ESTADO GLOBAL DE LA APLICACIÓN ---
let currentView = "dashboard";
let currentMethod = "graphical"; // "graphical" | "simplex" | "two_phase"
window.currentMethod = currentMethod;

// Colores por método
const METHOD_COLORS = {
  graphical: { primary: "#1E824C", hover: "#186A3F", bg: "#d1fae5", light: "#ecfdf5" },
  simplex:   { primary: "#D97706", hover: "#B45309", bg: "#fef3c7", light: "#fffbeb" },
  two_phase: { primary: "#2563EB", hover: "#1D4ED8", bg: "#dbeafe", light: "#eff6ff" }
};
let currentMethodColor = METHOD_COLORS.graphical;
window.currentMethodColor = currentMethodColor;
let activeGoal = "max"; // "max" | "min"

// Datos por defecto para inicializar el formulario
let modelData = {
  objCoeffs: ["", ""],
  constraints: [
    { coeffs: ["", ""], type: "<=", rhs: "" },
    { coeffs: ["", ""], type: "<=", rhs: "" }
  ]
};

document.addEventListener("DOMContentLoaded", () => {
  // Inicializar la SPA
  switchMainView("dashboard");
  setupNavigationEventListeners();
  setupFormEventListeners();
  setupResultTabs();
  
  // Registrar funciones globales para los botones onclick del HTML
  window.addNewVariable = addNewVariable;
  window.removeLastVariable = removeLastVariable;
  window.addNewConstraintCard = addNewConstraintCard;
  window.removeConstraintCard = removeConstraintCard;
  window.excludeVariable = excludeVariable;
  window.setObjectiveMeta = setObjectiveMeta;
  window.navigateToSolver = navigateToSolver;
  window.switchMainView = switchMainView;
  window.closeDrawer = closeDrawer;
  window.drawerNavigate = drawerNavigate;
  window.clearAllHistory = clearAllHistory;
  window.loadHistoryItem = loadHistoryItem;
  window.deleteHistoryItem = deleteHistoryItem;
  window.toggleHelpModal = toggleHelpModal;
  window.closeHelpModal = closeHelpModal;

  // Cargar historial al iniciar
  renderHistoryList();
});

// --- ENRUTADOR DE PANTALLAS (SPA) ---
function switchMainView(viewId) {
  currentView = viewId;

  // 1. Ocultar todas las secciones
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  
  // 2. Mostrar la sección activa
  const activeSec = document.getElementById(`view-${viewId}`);
  if (activeSec) activeSec.classList.remove("hidden");

  // 3. Adaptar el Header (Menú vs Flecha Atrás)
  const headerBtn = document.getElementById("header-menu-btn");
  const headerTitle = document.getElementById("header-title");
  
  if (viewId === "dashboard") {
    headerBtn.innerText = "menu";
    headerTitle.innerText = "OptimaSolve";
    document.getElementById("solve-fab-container").classList.add("hidden");
  } else {
    headerBtn.innerText = "arrow_back";
    
    if (viewId === "solver") {
      headerTitle.innerText = "Formular Modelo";
      document.getElementById("solve-fab-container").classList.remove("hidden");
    } else if (viewId === "results") {
      headerTitle.innerText = "Resultados";
      document.getElementById("solve-fab-container").classList.add("hidden");
    } else if (viewId === "history") {
      headerTitle.innerText = "Historial";
      document.getElementById("solve-fab-container").classList.add("hidden");
    }
  }

  // 4. Actualizar botones de la barra inferior (Bottom Navigation)
  updateBottomNavBar(viewId);
}

function updateBottomNavBar(viewId) {
  const btnDashboard = document.getElementById("nav-btn-dashboard");
  const btnSolver = document.getElementById("nav-btn-solver");
  const btnHistory = document.getElementById("nav-btn-history");

  const activeClasses = ["text-primary", "bg-secondary-container", "text-on-secondary-container", "font-semibold"];
  const inactiveClasses = ["text-on-surface-variant", "hover:text-primary"];

  // Limpiar clases
  [btnDashboard, btnSolver, btnHistory].forEach(btn => {
    if (!btn) return;
    btn.classList.remove(...activeClasses);
    btn.classList.add(...inactiveClasses);
    const icon = btn.querySelector(".material-symbols-outlined");
    if (icon) icon.style.fontVariationSettings = "'FILL' 0";
  });

  // Activar el correspondiente
  if (viewId === "dashboard" && btnDashboard) {
    btnDashboard.classList.add(...activeClasses);
    btnDashboard.classList.remove(...inactiveClasses);
    const icon = btnDashboard.querySelector(".material-symbols-outlined");
    if (icon) icon.style.fontVariationSettings = "'FILL' 1";
  } else if (viewId === "solver" || viewId === "results") {
    if (btnSolver) {
      btnSolver.classList.add(...activeClasses);
      btnSolver.classList.remove(...inactiveClasses);
      const icon = btnSolver.querySelector(".material-symbols-outlined");
      if (icon) icon.style.fontVariationSettings = "'FILL' 1";
    }
  } else if (viewId === "history" && btnHistory) {
    btnHistory.classList.add(...activeClasses);
    btnHistory.classList.remove(...inactiveClasses);
    const icon = btnHistory.querySelector(".material-symbols-outlined");
    if (icon) icon.style.fontVariationSettings = "'FILL' 1";
  }
}

// --- NAVEGACIÓN ---
function navigateToSolver(method) {
  currentMethod = method;
  window.currentMethod = method;
  currentMethodColor = METHOD_COLORS[method] || METHOD_COLORS.graphical;
  window.currentMethodColor = currentMethodColor;

  // Configurar título del solver e icono
  const title = document.getElementById("solver-method-title");
  const icon = document.getElementById("solver-method-icon");
  const headerTitle = document.getElementById("header-title");
  const solveBtn = document.getElementById("optimasolve-solve-btn");
  const addConstraintBtn = document.getElementById("btn-add-constraint");

  // Aplicar color del método al header title y icono de la vista solver
  if (headerTitle) {
    headerTitle.style.color = currentMethodColor.primary;
  }
  if (icon) {
    icon.style.color = currentMethodColor.primary;
  }
  if (title) {
    title.style.color = currentMethodColor.primary;
  }
  if (solveBtn) {
    solveBtn.style.setProperty("--method-primary", currentMethodColor.primary);
    solveBtn.style.setProperty("--method-primary-hover", currentMethodColor.hover);
  }
  if (addConstraintBtn) {
    addConstraintBtn.style.setProperty("--method-primary", currentMethodColor.primary);
    addConstraintBtn.style.setProperty("--method-light", currentMethodColor.light);
  }

  if (method === "graphical") {
    title.innerText = "Método Gráfico";
    icon.innerText = "show_chart";
    
    // Forzar variables a 2
    modelData.objCoeffs = ["", ""];
    modelData.constraints.forEach(c => {
      c.coeffs = ["", ""];
    });
  } else {
    if (method === "simplex") {
      title.innerText = "Método Simplex";
      icon.innerText = "grid_on";
    } else if (method === "two_phase") {
      title.innerText = "Método de Dos Fases";
      icon.innerText = "layers";
    }
  }

  // Actualizar colores del selector MAX / MIN
  setObjectiveMeta(activeGoal);

  renderForm(modelData.objCoeffs, modelData.constraints, method);
  switchMainView("solver");
}

// --- SELECCIÓN DE META (MAX / MIN) ---
function setObjectiveMeta(meta) {
  activeGoal = meta;
  document.getElementById("objective-meta").value = meta;

  const btnMax = document.getElementById("btn-meta-max");
  const btnMin = document.getElementById("btn-meta-min");
  const mc = window.currentMethodColor || { primary: "#00288e" };

  if (meta === "max") {
    btnMax.className = "px-md py-1 rounded-md font-bold text-xs shadow-sm";
    btnMax.style.backgroundColor = mc.primary;
    btnMax.style.color = "#ffffff";

    btnMin.className = "px-md py-1 rounded-md text-on-surface-variant text-xs";
    btnMin.style.backgroundColor = "";
    btnMin.style.color = "";
  } else {
    btnMin.className = "px-md py-1 rounded-md font-bold text-xs shadow-sm";
    btnMin.style.backgroundColor = mc.primary;
    btnMin.style.color = "#ffffff";

    btnMax.className = "px-md py-1 rounded-md text-on-surface-variant text-xs";
    btnMax.style.backgroundColor = "";
    btnMax.style.color = "";
  }
}

// --- MANIPULACIÓN DINÁMICA DE CAMPOS ---
function addNewVariable() {
  const state = readFormValues();
  
  // Agregar una columna vacía
  state.objCoeffs.push("");
  state.constraints.forEach(c => {
    c.coeffs.push("");
  });

  modelData.objCoeffs = state.objCoeffs;
  modelData.constraints = state.constraints;

  renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
}

function removeLastVariable() {
  const state = readFormValues();
  if (state.objCoeffs.length <= 2) return;

  state.objCoeffs.pop();
  state.constraints.forEach(c => {
    c.coeffs.pop();
  });

  modelData.objCoeffs = state.objCoeffs;
  modelData.constraints = state.constraints;

  renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
}

function addNewConstraintCard() {
  const state = readFormValues();
  const varCount = state.objCoeffs.length;

  state.constraints.push({
    coeffs: Array(varCount).fill(""),
    type: "<=", // Por defecto restricción <=
    rhs: ""
  });

  modelData.objCoeffs = state.objCoeffs;
  modelData.constraints = state.constraints;

  renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
}

function removeConstraintCard(idx) {
  const state = readFormValues();
  if (state.constraints.length <= 1) {
    alert("Debe haber al menos una restricción.");
    return;
  }

  state.constraints.splice(idx, 1);

  modelData.objCoeffs = state.objCoeffs;
  modelData.constraints = state.constraints;

  renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
}

function excludeVariable(iIdx, jIdx) {
  const state = readFormValues();
  state.constraints[iIdx].coeffs[jIdx] = null;
  modelData.objCoeffs = state.objCoeffs;
  modelData.constraints = state.constraints;
  renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
}

// --- GESTIÓN DE EVENTOS DE NAVEGACIÓN ---
function setupNavigationEventListeners() {
  const headerBtn = document.getElementById("header-menu-btn");
  
  // Clic en botón del header (Menu o Volver)
  headerBtn.addEventListener("click", () => {
    if (currentView === "dashboard") {
      openDrawer();
    } else if (currentView === "solver") {
      switchMainView("dashboard");
    } else if (currentView === "results") {
      switchMainView("solver");
    } else if (currentView === "history") {
      switchMainView("dashboard");
    }
  });
}

function openDrawer() {
  const drawer = document.getElementById("drawer");
  const panel = drawer.querySelector("div");
  
  drawer.classList.remove("hidden");
  setTimeout(() => {
    drawer.classList.add("opacity-100");
    panel.classList.remove("-translate-x-full");
  }, 10);
}

function closeDrawer(e) {
  if (e && e.target !== e.currentTarget) return; // Si clic en panel interno, no cerrar

  const drawer = document.getElementById("drawer");
  const panel = drawer.querySelector("div");

  panel.classList.add("-translate-x-full");
  drawer.classList.remove("opacity-100");
  setTimeout(() => drawer.classList.add("hidden"), 300);
}

function drawerNavigate(viewId) {
  closeDrawer(null);
  
  if (viewId === "graphical" || viewId === "simplex" || viewId === "two_phase") {
    navigateToSolver(viewId);
  } else {
    switchMainView(viewId);
  }
}

// --- FORMULARIOS Y CÁLCULOS ---
function setupFormEventListeners() {
  const solveFab = document.getElementById("optimasolve-solve-btn");
  const fillExampleBtn = document.getElementById("btn-fill-example-optimasolve");
  const clearFieldsBtn = document.getElementById("btn-clear-fields-optimasolve");

  solveFab.addEventListener("click", () => {
    // Validar el formulario manualmente dado que el FAB está fuera del formulario
    const form = document.getElementById("optimasolve-model-form");
    if (!form.reportValidity()) {
      return;
    }

    const state = readFormValues();
    
    // Validar si el método es gráfico y hay variables distintas de 2
    if (currentMethod === "graphical" && state.objCoeffs.length !== 2) {
      alert("El método gráfico solo soporta exactamente 2 variables de decisión.");
      return;
    }

    // Resolver usando solver
    let calculationMethod = currentMethod;
    if (currentMethod === "graphical") {
      calculationMethod = "two_phase"; // Resolver analíticamente mediante 2 fases
    }

    const solverResult = solveLP(activeGoal, state.objCoeffs, state.constraints, calculationMethod);

    // 1. Mostrar resumen y formulación
    const parsedObjective = state.objCoeffs.map(v => Fraction.parse(v));
    const parsedConstraints = state.constraints.map(c => ({
      coeffs: c.coeffs.map(coef => Fraction.parse(coef === null || coef === undefined ? "0" : coef)),
      type: c.type,
      rhs: Fraction.parse(c.rhs)
    }));

    renderOptimalSummary(solverResult, activeGoal, parsedObjective);
    renderFormulationDisplay(activeGoal, parsedObjective, parsedConstraints);
    renderJustification(solverResult, activeGoal, parsedObjective, parsedConstraints);
    
    // 2. Renderizar holguras / excedentes
    renderConstraintsAnalysis(solverResult, parsedConstraints);

    // 3. Renderizar paso a paso
    renderSimplexSteps(solverResult);

    // 4. Mostrar y pintar gráfico SVG solo para el Método Gráfico
    const tabGraphicalBtn = document.getElementById("btn-results-tab-graphical");
    if (currentMethod === "graphical") {
      tabGraphicalBtn.classList.remove("hidden");
      
      const graphData = solveGraphical(activeGoal, parsedObjective, parsedConstraints);
      renderGraphical(graphData, activeGoal);
    } else {
      tabGraphicalBtn.classList.add("hidden");
    }

    // Mostrar u ocultar pestaña de proceso simplex (Proceso del ejercicio)
    const tabSimplexBtn = document.getElementById("btn-results-tab-simplex");
    if (tabSimplexBtn) {
      if (currentMethod === "simplex" || currentMethod === "two_phase") {
        tabSimplexBtn.classList.remove("hidden");
      } else {
        tabSimplexBtn.classList.add("hidden");
      }
    }

    // 5. Guardar en Historial si resolvió exitosamente
    if (solverResult.success) {
      saveToHistory({
        method: currentMethod,
        optType: activeGoal,
        objCoeffs: state.objCoeffs,
        constraints: state.constraints
      }, solverResult);
    }

    // Ir a vista resultados
    switchMainView("results");
    
    // Activar por defecto la primera pestaña de resultados
    activateResultTab("results-tab-summary");
  });

  fillExampleBtn.addEventListener("click", () => {
    // Llamar a ui.js para rellenar ejemplos e importarlos aquí
    // Para simplificar, definimos los presets directamente para mantener consistencia rápida
    let coeffs = ["3", "2"];
    let constraints = [
      { coeffs: ["2", "1"], type: "<=", rhs: "18" },
      { coeffs: ["2", "3"], type: "<=", rhs: "42" }
    ];
    let goal = "max";

    if (currentMethod === "simplex") {
      coeffs = ["3", "5"];
      constraints = [
        { coeffs: ["1", "1"], type: "<=", rhs: "4" },
        { coeffs: ["1", "2"], type: "<=", rhs: "6" },
        { coeffs: ["3", "2"], type: "<=", rhs: "18" }
      ];
      goal = "max";
    } else if (currentMethod === "two_phase") {
      coeffs = ["3", "5"];
      constraints = [
        { coeffs: ["1", "1"], type: ">=", rhs: "3" },
        { coeffs: ["2", "1"], type: ">=", rhs: "4" }
      ];
      goal = "min";
    }

    modelData.objCoeffs = coeffs;
    modelData.constraints = constraints;
    setObjectiveMeta(goal);

    renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
  });

  clearFieldsBtn.addEventListener("click", () => {
    const state = readFormValues();
    modelData.objCoeffs = state.objCoeffs.map(() => "");
    modelData.constraints = state.constraints.map(c => ({
      coeffs: c.coeffs.map(() => ""),
      type: c.type,
      rhs: ""
    }));

    renderForm(modelData.objCoeffs, modelData.constraints, currentMethod);
  });
}

// --- PESTAÑAS DE RESULTADOS ---
function setupResultTabs() {
  const tabs = document.querySelectorAll(".results-tab-btn");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tabTarget;
      activateResultTab(target);
    });
  });
}

function activateResultTab(tabId) {
  // Limpiar botones y contenidos
  document.querySelectorAll(".results-tab-btn").forEach(btn => {
    btn.classList.remove("active", "border-primary", "text-primary");
    btn.classList.add("border-transparent", "text-on-surface-variant");
  });
  document.querySelectorAll(".results-tab-content").forEach(cont => {
    cont.classList.remove("block");
    cont.classList.add("hidden");
  });

  // Activar seleccionado
  const activeBtn = document.querySelector(`[data-tab-target="${tabId}"]`);
  const activeCont = document.getElementById(tabId);

  if (activeBtn && activeCont) {
    activeBtn.classList.add("active", "border-primary", "text-primary");
    activeBtn.classList.remove("border-transparent", "text-on-surface-variant");
    activeCont.classList.remove("hidden");
    activeCont.classList.add("block");
  }
}

// --- HISTORIAL EN LOCALSTORAGE ---
function saveToHistory(model, results) {
  let history = JSON.parse(localStorage.getItem("optimasolve_history") || "[]");
  
  // Formatear fecha
  const date = new Date();
  const dateString = `${date.getDate()}/${date.getMonth()+1}/${date.getFullYear()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;

  const historyItem = {
    date: dateString,
    method: model.method,
    optType: model.optType,
    objCoeffs: model.objCoeffs,
    constraints: model.constraints,
    zOpt: results.zOpt.toString()
  };

  // Insertar al inicio
  history.unshift(historyItem);
  
  // Limitar a los 10 últimos para no desbordar
  if (history.length > 10) history.pop();

  localStorage.setItem("optimasolve_history", JSON.stringify(history));
  renderHistoryList();
}

function renderHistoryList() {
  const container = document.getElementById("history-list-container");
  let history = JSON.parse(localStorage.getItem("optimasolve_history") || "[]");

  if (history.length === 0) {
    container.innerHTML = `
      <div class="text-center p-lg border border-dashed border-outline-variant rounded-xl text-xs text-on-surface-variant">
        No hay registros en el historial. ¡Resuelve un problema para guardar tus cálculos!
      </div>
    `;
    return;
  }

  let html = "";
  history.forEach((item, idx) => {
    let methodText = "Método Gráfico";
    let badgeColorStyle = "background-color: #d1fae5; color: #1E824C; border: 1px solid #6ee7b7;";
    if (item.method === "simplex") {
      methodText = "Método Simplex";
      badgeColorStyle = "background-color: #fef3c7; color: #D97706; border: 1px solid #fcd34d;";
    } else if (item.method === "two_phase") {
      methodText = "Dos Fases";
      badgeColorStyle = "background-color: #dbeafe; color: #2563EB; border: 1px solid #93c5fd;";
    }

    const optLabel = item.optType === "max" ? "MAX" : "MIN";
    const varCount = item.objCoeffs.length;
    const consCount = item.constraints.length;

    html += `
      <div class="bg-surface-container-lowest border border-outline-variant p-md rounded-xl shadow-sm flex items-center justify-between gap-md group hover:border-primary transition-colors">
        <div class="space-y-1 cursor-pointer flex-1" onclick="loadHistoryItem(${idx})">
          <div class="flex items-center gap-xs">
            <span class="text-[10px] font-bold px-sm py-0.5 rounded border" style="${badgeColorStyle}">${methodText}</span>
            <span class="text-[9px] text-outline">${item.date}</span>
          </div>
          <h4 class="font-bold text-sm text-on-surface">Z = ${item.zOpt} (${optLabel})</h4>
          <p class="text-[10px] text-on-surface-variant">${varCount} variables, ${consCount} restricciones</p>
        </div>
        <button class="text-on-surface-variant hover:text-error transition-colors p-sm" onclick="deleteHistoryItem(${idx})">
          <span class="material-symbols-outlined text-body-lg">delete</span>
        </button>
      </div>
    `;
  });

  container.innerHTML = html;
}

function loadHistoryItem(index) {
  let history = JSON.parse(localStorage.getItem("optimasolve_history") || "[]");
  const item = history[index];
  if (!item) return;

  // Restaurar el estado de variables de la app
  modelData.objCoeffs = item.objCoeffs;
  modelData.constraints = item.constraints;
  activeGoal = item.optType;
  
  // Configurar metadatos del solver
  setObjectiveMeta(item.optType);
  navigateToSolver(item.method);
}

function deleteHistoryItem(index) {
  let history = JSON.parse(localStorage.getItem("optimasolve_history") || "[]");
  history.splice(index, 1);
  localStorage.setItem("optimasolve_history", JSON.stringify(history));
  renderHistoryList();
}

function clearAllHistory() {
  if (confirm("¿Estás seguro de que deseas eliminar todo el historial de cálculos?")) {
    localStorage.removeItem("optimasolve_history");
    renderHistoryList();
  }
}

// --- MODAL DE AYUDA ---
function toggleHelpModal(show) {
  const modal = document.getElementById("help-modal");
  const panel = modal.querySelector("div");
  
  if (show) {
    modal.classList.remove("hidden");
    setTimeout(() => {
      modal.classList.add("opacity-100");
      panel.classList.remove("scale-95");
      panel.classList.add("scale-100");
    }, 10);
  } else {
    panel.classList.remove("scale-100");
    panel.classList.add("scale-95");
    modal.classList.remove("opacity-100");
    setTimeout(() => modal.classList.add("hidden"), 300);
  }
}

function closeHelpModal(e) {
  if (e && e.target === e.currentTarget) {
    toggleHelpModal(false);
  }
}
