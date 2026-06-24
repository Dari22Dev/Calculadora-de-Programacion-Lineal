// Helper to format linear expressions omitting 0 terms and formatting signs nicely
function formatLinearExpr(coeffs) {
  let expr = "";
  coeffs.forEach((coef, idx) => {
    if (coef.isZero()) return;
    
    let term = "";
    if (coef.equals(new Fraction(1))) {
      term = `x<sub>${idx + 1}</sub>`;
    } else if (coef.equals(new Fraction(-1))) {
      term = `-x<sub>${idx + 1}</sub>`;
    } else {
      term = `${coef.toString()}x<sub>${idx + 1}</sub>`;
    }

    if (expr === "") {
      expr = term;
    } else {
      if (term.startsWith("-")) {
        expr += ` - ${term.substring(1)}`;
      } else {
        expr += ` + ${term}`;
      }
    }
  });
  return expr || "0";
}

// Renders the entire form preserving existing values
function renderForm(objCoeffs, constraints, method) {
  const objList = document.getElementById("objective-variables-list");
  const consContainer = document.getElementById("optimasolve-constraints-container");
  const nonNegativityNotice = document.getElementById("non-negativity-notice");
  const graphicalNotice = document.getElementById("graphical-variables-notice");

  const varCount = objCoeffs.length;

  // 1. Renderizar Función Objetivo
  objList.innerHTML = "";
  
  const zLabel = document.createElement("span");
  zLabel.className = "font-mono-num text-mono-num font-bold mr-xs";
  zLabel.style.color = window.currentMethodColor ? window.currentMethodColor.primary : "#00288e";
  zLabel.innerText = "Z =";
  objList.appendChild(zLabel);

  for (let j = 0; j < varCount; j++) {
    const varDiv = document.createElement("div");
    varDiv.className = "input-focus-ring flex items-center bg-surface border border-outline-variant rounded-lg overflow-hidden h-10 card-transition";
    varDiv.innerHTML = `
      <input type="text" class="w-16 h-full py-0 px-sm bg-transparent border-none focus:ring-0 text-center font-mono-num text-mono-num obj-coeff-input" placeholder="0" value="${objCoeffs[j]}" required />
      <span class="px-sm text-on-surface-variant font-mono-num text-mono-num border-l border-outline-variant bg-surface-container-low h-full flex items-center">x<sub>${j + 1}</sub></span>
    `;
    objList.appendChild(varDiv);

    if (j < varCount - 1) {
      const plus = document.createElement("span");
      plus.className = "font-mono-num text-mono-num text-on-surface-variant px-xs";
      plus.innerText = "+";
      objList.appendChild(plus);
    }
  }

  // Agregar botones de añadir/quitar variables si no es método gráfico
  if (method !== "graphical") {
    graphicalNotice.classList.add("hidden");
    
    const btnGroup = document.createElement("div");
    btnGroup.className = "flex gap-xs ml-sm items-center";
    
    // Botón añadir variable
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "w-9 h-9 flex items-center justify-center rounded-full border-2 border-dashed border-outline-variant text-outline hover:border-primary hover:text-primary transition-colors active:scale-95";
    addBtn.innerHTML = `<span class="material-symbols-outlined text-sm">add</span>`;
    addBtn.onclick = () => window.addNewVariable();
    btnGroup.appendChild(addBtn);

    // Botón quitar variable (solo si hay más de 2)
    if (varCount > 2) {
      const subBtn = document.createElement("button");
      subBtn.type = "button";
      subBtn.className = "w-9 h-9 flex items-center justify-center rounded-full border-2 border-dashed border-outline-variant text-outline hover:border-error hover:text-error transition-colors active:scale-95";
      subBtn.innerHTML = `<span class="material-symbols-outlined text-sm">remove</span>`;
      subBtn.onclick = () => window.removeLastVariable();
      btnGroup.appendChild(subBtn);
    }
    
    objList.appendChild(btnGroup);
  } else {
    // Es método gráfico, bloquear variables
    graphicalNotice.classList.remove("hidden");
  }

  // 2. Renderizar Restricciones
  consContainer.innerHTML = "";

  constraints.forEach((cons, iIdx) => {
    const card = document.createElement("div");
    card.className = "constraint-card-element bg-surface-container-lowest border border-outline-variant rounded-xl py-sm px-md shadow-sm relative group card-transition hover:border-primary/30";

    const contentDiv = document.createElement("div");
    contentDiv.className = "flex flex-wrap items-center gap-sm mt-xs";

    // Encontrar qué variables están activas
    const activeSlots = [];

    for (let j = 0; j < varCount; j++) {
      const coeffVal = cons.coeffs[j];
      const isExcluded = (coeffVal === null || coeffVal === undefined);

      if (!isExcluded) {
        // Variable activa: renderizar input
        const inpDiv = document.createElement("div");
        inpDiv.className = "input-focus-ring flex items-center bg-surface border border-outline-variant rounded-lg overflow-hidden h-10 card-transition";
        inpDiv.dataset.varIdx = j; // data attribute para leer su valor después
        
        inpDiv.innerHTML = `
          <input type="text" class="w-16 h-full py-0 px-sm bg-transparent border-none focus:ring-0 text-center font-mono-num text-mono-num coeff-input-field" placeholder="0" value="${coeffVal}" required />
          <span class="px-sm text-on-surface-variant font-mono-num text-mono-num border-l border-outline-variant bg-surface-container-low h-full flex items-center">x<sub>${j + 1}</sub></span>
          <button type="button" class="text-on-surface-variant hover:text-error transition-colors px-xs h-full flex items-center border-l border-outline-variant bg-surface-container-low" onclick="window.excludeVariable(${iIdx}, ${j})">
            <span class="material-symbols-outlined text-[16px]">close</span>
          </button>
        `;
        activeSlots.push(inpDiv);
      }
    }

    // Agregar elementos a contentDiv con signos '+' intercalados
    for (let k = 0; k < activeSlots.length; k++) {
      contentDiv.appendChild(activeSlots[k]);

      if (k < activeSlots.length - 1) {
        const plus = document.createElement("span");
        plus.className = "text-on-surface-variant font-semibold";
        plus.innerText = "+";
        contentDiv.appendChild(plus);
      }
    }

    // Dropdown del signo
    const selectDiv = document.createElement("div");
    selectDiv.className = "flex items-center bg-surface-container border border-outline-variant rounded-lg h-10 card-transition";
    
    const select = document.createElement("select");
    select.className = "bg-transparent border-none focus:ring-0 font-mono-num text-mono-num text-on-surface cursor-pointer pl-sm pr-xl h-full py-0 text-sm";
    
    const signs = ["<=", ">=", "="];
    signs.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.innerText = s === "<=" ? "≤" : (s === ">=" ? "≥" : "=");
      if (cons.type === s) opt.selected = true;
      select.appendChild(opt);
    });
    selectDiv.appendChild(select);
    contentDiv.appendChild(selectDiv);

    // Input del término independiente
    const rhsDiv = document.createElement("div");
    rhsDiv.className = "input-focus-ring flex items-center bg-surface border border-outline-variant rounded-lg h-10 card-transition px-sm";
    rhsDiv.innerHTML = `
      <input type="text" class="w-20 h-full py-0 px-sm bg-transparent border-none focus:ring-0 text-center font-mono-num text-mono-num rhs-input-field" placeholder="0" value="${cons.rhs}" required />
    `;
    contentDiv.appendChild(rhsDiv);

    card.appendChild(contentDiv);

    // Botón eliminar restricción (siempre visible para tactil, con opacity-60)
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "absolute top-2 right-2 text-on-surface-variant hover:text-error transition-colors p-xs";
    delBtn.innerHTML = `<span class="material-symbols-outlined text-[20px]">cancel</span>`;
    delBtn.onclick = () => window.removeConstraintCard(iIdx);
    card.appendChild(delBtn);

    consContainer.appendChild(card);
  });

  // 3. Condición de No Negatividad
  if (method === "graphical") {
    nonNegativityNotice.innerHTML = "Condición de no negatividad: x<sub>1</sub>, x<sub>2</sub> &ge; 0";
  } else {
    nonNegativityNotice.innerHTML = "Condición de no negatividad: x<sub>1</sub>, x<sub>2</sub>, ..., x<sub>n</sub> &ge; 0";
  }
}

