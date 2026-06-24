// Helper para copiar matrices de Fractions
function copyMatrix(matrix) {
  return matrix.map(row => row.map(cell => cell.clone()));
}

// Clase que representa una tabla Simplex y su estado en una iteración
class TableauState {
  constructor(matrix, colHeaders, rowHeaders, explanation = "", rowOperations = [], pivotRow = -1, pivotCol = -1) {
    this.matrix = copyMatrix(matrix);
    this.colHeaders = [...colHeaders];
    this.rowHeaders = [...rowHeaders];
    this.explanation = explanation;
    this.rowOperations = [...rowOperations];
    this.pivotRow = pivotRow;
    this.pivotCol = pivotCol;
  }
}

/**
 * Resuelve el problema usando el método solicitado.
 * @param {string} optType - "max" o "min"
 * @param {Array<string|number>} objective - Coeficientes de la función objetivo [c1, c2, ...]
 * @param {Array<Object>} constraints - Restricciones: [{ coeffs: [a1, a2, ...], type: "<=" | ">=" | "=", rhs: b }, ...]
 * @param {string} method - "simplex" | "two_phase"
 * @returns {Object} Resultado con pasos detallados y la solución óptima
 */
function solveLP(optType, objective, constraints, method) {
  const numVars = objective.length;
  
  // Convertir todas las entradas del objetivo y restricciones a Fraction
  const c = objective.map(val => Fraction.parse(val));
  const parsedConstraints = constraints.map(cons => ({
    coeffs: cons.coeffs.map(val => Fraction.parse(val === null || val === undefined ? "0" : val)),
    type: cons.type,
    rhs: Fraction.parse(cons.rhs)
  }));

  // Asegurar que los términos independientes sean no negativos multiplicando por -1 si es necesario
  for (let i = 0; i < parsedConstraints.length; i++) {
    if (parsedConstraints[i].rhs.isNegative()) {
      parsedConstraints[i].coeffs = parsedConstraints[i].coeffs.map(v => v.neg());
      parsedConstraints[i].rhs = parsedConstraints[i].rhs.neg();
      if (parsedConstraints[i].type === "<=") {
        parsedConstraints[i].type = ">=";
      } else if (parsedConstraints[i].type === ">=") {
        parsedConstraints[i].type = "<=";
      }
    }
  }

  if (method === "two_phase") {
    return solveTwoPhase(optType, c, parsedConstraints);
  } else if (method === "simplex") {
    // Si hay restricciones >= o =, el simplex estándar no puede manejarlas directamente.
    // Ruteamos automáticamente al método de Dos Fases.
    const needsArtificials = parsedConstraints.some(cons => cons.type === ">=" || cons.type === "=");
    if (needsArtificials) {
      return solveTwoPhase(optType, c, parsedConstraints);
    }
    return solveStandardSimplex(optType, c, parsedConstraints);
  } else {
    return solveStandardSimplex(optType, c, parsedConstraints);
  }
}

/**
 * Método Simplex Estándar
 */
