# Calculadora de Programación Lineal (PL)

Esta es una calculadora web interactiva y responsiva diseñada para resolver problemas de Programación Lineal. El proyecto está construido utilizando tecnologías web nativas (**HTML5**, **CSS3** y **JavaScript ES6**), lo que permite que funcione de manera instantánea en cualquier navegador moderno sin necesidad de configuraciones complicadas ni servidores de backend.

## Características Principales

*   **Precisión Matemática Absoluta (Soporte de Fracciones)**: Todos los cálculos internos se realizan utilizando aritmética de fracciones exactas (`fraction.js`), lo que evita errores de redondeo de punto flotante. Las tablas Simplex se muestran con fracciones reales (por ejemplo, `5/3` o `7/2`), facilitando el seguimiento de los cálculos manuales universitarios.
*   **Métodos Soportados**:
    *   **Método Gráfico**: Exclusivo para modelos de 2 variables. Dibuja dinámicamente la región factible mediante SVG interactivo, detalla todos los vértices factibles (puntos extremos) evaluados y resalta el óptimo.
    *   **Método Simplex Estándar**: Para optimización (maximización) con restricciones de tipo menor o igual (&le;).
    *   **Método de las Dos Fases**: El método más general para manejar restricciones mixtas (&le;, &ge;, =) agregando variables artificiales y de exceso, dividiendo la ejecución en la Fase 1 (búsqueda de factibilidad) y Fase 2 (optimización final).
*   **Paso a Paso Detallado**: Cada iteración muestra la tabla Simplex completa con la fila pivote, columna pivote y elemento pivote resaltados visualmente, acompañados de una lista de las operaciones elementales entre filas que se aplicaron.
*   **Interfaz de Usuario Premium**: Diseñada con una estética moderna, tipografías limpias y transiciones suaves.

## Estructura del Código

```text
linear_programming_calculator/
├── index.html          # Estructura HTML del formulario e interfaz
├── styles.css          # Estilos CSS premium y animaciones
├── README.md           # Este archivo de documentación
└── js/
    ├── fraction.js     # Clase matemática para cálculo exacto de fracciones
    ├── solver.js       # Algoritmos Simplex y Dos Fases
    ├── graphical.js    # Lógica de intersecciones y geometría del método gráfico
    ├── ui.js           # Manejo del DOM, renderizado de tablas y dibujo del SVG
    └── app.js          # Controlador principal de eventos de la aplicación
```