// Lee los valores actuales del DOM
function readFormValues() {
  const objCoeffs = [];
  const objInputs = document.querySelectorAll(".obj-coeff-input");
  objInputs.forEach(inp => {
    let val = inp.value.trim();
    if (val !== "") {
      try {
        if (Fraction.parse(val).isZero()) {
          val = "1";
          inp.value = "1";
        }
      } catch (e) {}
    }
    objCoeffs.push(val);
  });

  const constraints = [];
  const cards = document.querySelectorAll(".constraint-card-element");
  cards.forEach(card => {
    // Inicializar array de coeficientes con null
    const varCount = objCoeffs.length;
    const coeffs = Array(varCount).fill(null);
    
    // Buscar todos los inputs de coeficientes activos
    const coeffInputs = card.querySelectorAll(".coeff-input-field");
    coeffInputs.forEach(inp => {
      // Obtener el varIdx del div padre
      const parentDiv = inp.closest("[data-var-idx]");
      if (parentDiv) {
        const j = parseInt(parentDiv.dataset.varIdx);
        let val = inp.value.trim();
        if (val !== "") {
          try {
            if (Fraction.parse(val).isZero()) {
              val = "1";
              inp.value = "1";
            }
          } catch (e) {}
        }
        coeffs[j] = val;
      }
    });

    const type = card.querySelector("select").value;
    const rhs = card.querySelector(".rhs-input-field").value.trim();

    constraints.push({ coeffs, type, rhs });
  });

  return { objCoeffs, constraints };
}