function solveStandardSimplex(optType, objective, constraints) {
  const steps = [];
  const numVars = objective.length;
  const numConstraints = constraints.length;

  // Determinar si hay restricciones que requieran variables artificiales.
  // Si las hay, deberíamos alertar o usar Dos Fases, pero si el usuario fuerza "simplex",
  // asumimos que solo hay restricciones <= o se maneja de forma simple.
  const hasArtificials = constraints.some(c => c.type === ">=" || c.type === "=");
  if (hasArtificials) {
    return {
      success: false,
      error: "Este problema requiere variables artificiales. Utilice el Método de las Dos Fases."
    };
  }

  // 1. Identificar variables de holgura
  // Para restricciones <=, agregamos una variable de holgura 's_i'
  const colHeaders = [];
  for (let j = 1; j <= numVars; j++) colHeaders.push(`x${j}`);
  
  const slackVars = [];
  for (let i = 1; i <= numConstraints; i++) {
    colHeaders.push(`S${i}`);
    slackVars.push(`S${i}`);
  }
  colHeaders.push("SOL");

  const rowHeaders = [...slackVars, "Z"];

  // Construir la matriz inicial
  // Filas: una por restricción + fila Z
  const numCols = colHeaders.length;
  const numRows = rowHeaders.length;
  const matrix = Array.from({ length: numRows }, () => Array(numCols).fill(null));

  // Rellenar restricciones
  for (let i = 0; i < numConstraints; i++) {
    const cons = constraints[i];
    // Coeficientes de variables de decisión
    for (let j = 0; j < numVars; j++) {
      matrix[i][j] = cons.coeffs[j].clone();
    }
    // Coeficientes de holguras
    for (let j = 0; j < numConstraints; j++) {
      matrix[i][numVars + j] = new Fraction(i === j ? 1 : 0);
    }
    // Término independiente
    matrix[i][numCols - 1] = cons.rhs.clone();
  }

  // Rellenar fila Z
  // Maximizar Z = cx => Z - cx = 0. En la fila Z colocamos -c_j
  // Minimizar Z = cx => Z - cx = 0, pero como convertimos a Max -Z: Max Z' = -cx => Z' + cx = 0.
  // Así que para maximizar, los coeficientes en la fila Z son -c_j.
  // Para minimizar, si resolvemos como maximizar -Z, los coeficientes en la fila Z son c_j.
  const factor = optType === "max" ? -1 : 1;
  for (let j = 0; j < numVars; j++) {
    matrix[numRows - 1][j] = objective[j].mul(factor);
  }
  // Holguras en fila Z son 0
  for (let j = 0; j < numConstraints; j++) {
    matrix[numRows - 1][numVars + j] = new Fraction(0);
  }
  // Término independiente para Z es 0
  matrix[numRows - 1][numCols - 1] = new Fraction(0);

  steps.push(new TableauState(
    matrix,
    colHeaders,
    rowHeaders,
    "Tabla inicial construida con variables de holgura. Buscamos el elemento pivote."
  ));

  let iteration = 0;
  const maxIterations = 50;

  while (iteration < maxIterations) {
    const zRow = matrix[numRows - 1];
    
    // Criterio de parada y selección de columna pivote (Variable de entrada)
    // Buscamos el coeficiente más negativo en la fila Z (excluyendo el término independiente)
    let minVal = new Fraction(0);
    let pivotCol = -1;

    for (let j = 0; j < numCols - 1; j++) {
      if (zRow[j].compare(minVal) < 0) {
        minVal = zRow[j];
        pivotCol = j;
      }
    }

    // Si no hay valores negativos, llegamos al óptimo
    if (pivotCol === -1) {
      steps.push(new TableauState(
        matrix,
        colHeaders,
        rowHeaders,
        "¡Solución Óptima Encontrada! No quedan coeficientes negativos en la fila Z."
      ));
      break;
    }

    // Selección de fila pivote (Variable de salida) mediante prueba de razones mínimas
    let minRatio = null;
    let pivotRow = -1;

    for (let i = 0; i < numConstraints; i++) {
      const entry = matrix[i][pivotCol];
      const rhs = matrix[i][numCols - 1];
      
      if (entry.isPositive()) {
        const ratio = rhs.div(entry);
        if (minRatio === null || ratio.compare(minRatio) < 0) {
          minRatio = ratio;
          pivotRow = i;
        }
      }
    }

    // Si no hay ninguna razón válida, el problema es no acotado
    if (pivotRow === -1) {
      return {
        success: false,
        error: "El problema no está acotado (Unbounded). La columna pivote no tiene elementos positivos para la prueba de razones."
      };
    }

    const pivotVal = matrix[pivotRow][pivotCol];
    const enteringVar = colHeaders[pivotCol];
    const leavingVar = rowHeaders[pivotRow];

    // Registrar paso actual indicando el pivote antes de operar
    steps[steps.length - 1].pivotCol = pivotCol;
    steps[steps.length - 1].pivotRow = pivotRow;
    steps[steps.length - 1].explanation = `Variable de entrada: **${enteringVar}** (columna con el coeficiente más negativo en la fila Z: ${minVal.toString()}). ` +
      `Variable de salida: **${leavingVar}** (determinada mediante el criterio de la razón mínima: ${matrix[pivotRow][numCols-1].toString()} / ${pivotVal.toString()} = ${minRatio.toString()}). ` +
      `El elemento pivote es **${pivotVal.toString()}**.`;

    // Hacer pivotaje (operaciones elementales de fila)
    const rowOps = [];
    
    // 1. Dividir la fila pivote para hacer el pivote = 1
    const originalRowHeaders = [...rowHeaders];
    rowHeaders[pivotRow] = enteringVar; // Actualizar variable básica
    
    for (let j = 0; j < numCols; j++) {
      matrix[pivotRow][j] = matrix[pivotRow][j].div(pivotVal);
    }
    rowOps.push(`R${pivotRow + 1} = R${pivotRow + 1} / (${pivotVal.toString()})`);

    // 2. Hacer cero el resto de los elementos en la columna pivote
    for (let i = 0; i < numRows; i++) {
      if (i !== pivotRow) {
        const factor = matrix[i][pivotCol];
        if (!factor.isZero()) {
          for (let j = 0; j < numCols; j++) {
            matrix[i][j] = matrix[i][j].sub(factor.mul(matrix[pivotRow][j]));
          }
          const targetRowName = i === numRows - 1 ? "R0" : `R${i + 1}`;
          rowOps.push(`${targetRowName} = ${targetRowName} - (${factor.toString()}) * R${pivotRow + 1}`);
        }
      }
    }

    iteration++;
    steps.push(new TableauState(
      matrix,
      colHeaders,
      rowHeaders,
      `Iteración ${iteration} completada. Se introdujo ${enteringVar} por ${leavingVar}.`,
      rowOps
    ));
  }

  if (iteration >= maxIterations) {
    return {
      success: false,
      error: "Se superó el número máximo de iteraciones. Posible bucle infinito o degeneración."
    };
  }

  // Extraer solución final
  const solution = {};
  for (let j = 1; j <= numVars; j++) {
    solution[`x${j}`] = new Fraction(0);
  }
  for (let i = 0; i < numConstraints; i++) {
    const varName = rowHeaders[i];
    if (varName.startsWith("x")) {
      solution[varName] = matrix[i][numCols - 1];
    }
  }

  // El valor de Z óptimo
  // Si maximizamos, Z es el valor en la esquina inferior derecha.
  // Si minimizamos (haciendo Max Z' = -Z), el valor final de Z' está ahí, por lo que Z = -Z'.
  let zOpt = matrix[numRows - 1][numCols - 1];
  if (optType === "min") {
    zOpt = zOpt.neg();
  } else {
    // Si maximizamos, en la fila Z tenemos Z - cx = 0, el término independiente es Z_val.
    // Pero en nuestra operación matricial, dado que Z tiene coeficiente +1,
    // el término independiente resultante en la fila Z es exactamente el valor óptimo de Z.
  }

  return {
    success: true,
    steps,
    solution,
    zOpt
  };
}


