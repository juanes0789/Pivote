# Problemas para la demostración

Cada archivo `.json` es un problema que se abre en Pivote con el botón **Abrir** (arriba a la derecha en `/app`).
Los resultados de la tabla salieron del mismo solver de Pivote.

| Archivo | Qué muestra | Resultado esperado |
|---|---|---|
| `01-vidrieria.json` | Máximo con solo holguras, tablero limpio y método gráfico | Z = 36 en X₁ = 2, X₂ = 6 (2 iteraciones) |
| `02-dieta-gran-m.json` | Minimización con ≥: excesos, artificiales y M simbólica | Z = 9 en X₁ = 3, X₂ = 1 |
| `03-mezcla-tres-variables.json` | Igualdad y ≥ con tres variables (sin gráfico); bueno para comparar Gran M y revisado | Z = 24 en X₁ = 6, X₂ = 4, X₃ = 0 |
| `04-lado-derecho-negativo.json` | Lado derecho negativo y coeficientes con decimal (1.5) y fracción (1/2) | Z = 37/3 en X₁ = 14/3, X₂ = 8/3 |
| `05-infactible.json` | Restricciones incompatibles | Infactible: la artificial R2 queda en 2 > 0 |
| `06-no-acotado.json` | Ninguna fila limita a la variable que entra | No acotado: X₂ crece sin límite |
| `07-optimos-multiples.json` | Función objetivo paralela a una restricción activa | Z = 16 en todo el segmento entre (3, 2) y (1, 6) |
| `08-taller-cuatro-variables.json` | Cuatro variables y tres recursos; empate en la razón mínima | Z = 326/5 en X₂ = 26/5, X₃ = 26/5, X₄ = 24/5 (degeneración temporal, 4 iteraciones) |

Recorrido sugerido para la demostración: 01 (gráfico y paso a paso), 02 (Gran M), 07 (óptimos múltiples en el gráfico),
05 y 06 (casos especiales), 03 con "Ambos" para la comparación de métodos.