// Determina el tipo de solución y proporciona una explicación matemática detallada
function classifyLPResult(result) {
  const isGraphical = (window.currentMethod === "graphical");

  if (!result.success) {
    const errorStr = (result.error || "").toLowerCase();

    if (errorStr.includes("no acotado") || errorStr.includes("unbounded")) {
      return {
        type: "Solución No Acotada (Ilimitada)",
        badgeText: "No Acotada",
        badgeStyle: "background-color: #fef3c7; color: #92400e; border: 1px solid #f59e0b;",
        explanation: isGraphical
          ? "La región factible es abierta e ilimitada en la dirección de la optimización, permitiendo que el valor de la función objetivo crezca o decrezca indefinidamente hacia el infinito sin violar ninguna de las restricciones del modelo."
          : "La región factible es abierta en la dirección de la optimización, permitiendo que el valor de la función objetivo crezca o decrezca indefinidamente hacia el infinito sin violar ninguna de las restricciones. En el método Simplex, esto ocurre cuando se elige una columna de entrada (variable que entra) pero no se tienen coeficientes positivos en esa columna para realizar la prueba del cociente mínimo (no hay una restricción que limite el crecimiento de la variable)."
      };
    } else if (errorStr.includes("contradicción matemática")) {
      return {
        type: "Solución Inexistente (Infactible)",
        badgeText: "Infactible",
        badgeStyle: "background-color: #fee2e2; color: #991b1b; border: 1px solid #ef4444;",
        explanation: "El algoritmo detectó una contradicción matemática. El sistema de restricciones genera una región factible vacía."
      };
    } else {
      return {
        type: "Solución Inexistente (Infactible)",
        badgeText: "Infactible",
        badgeStyle: "background-color: #fee2e2; color: #991b1b; border: 1px solid #ef4444;",
        explanation: isGraphical
          ? "Las restricciones del modelo no presentan una intersección común en el primer cuadrante, por lo tanto, la región factible es un conjunto vacío y no existe solución factible."
          : "No existe ningún punto que satisfaga simultáneamente todas las restricciones del modelo. La región factible es un conjunto vacío. En el método Dos Fases o Simplex, esto se detecta cuando, al finalizar el algoritmo, las variables artificiales no logran eliminarse de la base y permanecen en ella con un valor positivo en la solución óptima."
      };
    }
  }

  // Si tiene éxito, analizar la última tabla simplex
  const lastStep = result.steps && result.steps.length > 0 ? result.steps[result.steps.length - 1] : null;
  
  let isDegenerate = false;
  const degenerateVars = [];
  let isMultiple = false;
  const zeroNonBasicVars = [];

  if (lastStep && !isGraphical) {
    const matrix = lastStep.matrix;
    const colHeaders = lastStep.colHeaders;
    const rowHeaders = lastStep.rowHeaders;
    const numRows = matrix.length;
    const numCols = matrix[0].length;

    // 1. Verificar Degeneración: al menos una de las variables básicas tiene un valor igual a cero en los términos independientes
    for (let i = 0; i < numRows - 1; i++) {
      const val = matrix[i][numCols - 1];
      if (val.isZero()) {
        isDegenerate = true;
        degenerateVars.push(rowHeaders[i]);
      }
    }

    // 2. Verificar Soluciones Múltiples: variable no básica con coeficiente cero en fila Z
    const basicVars = rowHeaders.slice(0, numRows - 1);
    for (let j = 0; j < numCols - 1; j++) {
      const colName = colHeaders[j];
      if (!basicVars.includes(colName)) {
        const coeff = matrix[numRows - 1][j];
        if (coeff.isZero()) {
          isMultiple = true;
          zeroNonBasicVars.push(colName);
        }
      }
    }
  } else if (lastStep && isGraphical) {
    // Si es método gráfico, también podemos verificar soluciones múltiples analizando la última tabla algebraicamente de forma transparente al usuario
    const matrix = lastStep.matrix;
    const colHeaders = lastStep.colHeaders;
    const rowHeaders = lastStep.rowHeaders;
    const numRows = matrix.length;
    const numCols = matrix[0].length;
    const basicVars = rowHeaders.slice(0, numRows - 1);
    for (let j = 0; j < numCols - 1; j++) {
      const colName = colHeaders[j];
      if (!basicVars.includes(colName)) {
        const coeff = matrix[numRows - 1][j];
        if (coeff.isZero()) {
          isMultiple = true;
        }
      }
    }
  }

  let type = "Solución Óptima Única";
  let explanation = isGraphical
    ? "Existe un único vértice en la frontera de la región factible que maximiza o minimiza la función objetivo."
    : "Existe un solo punto en la región factible que maximiza o minimiza la función objetivo. En el método Simplex, esto se verifica porque todos los coeficientes de las variables no básicas en la fila Z tienen el signo adecuado y no hay ceros en la fila Z para las variables no básicas, garantizando que cualquier cambio en la base empeoraría el valor de la función objetivo.";

  if (isMultiple) {
    type = "Soluciones Múltiples (Alternativas)";
    explanation = isGraphical
      ? "Existen infinitas soluciones óptimas que producen el mismo valor óptimo de Z. Gráficamente, esto ocurre cuando la recta de la función objetivo coincide con un segmento (borde) activo de la frontera de la región factible."
      : "Existen infinitas soluciones óptimas que producen el mismo valor máximo o mínimo de Z. Gráficamente, esto ocurre cuando la función objetivo es paralela a una restricción activa. En el método Simplex, esto se identifica porque en la tabla óptima, una variable no básica (" + zeroNonBasicVars.join(", ") + ") tiene un coeficiente de cero en la fila de la función objetivo Z, lo que indica que podría entrar a la base sin alterar el valor óptimo de Z.";
  }

  if (isDegenerate && !isGraphical) {
    type += " (Degenerada)";
    explanation += "<br/><br/><strong>Nota de Degeneración:</strong> La solución es degenerada porque al menos una de las variables básicas (" + degenerateVars.join(", ") + ") tiene un valor igual a cero. En el método Simplex, esto puede causar 'estancamiento' (ciclaje), donde el algoritmo realiza iteraciones (pivoteos) sin mejorar el valor de la función objetivo.";
  }

  const mc = window.currentMethodColor || { primary: "#00288e", bg: "#d1fae5" };
  return {
    type,
    badgeText: isMultiple ? "Múltiples" : (isDegenerate && !isGraphical ? "Degenerada" : "Óptima Única"),
    badgeStyle: isMultiple ? "background-color: #e0f2fe; color: #075985; border: 1px solid #38bdf8;" : 
                 (isDegenerate && !isGraphical) ? "background-color: #ffedd5; color: #9a3412; border: 1px solid #fb923c;" : 
                 `background-color: ${mc.bg}; color: ${mc.primary}; border: 1px solid ${mc.primary};`,
    explanation,
    isMultiple,
    isDegenerate: isGraphical ? false : isDegenerate
  };
}

