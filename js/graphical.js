/**
 * Computes feasible region and optimal solution for graphical method.
 */
function solveGraphical(optType, c, constraints) {
  // Asegurarnos de que solo sean 2 variables
  const numVars = 2;
  
  // Agregar los ejes x1 >= 0 y x2 >= 0 como restricciones implícitas para el cálculo de intersecciones
  // Línea x1 = 0 (Eje X2)
  const lineX1_0 = { coeffs: [new Fraction(1), new Fraction(0)], type: ">=", rhs: new Fraction(0) };
  // Línea x2 = 0 (Eje X1)
  const lineX2_0 = { coeffs: [new Fraction(0), new Fraction(1)], type: ">=", rhs: new Fraction(0) };
  
  const allConstraints = [...constraints, lineX1_0, lineX2_0];
  const lines = []; // Para dibujar las líneas de restricción

  // 1. Identificar todas las líneas de límite (de igualdad)
  // Formato: A*x1 + B*x2 = C
  const boundaryLines = allConstraints.map((cons, index) => {
    return {
      id: index < constraints.length ? `R${index + 1}` : (index === constraints.length ? "x1=0" : "x2=0"),
      a: cons.coeffs[0],
      b: cons.coeffs[1],
      c: cons.rhs,
      type: cons.type,
      isAxis: index >= constraints.length
    };
  });

  // 2. Encontrar todos los puntos de intersección entre cada par de líneas
  const intersections = [];
  
  for (let i = 0; i < boundaryLines.length; i++) {
    for (let j = i + 1; j < boundaryLines.length; j++) {
      const l1 = boundaryLines[i];
      const l2 = boundaryLines[j];
      
      // Cramer: D = A1*B2 - A2*B1
      const d = l1.a.mul(l2.b).sub(l2.a.mul(l1.b));
      
      if (!d.isZero()) {
        // x1 = (C1*B2 - C2*B1) / D
        const x1 = l1.c.mul(l2.b).sub(l2.c.mul(l1.b)).div(d);
        // x2 = (A1*C2 - A2*C1) / D
        const x2 = l1.a.mul(l2.c).sub(l2.a.mul(l1.c)).div(d);
        
        intersections.push({ x1, x2 });
      }
    }
  }

  // 3. Filtrar los puntos de intersección que sean factibles
  // Deben cumplir x1 >= 0, x2 >= 0 y todas las restricciones del problema
  const feasibleVertices = [];
  
  for (const pt of intersections) {
    // Evitar coordenadas negativas (cuadrante I)
    if (pt.x1.isNegative() || pt.x2.isNegative()) {
      continue;
    }
    
    // Verificar todas las restricciones originales
    let isFeasible = true;
    for (const cons of constraints) {
      const val = cons.coeffs[0].mul(pt.x1).add(cons.coeffs[1].mul(pt.x2));
      const cmp = val.compare(cons.rhs);
      
      if (cons.type === "<=" && cmp > 0) {
        isFeasible = false;
        break;
      }
      if (cons.type === ">=" && cmp < 0) {
        isFeasible = false;
        break;
      }
      if (cons.type === "=" && cmp !== 0) {
        isFeasible = false;
        break;
      }
    }
    
    if (isFeasible) {
      // Evitar duplicados (comparando por valor de fracción)
      const isDuplicate = feasibleVertices.some(v => v.x1.equals(pt.x1) && v.x2.equals(pt.x2));
      if (!isDuplicate) {
        feasibleVertices.push(pt);
      }
    }
  }

  // 4. Ordenar los vértices factibles para formar el polígono de la región factible
  let sortedVertices = [];
  if (feasibleVertices.length > 0) {
    // Calcular el centroide
    let sumX1 = 0;
    let sumX2 = 0;
    feasibleVertices.forEach(v => {
      sumX1 += v.x1.toFloat();
      sumX2 += v.x2.toFloat();
    });
    const cx = sumX1 / feasibleVertices.length;
    const cy = sumX2 / feasibleVertices.length;

    // Ordenar angularmente
    sortedVertices = [...feasibleVertices].sort((a, b) => {
      const angleA = Math.atan2(a.x2.toFloat() - cy, a.x1.toFloat() - cx);
      const angleB = Math.atan2(b.x2.toFloat() - cy, b.x1.toFloat() - cx);
      return angleA - angleB;
    });
  }

  // 5. Evaluar la función objetivo en cada vértice para encontrar el óptimo
  let optVal = null;
  let optPoint = null;
  const verticesWithZ = sortedVertices.map(v => {
    const zVal = c[0].mul(v.x1).add(c[1].mul(v.x2));
    
    if (optVal === null) {
      optVal = zVal;
      optPoint = v;
    } else {
      const cmp = zVal.compare(optVal);
      if (optType === "max" && cmp > 0) {
        optVal = zVal;
        optPoint = v;
      } else if (optType === "min" && cmp < 0) {
        optVal = zVal;
        optPoint = v;
      }
    }
    
    return {
      x1: v.x1,
      x2: v.x2,
      z: zVal
    };
  });

  // 6. Determinar los límites de visualización (Escala del gráfico)
  // Tomamos todas las intersecciones positivas razonables para encuadrar bien las líneas
  let maxX = 10;
  let maxY = 10;
  
  intersections.forEach(pt => {
    const x = pt.x1.toFloat();
    const y = pt.x2.toFloat();
    if (x > 0 && x < 1000 && x > maxX) maxX = x;
    if (y > 0 && y < 1000 && y > maxY) maxY = y;
  });

  // Si no hay intersecciones o son muy pequeñas
  if (maxX === 0) maxX = 10;
  if (maxY === 0) maxY = 10;

  // Añadir un margen del 20%
  const limitX = maxX * 1.25;
  const limitY = maxY * 1.25;

  return {
    success: true,
    boundaryLines: boundaryLines.map(line => {
      // Calcular dos puntos de la línea para graficar
      // A*x1 + B*x2 = C => si x1=0, x2=C/B; si x2=0, x1=C/A
      let p1 = null;
      let p2 = null;

      if (line.b.isZero()) {
        // Línea vertical x1 = C/A
        const xVal = line.c.div(line.a).toFloat();
        p1 = { x: xVal, y: 0 };
        p2 = { x: xVal, y: limitY };
      } else if (line.a.isZero()) {
        // Línea horizontal x2 = C/B
        const yVal = line.c.div(line.b).toFloat();
        p1 = { x: 0, y: yVal };
        p2 = { x: limitX, y: yVal };
      } else {
        // Línea general: intersecta los ejes
        const x1_cut = line.c.div(line.a).toFloat();
        const x2_cut = line.c.div(line.b).toFloat();
        
        p1 = { x: x1_cut, y: 0 };
        p2 = { x: 0, y: x2_cut };
        
        // Extrapolar para que cruce todo el área visible si es necesario
        if (x1_cut < 0) {
          p1 = { x: limitX, y: (line.c.toFloat() - line.a.toFloat() * limitX) / line.b.toFloat() };
        } else if (x1_cut > limitX) {
          p1 = { x: limitX, y: (line.c.toFloat() - line.a.toFloat() * limitX) / line.b.toFloat() };
        }
      }

      return {
        id: line.id,
        p1,
        p2,
        label: `${line.a.toString()}x₁ + ${line.b.toString()}x₂ ${line.type} ${line.c.toString()}`,
        isAxis: line.isAxis
      };
    }),
    feasibleRegion: sortedVertices.map(v => ({ x: v.x1.toFloat(), y: v.x2.toFloat() })),
    vertices: verticesWithZ,
    optimalPoint: optPoint ? { x1: optPoint.x1, x2: optPoint.x2, z: optVal } : null,
    limits: { x: limitX, y: limitY }
  };
}
window.solveGraphical = solveGraphical;
