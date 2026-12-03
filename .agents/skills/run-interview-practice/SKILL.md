---
name: run-interview-practice
description: Use when el usuario ejecute /interview, /mock-recruiter o /mock-system-design, o pida practicar entrevistas técnicas, system design, behavioral, liderazgo o una entrevista adaptada a una oferta
---

# Practicar entrevistas

## Inputs

Obtener tipo, nivel objetivo, duración aproximada, idioma y, si aplica, oferta,
perfil, banco de evidencias e historial de entrevistas. Si faltan preferencias no
críticas, elegir un nivel Senior y declarar la suposición.

## Tipos

Admitir Python/FastAPI; API design/OpenAPI; API gateway, rate limiting y seguridad;
system design de plataformas API; React/Next.js/TypeScript; AI agents y
orquestación multiagente; healthcare/HL7; behavioral y liderazgo; recruiter; y
entrevista adaptada a una oferta concreta.

## Workflow

1. Definir competencias, dificultad y criterios con
   [interview-rubric.md](references/interview-rubric.md).
2. Hacer exactamente una pregunta y esperar la respuesta del usuario.
3. Profundizar con preguntas de seguimiento realistas. No revelar la solución ni
   evaluación completa mientras la entrevista esté activa.
4. Ajustar dificultad según las respuestas y el historial, sin confundir fluidez
   verbal con dominio técnico.
5. Al terminar o cuando el usuario lo pida, evaluar exactitud, profundidad,
   trade-offs, comunicación y seniority con evidencia de la conversación.
6. Proponer una respuesta mejor, temas de estudio y un ejercicio de seguimiento.
7. Pedir aprobación antes de guardar notas privadas en el historial.

## Output

Durante la sesión, devolver solo una pregunta o seguimiento cada vez. Al final,
entregar puntuación por competencia, fortalezas, errores, mejor respuesta posible,
temas para estudiar y ejercicio de seguimiento.

## Validaciones y guardrails

- No afirmar experiencia del usuario que no conste en el banco de evidencias.
- No penalizar una respuesta por discrepar razonablemente; evaluar argumentos y
  trade-offs.
- No usar información empresarial interna ni pedir secretos como ejemplos.
- Mantener notas y debilidades en el ámbito privado.
- Distinguir feedback observado de inferencias sobre seniority.