// Rellena la solución del Hero de resultados
function renderOptimalSummary(result, optType, objective) {
  const heroGrid = document.getElementById("results-hero-grid");
  const badge = document.getElementById("results-feasibility-badge");
  const classified = classifyLPResult(result);
  const isGraphical = (window.currentMethod === "graphical");
  const mc = window.currentMethodColor || { primary: "#00288e", bg: "#dde1ff", light: "#f0f2ff" };

  // Aplicar barra de color del método en la tarjeta hero
  const heroBar = document.getElementById("results-hero-bar");
  if (heroBar) heroBar.style.backgroundColor = mc.primary;

  if (!result.success) {
    badge.className = "px-md py-xs rounded-full flex items-center gap-xs text-[10px] font-semibold animate-pulse";
    badge.style.cssText = classified.badgeStyle;
    badge.innerHTML = `
      <span class="material-symbols-outlined text-[16px]">error</span>
      <span>${classified.badgeText}</span>
    `;

    const errorText = isGraphical 
      ? "No se ha encontrado ninguna combinación de valores en el primer cuadrante que satisfaga todas las restricciones establecidas simultáneamente."
      : result.error;

    heroGrid.innerHTML = `
      <div class="col-span-3 border border-error/20 bg-error/5 p-md rounded-lg text-xs text-error font-medium">
        <h4 class="font-bold mb-xs">${classified.type}:</h4>
        <p class="mb-xs">${errorText}</p>
        <p class="text-[11px] text-on-surface-variant font-normal leading-relaxed mt-sm">${classified.explanation}</p>
      </div>
    `;
    return;
  }

  badge.className = "px-md py-xs rounded-full flex items-center gap-xs text-[10px] font-semibold";
  badge.style.cssText = classified.badgeStyle;
  badge.innerHTML = `
    <span class="material-symbols-outlined text-[16px]" style="font-variation-settings: 'FILL' 1;">check_circle</span>
    <span>${classified.badgeText}</span>
  `;

  // Renderizar Z con color del método
  let html = `
    <div class="flex flex-col items-center justify-center p-md rounded-lg border-2" style="background-color:${mc.light}; border-color:${mc.primary};">
      <span class="text-[10px] uppercase font-bold mb-xs" style="color:${mc.primary};">Óptimo: ${optType === "max" ? "MAX" : "MIN"} Z</span>
      <span class="font-bold text-2xl font-mono-num" style="color:${mc.primary}; text-decoration: underline double ${mc.primary} 2px;">${result.zOpt.toHtml()}</span>
    </div>
  `;

  // Renderizar variables
  for (const [varName, varVal] of Object.entries(result.solution)) {
    const subIdx = varName.substring(1);
    const subLabel = `x<sub>${subIdx}</sub>`;
    html += `
      <div class="flex flex-col items-center justify-center p-md bg-surface-container-low rounded-lg border border-outline-variant">
        <span class="text-[10px] uppercase font-bold text-on-surface-variant mb-xs">Variable ${subLabel}</span>
        <span class="font-bold text-xl text-on-surface font-mono-num">${varVal.toHtml()}</span>
      </div>
    `;
  }

  heroGrid.innerHTML = html;
}

function renderFormulationDisplay(optType, objective, constraints) {
  const display = document.getElementById("results-formulation-display");
  const mc = window.currentMethodColor || { primary: "#00288e", bg: "#dde1ff", light: "#f0f2ff" };
  
  let html = `<div><strong style="color: ${mc.primary};">${optType.toUpperCase()} Z</strong> = `;
  html += objective.map((c, idx) => `${c.toString()}x<sub>${idx + 1}</sub>`).join(" + ") + "</div>";
  html += `<div class="mt-sm font-semibold text-outline text-xs">SUJETO A:</div>`;
  html += `<div class="space-y-1 pl-md border-l border-outline-variant mt-xs text-xs">`;
  
  constraints.forEach((cons, idx) => {
    const expr = formatLinearExpr(cons.coeffs);
    const typeLabel = cons.type === "<=" ? "≤" : (cons.type === ">=" ? "≥" : "=");
    html += `<div>R${idx + 1}: &nbsp; ${expr} ${typeLabel} ${cons.rhs.toString()}</div>`;
  });

  const varNames = Array.from({ length: objective.length }, (_, j) => `x<sub>${j + 1}</sub>`).join(", ");
  html += `<div>${varNames} &ge; 0</div>`;
  html += `</div>`;

  display.innerHTML = html;
}

// Realiza y renderiza el análisis de holguras de las restricciones
function renderConstraintsAnalysis(result, constraints) {
  const container = document.getElementById("optimasolve-constraints-analysis-container");
  container.innerHTML = "";

  if (!result.success) {
    container.innerHTML = `<div class="text-xs text-on-surface-variant">No disponible para problemas infactibles.</div>`;
    return;
  }

  constraints.forEach((cons, idx) => {
    // Calcular LHS: Suma(a_ij * x_j*)
    let lhs = new Fraction(0);
    cons.coeffs.forEach((coef, vIdx) => {
      const varName = `x${vIdx + 1}`;
      const optVal = result.solution[varName] || new Fraction(0);
      lhs = lhs.add(coef.mul(optVal));
    });

    // Calcular Holgura (Slack) o Exceso (Surplus)
    let slack = new Fraction(0);
    const rhs = cons.rhs;
    const diff = rhs.sub(lhs);

    if (cons.type === "<=") {
      slack = diff; // Slack = b - LHS
    } else if (cons.type === ">=") {
      slack = lhs.sub(rhs); // Surplus = LHS - b
    } else {
      slack = diff; // Para igualdad, debe ser 0
    }

    const isBinding = slack.isZero() || Math.abs(slack.toFloat()) < 1e-9;
    const mc = window.currentMethodColor || { primary: "#006c49", bg: "#d1fae5" };
    
    // Crear tarjeta de restricción
    const card = document.createElement("div");
    card.className = "bg-surface-container-lowest border border-outline-variant p-md rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-md group hover:border-primary transition-colors";
    
    const exprText = formatLinearExpr(cons.coeffs);
    const typeLabel = cons.type === "<=" ? "≤" : (cons.type === ">=" ? "≥" : "=");

    card.innerHTML = `
      <div class="space-y-1">
        <div class="flex items-center gap-sm">
          <span class="font-bold text-[10px] px-xs py-0.5 rounded" style="${isBinding ? `background-color:${mc.bg}; color:${mc.primary};` : 'background-color:#f0f0f0; color:#6b7280;'}">R${idx + 1}</span>
          <code class="font-mono-num text-xs">${exprText} ${typeLabel} ${rhs.toString()}</code>
        </div>
        <p class="text-xs text-on-surface-variant">Lado Izquierdo Evaluado: ${lhs.toString()}</p>
      </div>
      <div class="flex items-center gap-lg">
        <div class="text-right">
          <p class="text-[9px] uppercase font-bold text-on-surface-variant leading-none mb-1">${cons.type === ">=" ? 'Exceso' : 'Holgura'}</p>
          <span class="font-mono-num text-xs font-semibold">${slack.toHtml()} (${slack.toFloat().toFixed(2)})</span>
        </div>
        <div class="px-sm py-1 rounded-full text-[10px] font-bold flex items-center gap-1" style="${isBinding ? `background-color:${mc.bg}; color:${mc.primary};` : 'background-color:#f3f4f6; color:#6b7280;'}">
          <span class="material-symbols-outlined text-[14px]">${isBinding ? 'lock' : 'lock_open'}</span>
          <span>${isBinding ? 'ACTIVA' : 'INACTIVA'}</span>
        </div>
      </div>
    `;

    container.appendChild(card);
  });
}

