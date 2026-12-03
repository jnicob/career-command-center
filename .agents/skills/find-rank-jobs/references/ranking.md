# Ranking de ofertas

## Fórmula

Puntuar cada dimensión de 0 a 100 y calcular:

`match = experiencia*0.35 + stack*0.25 + seniority*0.15 + condiciones*0.15 + interés*0.10`

Redondear al entero más cercano y conservar el desglose. Basar experiencia,
stack y seniority únicamente en claims evidenciados. Una inferencia pendiente no
puede sumar como evidencia, pero puede motivar una acción de investigación.

## Dimensiones

| Dimensión | Pregunta |
|---|---|
| Experiencia demostrada | ¿Qué porcentaje de responsabilidades centrales tiene evidencia directa? |
| Stack | ¿Qué tecnologías requeridas están evidenciadas y con qué profundidad? |
| Seniority/responsabilidad | ¿Coinciden alcance, autonomía, liderazgo y tipo de decisiones? |
| Ubicación/condiciones | ¿Cumple preferencias y restricciones confirmadas? |
| Interés estratégico | ¿Acerca a roles, dominios y aprendizaje priorizados? |

No asignar automáticamente 0 por información ausente: marcar incertidumbre y
explicar la puntuación provisional.

## Clasificación sugerida

- `aplicar_ahora`: 75–100, sin gap obligatorio bloqueante y vigencia verificada.
- `investigar`: 50–74, incertidumbre material o gap posiblemente resoluble.
- `descartar`: 0–49, gap obligatorio, condiciones incompatibles o riesgo claro.

Un requisito legal, de ubicación o autorización laboral incumplido prevalece
sobre la puntuación. Documentar cualquier excepción decidida por el usuario.
