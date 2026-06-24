// fraction.js - Clase matemática para manejo y operaciones de fracciones exactas

class Fraction {
  constructor(numerator, denominator = 1) {
    if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
      // Si recibimos decimales, los convertimos
      const parsed = Fraction.fromFloat(numerator / denominator);
      this.n = parsed.n;
      this.d = parsed.d;
      return;
    }

    if (denominator === 0) {
      throw new Error("División por cero");
    }

    // Simplificar el signo
    if (denominator < 0) {
      numerator = -numerator;
      denominator = -denominator;
    }

    const gcdVal = Fraction.gcd(Math.abs(numerator), denominator);
    this.n = numerator / gcdVal;
    this.d = denominator / gcdVal;
  }

  // Máximo Común Divisor (MCD)
  static gcd(a, b) {
    while (b !== 0) {
      let t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  // Mínimo Común Múltiplo (MCM)
  static lcm(a, b) {
    return (a * b) / Fraction.gcd(a, b);
  }

  // Suma
  add(other) {
    const o = Fraction.parse(other);
    return new Fraction(this.n * o.d + o.n * this.d, this.d * o.d);
  }

  // Resta
  sub(other) {
    const o = Fraction.parse(other);
    return new Fraction(this.n * o.d - o.n * this.d, this.d * o.d);
  }

  // Multiplicación
  mul(other) {
    const o = Fraction.parse(other);
    return new Fraction(this.n * o.n, this.d * o.d);
  }

  // División
  div(other) {
    const o = Fraction.parse(other);
    if (o.n === 0) {
      throw new Error("División por cero en fracciones");
    }
    return new Fraction(this.n * o.d, this.d * o.n);
  }

  // Negación (-x)
  neg() {
    return new Fraction(-this.n, this.d);
  }

  // Valor Absoluto (|x|)
  abs() {
    return new Fraction(Math.abs(this.n), this.d);
  }

  // Inversa (1/x)
  inv() {
    if (this.n === 0) {
      throw new Error("No se puede invertir cero");
    }
    return new Fraction(this.d, this.n);
  }

  // Clonar
  clone() {
    return new Fraction(this.n, this.d);
  }

  // Comparaciones
  equals(other) {
    const o = Fraction.parse(other);
    return this.n === o.n && this.d === o.d;
  }

  compare(other) {
    const o = Fraction.parse(other);
    const diff = this.n * o.d - o.n * this.d;
    return diff === 0 ? 0 : diff > 0 ? 1 : -1;
  }

  isZero() {
    return this.n === 0;
  }

  isNegative() {
    return this.n < 0;
  }

  isPositive() {
    return this.n > 0;
  }

  // Conversión a tipo nativo float
  toFloat() {
    return this.n / this.d;
  }

  // Representación en texto plano
  toString() {
    if (this.d === 1) {
      return `${this.n}`;
    }
    return `${this.n}/${this.d}`;
  }

  // Representación HTML bonita (superíndice/subíndice o clases de estilos)
  toHtml() {
    if (this.d === 1) {
      return `${this.n}`;
    }
    return `<span class="fraction"><span class="num">${this.n}</span><span class="bar">/</span><span class="den">${this.d}</span></span>`;
  }

  // Convertir float a fracción exacta usando fracciones continuas
  static fromFloat(x, tolerance = 1.0e-9) {
    if (isNaN(x) || !isFinite(x)) {
      throw new Error("Valor flotante no válido");
    }
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);

    if (x < tolerance) {
      return new Fraction(0, 1);
    }
    if (Math.abs(x - Math.round(x)) < tolerance) {
      return new Fraction(sign * Math.round(x), 1);
    }

    let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
    let b = x;
    let iterations = 0;
    
    while (iterations < 15) {
      let a = Math.floor(b);
      let auxH = h1;
      h1 = a * h1 + h2;
      h2 = auxH;

      let auxK = k1;
      k1 = a * k1 + k2;
      k2 = auxK;

      if (Math.abs(x - h1 / k1) < tolerance) {
        break;
      }
      
      let diff = b - a;
      if (diff < tolerance) {
        break;
      }
      b = 1 / diff;
      iterations++;
    }

    return new Fraction(sign * h1, k1);
  }

  // Parsear texto ("2/3", "-5", "1.5") o números nativos a Fracción
  static parse(val) {
    if (val instanceof Fraction) {
      return val;
    }
    if (typeof val === "number") {
      return Fraction.fromFloat(val);
    }
    if (typeof val === "string") {
      val = val.trim();
      if (val === "") {
        return new Fraction(0, 1);
      }
      // Buscar formato fracción "a/b"
      const fracParts = val.split("/");
      if (fracParts.length === 2) {
        const num = parseFloat(fracParts[0]);
        const den = parseFloat(fracParts[1]);
        if (isNaN(num) || isNaN(den)) {
          throw new Error(`Cadena de fracción no válida: "${val}"`);
        }
        return new Fraction(num, den);
      }
      // De lo contrario parsear como float
      const num = parseFloat(val);
      if (isNaN(num)) {
        throw new Error(`Número no válido: "${val}"`);
      }
      return Fraction.fromFloat(num);
    }
    throw new Error("Tipo de dato no compatible con Fraction");
  }
}
window.Fraction = Fraction;