// Renderiza el análisis y justificación detallada del resultado
function renderJustification(result, optType, objective, constraints) {
  const container = document.getElementById("results-justification-card");
  if (!container) return;

  const classified = classifyLPResult(result);
  const mc = window.currentMethodColor || { primary: "#00288e", bg: "#d1fae5" };

  if (!result.success) {
    container.style.display = "block";
    container.innerHTML = `
      <h3 class="font-bold text-xs text-outline uppercase tracking-wider mb-sm">Justificación y Análisis de la Solución</h3>
      <div class="space-y-sm text-xs text-on-surface">
        <div style="background-color: #fee2e2; border: 1px solid #fecaca;" class="p-md rounded-lg">
          <p style="color: #991b1b;" class="font-bold text-sm mb-xs">Tipo de Solución:</p>
          <div class="text-xs text-on-surface font-bold mb-xs">${classified.type}</div>
          <p class="text-[11px] text-on-surface-variant leading-relaxed font-normal">${classified.explanation}</p>
        </div>
      </div>
    `;
    return;
  }
  container.style.display = "block";

  const optLabel = optType === "max" ? "Maximizar" : "Minimizar";

  let varListItems = "";
  for (const [varName, varVal] of Object.entries(result.solution)) {
    const subIdx = varName.substring(1);
    varListItems += `<li><strong>Variable x<sub>${subIdx}</sub></strong>: Se le asigna un valor óptimo de <span class="font-bold underline decoration-2" style="color: ${mc.primary}; text-decoration-color: ${mc.primary};">${varVal.toHtml()}</span> (${varVal.toFloat().toFixed(4)}).</li>`;
  }

  let activeList = [];
  let inactiveList = [];

  constraints.forEach((cons, idx) => {
    let lhs = new Fraction(0);
    cons.coeffs.forEach((coef, vIdx) => {
      const varName = `x${vIdx + 1}`;
      const optVal = result.solution[varName] || new Fraction(0);
      lhs = lhs.add(coef.mul(optVal));
    });

    let slack = new Fraction(0);
    const rhs = cons.rhs;
    const diff = rhs.sub(lhs);

    if (cons.type === "<=") {
      slack = diff;
    } else if (cons.type === ">=") {
      slack = lhs.sub(rhs);
    } else {
      slack = diff;
    }

    const isBinding = slack.isZero() || Math.abs(slack.toFloat()) < 1e-9;
    if (isBinding) {
      activeList.push(`<strong>R<sub>${idx + 1}</sub></strong>`);
    } else {
      inactiveList.push({
        id: `<strong>R<sub>${idx + 1}</sub></strong>`,
        slackVal: slack.toHtml(),
        slackFloat: slack.toFloat().toFixed(2),
        type: cons.type === ">=" ? "exceso" : "holgura"
      });
    }
  });

  let constraintsExplanation = "";
  if (activeList.length > 0) {
    constraintsExplanation += `<p class="leading-relaxed mb-sm">
      Las restricciones ${activeList.join(", ")} están en estado <strong>ACTIVO</strong>. 
      Esto significa que los recursos correspondientes a estas restricciones se han agotado por completo (su holgura es exactamente 0). 
      Estas restricciones representan los <strong>cuellos de botella</strong> del sistema; cualquier intento por mejorar el valor óptimo de <strong>Z</strong> requerirá incrementar la disponibilidad o capacidad en estas limitaciones.
    </p>`;
  } else {
    constraintsExplanation += `<p class="leading-relaxed mb-sm">No hay restricciones activas limitando directamente el óptimo en los límites del dominio.</p>`;
  }

  if (inactiveList.length > 0) {
    const inactiveItems = inactiveList.map(item => `${item.id} (con un ${item.type} de ${item.slackVal})`).join(", ");
    constraintsExplanation += `<p class="leading-relaxed">
      Por otro lado, las restricciones ${inactiveItems} están <strong>INACTIVAS</strong>, 
      lo que indica que se cuenta con recursos excedentes o sobrantes. Modificar sus límites de forma moderada no alterará de inmediato la solución óptima del problema.
    </p>`;
  }

  // Alerta de tipo de solución en base a clasificación
  let typeAlertBg = mc.bg;
  let typeAlertBorder = mc.primary;
  let typeAlertTextColor = mc.primary;
  if (classified.isMultiple) {
    typeAlertBg = "#e0f2fe";
    typeAlertBorder = "#bae6fd";
    typeAlertTextColor = "#075985";
  } else if (classified.isDegenerate) {
    typeAlertBg = "#ffedd5";
    typeAlertBorder = "#fed7aa";
    typeAlertTextColor = "#9a3412";
  }

  container.innerHTML = `
    <h3 class="font-bold text-xs text-outline uppercase tracking-wider mb-sm">Justificación y Análisis de la Solución</h3>
    <div class="space-y-sm text-xs text-on-surface">
      <!-- Cuadro de clasificación de tipo de solución -->
      <div style="background-color: ${typeAlertBg}; border: 1px solid ${typeAlertBorder};" class="p-md rounded-lg mb-sm">
        <p style="color: ${typeAlertTextColor};" class="font-bold text-sm mb-xs">Tipo de Solución:</p>
        <div class="text-xs text-on-surface font-bold mb-xs">${classified.type}</div>
        <p class="text-[11px] text-on-surface-variant leading-relaxed font-normal">${classified.explanation}</p>
      </div>

      <p class="leading-relaxed">
        Se ha alcanzado la solución óptima de este modelo. El valor óptimo de la función objetivo es <span class="font-bold text-sm underline decoration-double decoration-2" style="color: ${mc.primary}; text-decoration-color: ${mc.primary};">${result.zOpt.toHtml()}</span> (${result.zOpt.toFloat().toFixed(4)}) bajo la meta de <strong>${optLabel}</strong>.
      </p>
      <div class="bg-surface-container-low p-sm rounded-lg border border-outline-variant">
        <p class="font-semibold text-xs mb-xs" style="color: ${mc.primary};">Configuración Óptima de Variables:</p>
        <ul class="list-disc pl-md space-y-1">
          ${varListItems}
        </ul>
      </div>
      <div class="pt-sm border-t border-outline-variant mt-sm">
        <h4 class="font-bold text-xs mb-sm" style="color: ${mc.primary};">Análisis de Limitaciones (Recursos)</h4>
        ${constraintsExplanation}
      </div>
    </div>
  `;
}