/**
 * Método de las Dos Fases
 */
function solveTwoPhase(optType, objective, constraints) {
  const steps = [];
  const numVars = objective.length;
  const numConstraints = constraints.length;

  // Analizar tipos de restricciones y definir variables
  // s_i para holguras/excesos, a_i para artificiales
  let slackCount = 0;
  let excessCount = 0;
  let artificialCount = 0;

  // Mapear cada restricción a sus variables agregadas
  const constraintVars = constraints.map((cons, idx) => {
    const vars = { slack: null, excess: null, artificial: null };
    if (cons.type === "<=") {
      slackCount++;
      vars.slack = `S${slackCount}`;
    } else if (cons.type === ">=") {
      excessCount++;
      vars.excess = `E${excessCount}`;
      artificialCount++;
      vars.artificial = `A${artificialCount}`;
    } else if (cons.type === "=") {
      artificialCount++;
      vars.artificial = `A${artificialCount}`;
    }
    return vars;
  });

  if (artificialCount === 0) {
    // Si no hay variables artificiales, se puede resolver con Simplex Estándar directamente
    return solveStandardSimplex(optType, objective, constraints);
  }

  // Construir columnas de la Fase 1
  const colHeadersF1 = [];
  for (let j = 1; j <= numVars; j++) colHeadersF1.push(`x${j}`);
  
  // Agregar holguras y excesos
  for (let s = 1; s <= slackCount; s++) colHeadersF1.push(`S${s}`);
  for (let e = 1; e <= excessCount; e++) colHeadersF1.push(`E${e}`);
  // Agregar artificiales
  for (let a = 1; a <= artificialCount; a++) colHeadersF1.push(`A${a}`);
  
  colHeadersF1.push("SOL");

  // Definir base inicial de filas
  const rowHeadersF1 = [];
  for (let i = 0; i < numConstraints; i++) {
    const cv = constraintVars[i];
    if (cv.slack) {
      rowHeadersF1.push(cv.slack);
    } else if (cv.artificial) {
      rowHeadersF1.push(cv.artificial);
    }
  }
  rowHeadersF1.push("R"); // Función objetivo Fase 1

  const numColsF1 = colHeadersF1.length;
  const numRowsF1 = rowHeadersF1.length;
  const matrixF1 = Array.from({ length: numRowsF1 }, () => Array(numColsF1).fill(null));

  // Rellenar restricciones en matriz F1
  for (let i = 0; i < numConstraints; i++) {
    const cons = constraints[i];
    const cv = constraintVars[i];

    // Variables de decisión
    for (let j = 0; j < numVars; j++) {
      matrixF1[i][j] = cons.coeffs[j].clone();
    }
    
    // Holguras/Excesos/Artificiales en la fila de restricción
    for (let j = numVars; j < numColsF1 - 1; j++) {
      const colName = colHeadersF1[j];
      if (cv.slack === colName) {
        matrixF1[i][j] = new Fraction(1);
      } else if (cv.excess === colName) {
        matrixF1[i][j] = new Fraction(-1);
      } else if (cv.artificial === colName) {
        matrixF1[i][j] = new Fraction(1);
      } else {
        matrixF1[i][j] = new Fraction(0);
      }
    }
    matrixF1[i][numColsF1 - 1] = cons.rhs.clone();
  }

  // Fila R de la Fase 1
  // Minimizar R = sum(A_i) => R - sum(A_i) = 0.
  // Pero para maximizar -R (Max R' = -sum(A_i) => R' + sum(A_i) = 0), los coeficientes de artificiales son +1
  // Todos los demás coeficientes son 0 inicialmente.
  for (let j = 0; j < numColsF1; j++) {
    const colName = colHeadersF1[j];
    if (colName.startsWith("A")) {
      matrixF1[numRowsF1 - 1][j] = new Fraction(1);
    } else {
      matrixF1[numRowsF1 - 1][j] = new Fraction(0);
    }
  }

  steps.push(new TableauState(
    matrixF1,
    colHeadersF1,
    rowHeadersF1,
    "**FASE 1: Tabla Inicial**. El objetivo es minimizar la suma de variables artificiales (R)."
  ));

  // Ajustar la fila R porque las variables artificiales están en la base y deben tener coeficientes de 0 en la fila R
  const adjustOps = [];
  for (let i = 0; i < numConstraints; i++) {
    if (rowHeadersF1[i].startsWith("A")) {
      // Restar fila de restricción a la fila R
      for (let j = 0; j < numColsF1; j++) {
        matrixF1[numRowsF1 - 1][j] = matrixF1[numRowsF1 - 1][j].sub(matrixF1[i][j]);
      }
      adjustOps.push(`R0 = R0 - R${i + 1}`);
    }
  }

  steps.push(new TableauState(
    matrixF1,
    colHeadersF1,
    rowHeadersF1,
    "**FASE 1: Tabla Ajustada**. Se restan las filas artificiales de la fila R para lograr una tabla básica factible.",
    adjustOps
  ));

  // Resolver Fase 1 mediante Simplex estándar
  let iteration = 0;
  const maxIterations = 50;

  while (iteration < maxIterations) {
    const wRow = matrixF1[numRowsF1 - 1];
    let minVal = new Fraction(0);
    let pivotCol = -1;

    // Columna pivote (criterio de entrada)
    for (let j = 0; j < numColsF1 - 1; j++) {
      if (wRow[j].compare(minVal) < 0) {
        minVal = wRow[j];
        pivotCol = j;
      }
    }

    if (pivotCol === -1) {
      break;
    }

    // Fila pivote (criterio de salida)
    let minRatio = null;
    let pivotRow = -1;

    for (let i = 0; i < numConstraints; i++) {
      const entry = matrixF1[i][pivotCol];
      const rhs = matrixF1[i][numColsF1 - 1];
      if (entry.isPositive()) {
        const ratio = rhs.div(entry);
        if (minRatio === null || ratio.compare(minRatio) < 0) {
          minRatio = ratio;
          pivotRow = i;
        }
      }
    }

    if (pivotRow === -1) {
      return {
        success: false,
        error: "Fase 1 no acotada (teóricamente imposible para Fase 1)."
      };
    }

    const pivotVal = matrixF1[pivotRow][pivotCol];
    const enteringVar = colHeadersF1[pivotCol];
    const leavingVar = rowHeadersF1[pivotRow];

    // Registrar pivote seleccionado
    steps[steps.length - 1].pivotCol = pivotCol;
    steps[steps.length - 1].pivotRow = pivotRow;
    steps[steps.length - 1].explanation = `**Fase 1** - Variable de entrada: **${enteringVar}** (columna con el coeficiente más negativo en la fila R: ${minVal.toString()}). ` +
      `Variable de salida: **${leavingVar}** (determinada mediante el criterio de la razón mínima: ${matrixF1[pivotRow][numColsF1-1].toString()} / ${pivotVal.toString()} = ${minRatio.toString()}). ` +
      `El elemento pivote es **${pivotVal.toString()}**.`;

    // Pivotear
    const rowOps = [];
    rowHeadersF1[pivotRow] = enteringVar;

    for (let j = 0; j < numColsF1; j++) {
      matrixF1[pivotRow][j] = matrixF1[pivotRow][j].div(pivotVal);
    }
    rowOps.push(`R${pivotRow + 1} = R${pivotRow + 1} / (${pivotVal.toString()})`);

    for (let i = 0; i < numRowsF1; i++) {
      if (i !== pivotRow) {
        const factor = matrixF1[i][pivotCol];
        if (!factor.isZero()) {
          for (let j = 0; j < numColsF1; j++) {
            matrixF1[i][j] = matrixF1[i][j].sub(factor.mul(matrixF1[pivotRow][j]));
          }
          const targetRowName = i === numRowsF1 - 1 ? "R0" : `R${i + 1}`;
          rowOps.push(`${targetRowName} = ${targetRowName} - (${factor.toString()}) * R${pivotRow + 1}`);
        }
      }
    }

    iteration++;
    steps.push(new TableauState(
      matrixF1,
      colHeadersF1,
      rowHeadersF1,
      `Iteración ${iteration} (Fase 1) completada.`,
      rowOps
    ));
  }

  // Evaluar resultado de la Fase 1
  const wOpt = matrixF1[numRowsF1 - 1][numColsF1 - 1];
  // Dado que maximizamos -R, el término independiente óptimo debe ser 0 para que sea factible
  if (!wOpt.isZero()) {
    return {
      success: false,
      error: "El problema no tiene solución factible. El valor de R mínimo de la Fase 1 es mayor que cero (" + wOpt.neg().toString() + ").",
      steps
    };
  }

  // ----------------------------------------------------
  // FASE 2: Transición
  // ----------------------------------------------------
  
  // 1. Eliminar columnas de variables artificiales
  const colHeadersF2 = colHeadersF1.filter(h => !h.startsWith("A"));
  const numColsF2 = colHeadersF2.length;
  const rowHeadersF2 = rowHeadersF1.map(h => h === "R" ? "Z" : h);
  const numRowsF2 = rowHeadersF2.length;
  
  const matrixF2 = Array.from({ length: numRowsF2 }, () => Array(numColsF2).fill(null));

  // Copiar restricciones de F1 excluyendo columnas artificiales
  for (let i = 0; i < numConstraints; i++) {
    let targetColIdx = 0;
    for (let j = 0; j < numColsF1; j++) {
      const colName = colHeadersF1[j];
      if (!colName.startsWith("A")) {
        matrixF2[i][targetColIdx] = matrixF1[i][j].clone();
        targetColIdx++;
      }
    }
  }

  // Fila Z (Función objetivo original)
  // Maximizar Z = cx => Z - cx = 0 (coeficientes -c_j)
  // Minimizar Z = cx => Z' + cx = 0 (coeficientes c_j)
  const factor = optType === "max" ? -1 : 1;
  let targetColIdx = 0;
  for (let j = 0; j < numColsF1; j++) {
    const colName = colHeadersF1[j];
    if (!colName.startsWith("A")) {
      if (colName.startsWith("x")) {
        const varIdx = parseInt(colName.substring(1)) - 1;
        matrixF2[numRowsF2 - 1][targetColIdx] = objective[varIdx].mul(factor);
      } else {
        // Holguras/Excesos tienen coeficiente 0 en Z
        matrixF2[numRowsF2 - 1][targetColIdx] = new Fraction(0);
      }
      targetColIdx++;
    }
  }

  steps.push(new TableauState(
    matrixF2,
    colHeadersF2,
    rowHeadersF2,
    "**FASE 2: Tabla Inicial**. Se eliminan las columnas artificiales y se restaura la función objetivo original Z."
  ));

  // Ajustar fila Z para que las variables básicas tengan coeficiente 0
  const adjustOpsF2 = [];
  for (let i = 0; i < numConstraints; i++) {
    const basicVar = rowHeadersF2[i];
    // Encontrar qué columna de F2 es la variable básica
    const basicColIdx = colHeadersF2.indexOf(basicVar);
    if (basicColIdx !== -1) {
      const zCoeff = matrixF2[numRowsF2 - 1][basicColIdx];
      if (!zCoeff.isZero()) {
        // Restar zCoeff * Fila i a la fila Z
        for (let j = 0; j < numColsF2; j++) {
          matrixF2[numRowsF2 - 1][j] = matrixF2[numRowsF2 - 1][j].sub(zCoeff.mul(matrixF2[i][j]));
        }
        adjustOpsF2.push(`R0 = R0 - (${zCoeff.toString()}) * R${i + 1}`);
      }
    }
  }

  if (adjustOpsF2.length > 0) {
    steps.push(new TableauState(
      matrixF2,
      colHeadersF2,
      rowHeadersF2,
      "**FASE 2: Tabla Ajustada**. Se eliminan los coeficientes de las variables básicas de la fila Z.",
      adjustOpsF2
    ));
  }

  // Resolver Fase 2 mediante Simplex estándar
  let iterationF2 = 0;
  while (iterationF2 < maxIterations) {
    const zRow = matrixF2[numRowsF2 - 1];
    let minVal = new Fraction(0);
    let pivotCol = -1;

    // Seleccionar columna pivote (Entrada)
    for (let j = 0; j < numColsF2 - 1; j++) {
      if (zRow[j].compare(minVal) < 0) {
        minVal = zRow[j];
        pivotCol = j;
      }
    }

    if (pivotCol === -1) {
      steps.push(new TableauState(
        matrixF2,
        colHeadersF2,
        rowHeadersF2,
        "¡Solución Óptima Encontrada en Fase 2! No quedan coeficientes negativos en Z."
      ));
      break;
    }

    // Seleccionar fila pivote (Salida)
    let minRatio = null;
    let pivotRow = -1;

    for (let i = 0; i < numConstraints; i++) {
      const entry = matrixF2[i][pivotCol];
      const rhs = matrixF2[i][numColsF2 - 1];
      if (entry.isPositive()) {
        const ratio = rhs.div(entry);
        if (minRatio === null || ratio.compare(minRatio) < 0) {
          minRatio = ratio;
          pivotRow = i;
        }
      }
    }

    if (pivotRow === -1) {
      return {
        success: false,
        error: "El problema no está acotado (Unbounded) detectado en la Fase 2.",
        steps
      };
    }

    const pivotVal = matrixF2[pivotRow][pivotCol];
    const enteringVar = colHeadersF2[pivotCol];
    const leavingVar = rowHeadersF2[pivotRow];

    // Registrar pivote seleccionado
    steps[steps.length - 1].pivotCol = pivotCol;
    steps[steps.length - 1].pivotRow = pivotRow;
    steps[steps.length - 1].explanation = `**Fase 2** - Variable de entrada: **${enteringVar}** (columna con el coeficiente más negativo en la fila Z: ${minVal.toString()}). ` +
      `Variable de salida: **${leavingVar}** (determinada mediante el criterio de la razón mínima: ${matrixF2[pivotRow][numColsF2-1].toString()} / ${pivotVal.toString()} = ${minRatio.toString()}). ` +
      `El elemento pivote es **${pivotVal.toString()}**.`;

    // Pivotear
    const rowOps = [];
    rowHeadersF2[pivotRow] = enteringVar;

    for (let j = 0; j < numColsF2; j++) {
      matrixF2[pivotRow][j] = matrixF2[pivotRow][j].div(pivotVal);
    }
    rowOps.push(`R${pivotRow + 1} = R${pivotRow + 1} / (${pivotVal.toString()})`);

    for (let i = 0; i < numRowsF2; i++) {
      if (i !== pivotRow) {
        const factor = matrixF2[i][pivotCol];
        if (!factor.isZero()) {
          for (let j = 0; j < numColsF2; j++) {
            matrixF2[i][j] = matrixF2[i][j].sub(factor.mul(matrixF2[pivotRow][j]));
          }
          const targetRowName = i === numRowsF2 - 1 ? "R0" : `R${i + 1}`;
          rowOps.push(`${targetRowName} = ${targetRowName} - (${factor.toString()}) * R${pivotRow + 1}`);
        }
      }
    }

    iterationF2++;
    steps.push(new TableauState(
      matrixF2,
      colHeadersF2,
      rowHeadersF2,
      `Iteración ${iterationF2} (Fase 2) completada.`,
      rowOps
    ));
  }

  if (iterationF2 >= maxIterations) {
    return {
      success: false,
      error: "Se superó el número máximo de iteraciones en Fase 2."
    };
  }

  // Extraer solución final
  const solution = {};
  for (let j = 1; j <= numVars; j++) {
    solution[`x${j}`] = new Fraction(0);
  }
  for (let i = 0; i < numConstraints; i++) {
    const varName = rowHeadersF2[i];
    if (varName.startsWith("x")) {
      solution[varName] = matrixF2[i][numColsF2 - 1];
    }
  }

  let zOpt = matrixF2[numRowsF2 - 1][numColsF2 - 1];
  if (optType === "min") {
    zOpt = zOpt.neg();
  }

  return {
    success: true,
    steps,
    solution,
    zOpt
  };
}
window.solveLP = solveLP;