// Renders the step-by-step simplex tables
function renderSimplexSteps(result) {
  const container = document.getElementById("optimasolve-simplex-steps");
  if (!container) return;
  container.innerHTML = "";

  // Mostrar pasos incluso si el problema resultó infactible (puede tener pasos parciales)
  const hasSteps = result.steps && result.steps.length > 0;
  if (!hasSteps) {
    container.innerHTML = `<p class="text-xs text-on-surface-variant text-center">No hay tablas simplex detalladas disponibles para este modelo.</p>`;
    return;
  }

  // Si el resultado fue infactible pero tenemos pasos, mostrar un aviso
  if (!result.success && hasSteps) {
    const notice = document.createElement("div");
    notice.className = "px-md py-2 bg-error/10 border border-error/20 text-error text-xs font-semibold rounded-lg mb-sm";
    notice.innerText = "⚠ El proceso fue interrumpido por una contradicción matemática. Se muestran las tablas calculadas hasta ese punto.";
    container.appendChild(notice);
  }

  result.steps.forEach((step, idx) => {
    // Separador visual de fases
    const mc = window.currentMethodColor || { primary: "#00288e", bg: "#dde1ff" };
    if (step.explanation.includes("FASE 1: Tabla Inicial")) {
      const ph = document.createElement("div");
      ph.className = "px-md py-2 text-white text-xs font-bold rounded-lg uppercase tracking-wider mb-sm";
      ph.style.backgroundColor = mc.primary;
      ph.innerText = "Fase 1: Minimizar Variables Artificiales";
      container.appendChild(ph);
    } else if (step.explanation.includes("FASE 2: Tabla Inicial")) {
      const ph = document.createElement("div");
      ph.className = "px-md py-2 text-white text-xs font-bold rounded-lg uppercase tracking-wider mt-lg mb-sm";
      ph.style.backgroundColor = mc.primary;
      ph.innerText = "Fase 2: Optimizar Función Objetivo Original";
      container.appendChild(ph);
    }

    const stepDiv = document.createElement("div");
    stepDiv.className = "space-y-sm";

    const heading = document.createElement("h4");
    heading.className = "font-bold text-xs text-on-surface flex items-center gap-xs";
    heading.innerHTML = `
      <span class="w-5 h-5 flex items-center justify-center rounded-full bg-surface-container-high text-[10px] font-bold">${idx + 1}</span>
      <span>${step.explanation.includes("Óptima") ? "Tabla Final Óptima" : `Tabla Iteración ${idx}`}</span>
    `;
    stepDiv.appendChild(heading);

    // Tabla
    const tableWrapper = document.createElement("div");
    tableWrapper.className = "table-wrapper";

    const table = document.createElement("table");
    table.className = "simplex-table";

    // Encabezados
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    
    // Helper para formatear subíndices de variables y la función auxiliar R de la Fase 1
    const formatVarMarkup = (varName) => {
      if (!varName) return "";
      if (varName === "SOL") return "SOL";
      if (varName === "Z") return "Z";
      if (varName === "R") return "R";
      return varName.replace(/^([xseEaAwWsS])(\d+)$/, (match, letter, num) => {
        let formattedLetter = letter;
        if (letter === 'e' || letter === 'E') formattedLetter = 'E';
        if (letter === 'a' || letter === 'A') formattedLetter = 'A';
        if (letter === 's' || letter === 'S') formattedLetter = 'S';
        if (letter === 'w' || letter === 'W') formattedLetter = 'R';
        return `${formattedLetter}<sub>${num}</sub>`;
      });
    };

    // Nueva columna para R-label
    const thR = document.createElement("th");
    thR.innerText = "";
    headerRow.appendChild(thR);
    
    const corner = document.createElement("th");
    corner.innerText = "V.B.";
    headerRow.appendChild(corner);

    step.colHeaders.forEach((colName, colIdx) => {
      const th = document.createElement("th");
      th.innerHTML = formatVarMarkup(colName);
      if (colIdx === step.pivotCol) th.className = "pivot-col";
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Filas
    const tbody = document.createElement("tbody");
    const numRows = step.matrix.length;
    const renderOrder = [numRows - 1]; // Empezar con la última fila (Z o W)
    for (let i = 0; i < numRows - 1; i++) {
      renderOrder.push(i);
    }

    renderOrder.forEach((rowIdx, vIdx) => {
      const row = step.matrix[rowIdx];
      const tr = document.createElement("tr");
      if (rowIdx === step.pivotRow) tr.className = "pivot-row";

      // Celda para R-label
      const tdR = document.createElement("td");
      tdR.className = "font-semibold bg-surface-container-low text-xs text-center border-r border-outline-variant";
      tdR.innerText = `R${vIdx}`;
      tr.appendChild(tdR);

      // Base
      const tdBase = document.createElement("td");
      tdBase.className = "font-semibold bg-surface-container-low text-xs";
      tdBase.innerHTML = formatVarMarkup(step.rowHeaders[rowIdx]);
      tr.appendChild(tdBase);

      const isFinalTable = (idx === result.steps.length - 1) && result.success;
      // Celdas
      row.forEach((cellVal, colIdx) => {
        const td = document.createElement("td");
        td.innerHTML = cellVal.toHtml();

        if (isFinalTable && colIdx === row.length - 1) {
          td.className = "final-optimal-value";
        } else if (rowIdx === step.pivotRow && colIdx === step.pivotCol) {
          td.className = "pivot-cell";
        } else if (colIdx === step.pivotCol) {
          td.className = "pivot-col";
        }

        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrapper.appendChild(table);
    stepDiv.appendChild(tableWrapper);

    // Explicación
    const mc2 = window.currentMethodColor || { primary: "#00288e" };
    const explCard = document.createElement("div");
    explCard.className = step.explanation.includes("Óptima") ? "step-card success-step text-xs" : "step-card text-xs";
    explCard.style.borderLeftColor = mc2.primary;
    if (step.explanation.includes("Óptima")) {
      explCard.style.backgroundColor = (window.currentMethodColor?.light || "#ecfdf5");
    }
    
    const cardTitle = document.createElement("h5");
    cardTitle.className = "font-bold mb-1";
    cardTitle.innerText = "Detalles y Operaciones de Fila";
    explCard.appendChild(cardTitle);

    const desc = document.createElement("p");
    desc.innerHTML = step.explanation;
    explCard.appendChild(desc);

    if (step.rowOperations && step.rowOperations.length > 0) {
      const ul = document.createElement("ul");
      ul.className = "row-ops-list";
      step.rowOperations.forEach(op => {
        const li = document.createElement("li");
        li.innerText = op;
        ul.appendChild(li);
      });
      explCard.appendChild(ul);
    }

    stepDiv.appendChild(explCard);
    container.appendChild(stepDiv);
  });
}

// Dibuja el gráfico interactivo mediante SVG adaptado a la estética de Stitch
function renderGraphical(graphData, optType) {
  const svg = document.getElementById("optimasolve-graph-svg");
  const defs = svg.querySelector("defs");
  svg.innerHTML = "";
  if (defs) svg.appendChild(defs);

  if (!graphData.success || !graphData.limits) {
    return;
  }

  const width = 500;
  const height = 500;
  const paddingLeft = 50;
  const paddingBottom = 50;
  const plotWidth = width - paddingLeft - 20;
  const plotHeight = height - paddingBottom - 20;

  const toSvgX = (x) => paddingLeft + (x / graphData.limits.x) * plotWidth;
  const toSvgY = (y) => (height - paddingBottom) - (y / graphData.limits.y) * plotHeight;

  // 1. Dibujar Cuadrícula
  const gridCount = 10;
  for (let i = 0; i <= gridCount; i++) {
    const valX = (graphData.limits.x / gridCount) * i;
    const valY = (graphData.limits.y / gridCount) * i;
    
    const x = toSvgX(valX);
    const y = toSvgY(valY);

    // Línea vertical
    const vLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    vLine.setAttribute("x1", x);
    vLine.setAttribute("y1", toSvgY(0));
    vLine.setAttribute("x2", x);
    vLine.setAttribute("y2", toSvgY(graphData.limits.y));
    vLine.className.baseVal = "grid-line";
    svg.appendChild(vLine);

    // Línea horizontal
    const hLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    hLine.setAttribute("x1", toSvgX(0));
    hLine.setAttribute("y1", y);
    hLine.setAttribute("x2", toSvgX(graphData.limits.x));
    hLine.setAttribute("y2", y);
    hLine.className.baseVal = "grid-line";
    svg.appendChild(hLine);

    // Etiquetas numéricas
    if (i > 0) {
      const labelX = document.createElementNS("http://www.w3.org/2000/svg", "text");
      labelX.setAttribute("x", x);
      labelX.setAttribute("y", height - paddingBottom + 18);
      labelX.setAttribute("text-anchor", "middle");
      labelX.className.baseVal = "axis-label";
      labelX.textContent = valX.toFixed(1).replace(/\.0$/, "");
      svg.appendChild(labelX);

      const labelY = document.createElementNS("http://www.w3.org/2000/svg", "text");
      labelY.setAttribute("x", paddingLeft - 10);
      labelY.setAttribute("y", y + 4);
      labelY.setAttribute("text-anchor", "end");
      labelY.className.baseVal = "axis-label";
      labelY.textContent = valY.toFixed(1).replace(/\.0$/, "");
      svg.appendChild(labelY);
    }
  }

  // 2. Región Factible (Sombreado)
  if (graphData.feasibleRegion && graphData.feasibleRegion.length >= 3) {
    const polyPoints = graphData.feasibleRegion
      .map(p => `${toSvgX(p.x)},${toSvgY(p.y)}`)
      .join(" ");

    const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    polygon.setAttribute("points", polyPoints);
    polygon.className.baseVal = "feasible-poly";
    svg.appendChild(polygon);
  }

  // 3. Ejes Principales
  const axisX = document.createElementNS("http://www.w3.org/2000/svg", "line");
  axisX.setAttribute("x1", paddingLeft);
  axisX.setAttribute("y1", toSvgY(0));
  axisX.setAttribute("x2", width);
  axisX.setAttribute("y2", toSvgY(0));
  axisX.className.baseVal = "axis-line";
  svg.appendChild(axisX);

  const axisY = document.createElementNS("http://www.w3.org/2000/svg", "line");
  axisY.setAttribute("x1", toSvgX(0));
  axisY.setAttribute("y1", height - paddingBottom);
  axisY.setAttribute("x2", toSvgX(0));
  axisY.setAttribute("y2", 10);
  axisY.className.baseVal = "axis-line";
  svg.appendChild(axisY);

  // Nombres de ejes
  const axisNameX = document.createElementNS("http://www.w3.org/2000/svg", "text");
  axisNameX.setAttribute("x", width - 15);
  axisNameX.setAttribute("y", height - paddingBottom - 10);
  axisNameX.setAttribute("text-anchor", "end");
  axisNameX.setAttribute("font-weight", "700");
  axisNameX.setAttribute("fill", "var(--accent-primary)");
  axisNameX.textContent = "x₁";
  svg.appendChild(axisNameX);

  const axisNameY = document.createElementNS("http://www.w3.org/2000/svg", "text");
  axisNameY.setAttribute("x", paddingLeft + 15);
  axisNameY.setAttribute("y", 25);
  axisNameY.setAttribute("text-anchor", "start");
  axisNameY.setAttribute("font-weight", "700");
  axisNameY.setAttribute("fill", "var(--accent-primary)");
  axisNameY.textContent = "x₂";
  svg.appendChild(axisNameY);

  // Origen
  const originText = document.createElementNS("http://www.w3.org/2000/svg", "text");
  originText.setAttribute("x", paddingLeft - 8);
  originText.setAttribute("y", height - paddingBottom + 12);
  originText.className.baseVal = "axis-label";
  originText.textContent = "0";
  svg.appendChild(originText);

  // 4. Líneas de Restricción
  const colors = ["#ba1a1a", "#00288e", "#006c49", "#3433c3", "#d97706", "#ec4899"];
  graphData.boundaryLines.forEach((line, idx) => {
    if (line.isAxis) return;

    if (line.p1 && line.p2) {
      const strokeColor = colors[idx % colors.length];

      const rLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      rLine.setAttribute("x1", toSvgX(line.p1.x));
      rLine.setAttribute("y1", toSvgY(line.p1.y));
      rLine.setAttribute("x2", toSvgX(line.p2.x));
      rLine.setAttribute("y2", toSvgY(line.p2.y));
      rLine.setAttribute("stroke", strokeColor);
      rLine.className.baseVal = "constraint-line-path";
      
      const titleEl = document.createElementNS("http://www.w3.org/2000/svg", "title");
      titleEl.textContent = `${line.id}: ${line.label}`;
      rLine.appendChild(titleEl);
      svg.appendChild(rLine);
    }
  });

  // 5. Dibujar Vértices y llenar tabla
  const vTableBody = document.getElementById("optimasolve-vertices-table-body");
  vTableBody.innerHTML = "";

  graphData.vertices.forEach(v => {
    const isOpt = graphData.optimalPoint && 
                  v.x1.equals(graphData.optimalPoint.x1) && 
                  v.x2.equals(graphData.optimalPoint.x2);

    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", toSvgX(v.x1.toFloat()));
    circle.setAttribute("cy", toSvgY(v.x2.toFloat()));
    circle.setAttribute("r", isOpt ? "8" : "5");
    circle.className.baseVal = isOpt ? "vertex-point optimal" : "vertex-point";

    const titleEl = document.createElementNS("http://www.w3.org/2000/svg", "title");
    titleEl.textContent = `Punto (${v.x1.toString()}, ${v.x2.toString()})\nZ = ${v.z.toString()}${isOpt ? ' (ÓPTIMO)' : ''}`;
    circle.appendChild(titleEl);
    svg.appendChild(circle);

    // Inyectar fila a la tabla
    const tr = document.createElement("tr");
    if (isOpt) tr.className = "optimal-row font-bold";

    tr.innerHTML = `
      <td class="p-sm text-left">(${v.x1.toHtml()}, ${v.x2.toHtml()})</td>
      <td class="p-sm text-right font-mono-num font-bold">${v.z.toHtml()}</td>
    `;

    tr.addEventListener("mouseenter", () => {
      circle.setAttribute("r", "10");
      if (!isOpt) circle.setAttribute("fill", "var(--accent-primary)");
    });
    tr.addEventListener("mouseleave", () => {
      circle.setAttribute("r", isOpt ? "8" : "5");
      if (!isOpt) circle.removeAttribute("fill");
    });

    vTableBody.appendChild(tr);
  });

  // Rellenar resumen de óptimo en gráfico
  const optCard = document.getElementById("optimasolve-graphical-opt-card");
  if (graphData.optimalPoint) {
    optCard.innerHTML = `
      <p class="font-semibold text-secondary">Vértice Óptimo Seleccionado:</p>
      <div class="mt-xs font-medium text-on-surface">
        El vértice que optimiza la función objetivo es 
        <strong>(${graphData.optimalPoint.x1.toString()}, ${graphData.optimalPoint.x2.toString()})</strong> 
        dando un valor máximo/mínimo de <strong>Z = ${graphData.optimalPoint.z.toString()}</strong>.
      </div>
    `;
    optCard.style.display = "block";
  } else {
    optCard.style.display = "none";
  }
}

window.renderForm = renderForm;
window.readFormValues = readFormValues;
window.renderOptimalSummary = renderOptimalSummary;
window.renderFormulationDisplay = renderFormulationDisplay;
window.renderConstraintsAnalysis = renderConstraintsAnalysis;
window.renderSimplexSteps = renderSimplexSteps;
window.renderGraphical = renderGraphical;
window.renderJustification = renderJustification;
