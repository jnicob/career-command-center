---
name: tailor-application
description: Use when el usuario ejecute /tailor o /follow-up, o pida adaptar CV, headline, About, experiencia, skills, carta, mensaje o seguimiento a una oferta concreta
---

# Adaptar una candidatura

## Inputs

Leer la oferta o descripción, CV maestro, perfil, banco de evidencias y
preferencias. Si existe URL y hay navegación, verificar la oferta en la sesión;
si no, declarar que se trabaja sobre una copia no verificada.

## Workflow

1. Separar requisitos obligatorios, deseables, responsabilidades y señales
   culturales. No tratar texto promocional como requisito.
2. Construir una matriz `requisito | tipo | evidencia | clasificación | gap | uso`.
3. Seleccionar claims evidenciados relevantes. Mantener visibles las inferencias
   pendientes y los gaps; no incluirlos como capacidades adquiridas.
4. Proponer headline, resumen/About, experiencia y skills adaptados, conservando
   fechas, empresas, cargos y métricas verificadas.
5. Generar un CV conciso y una carta o mensaje específico. Aplicar las plantillas
   y controles de [application-templates.md](references/application-templates.md).
6. Para `/follow-up`, usar únicamente hechos confirmados de la entrevista y no
   atribuir interés, plazos ni compromisos a terceros.
7. Mostrar borrador, claims utilizados, gaps y decisiones abiertas. Pedir
   aprobación antes de preparar una versión final para enviar.

## Output

Entregar la matriz de requisitos, contenido adaptado, CV, carta o mensaje,
registro de claims por clasificación y lista explícita de requisitos no
cubiertos. Separar claramente borrador de versión aprobada.

## Validaciones y guardrails

- No inventar experiencia, métricas, tecnologías, certificaciones ni resultados.
- No ocultar un requisito obligatorio incumplido.
- Optimizar para lectura humana y ATS sin repetir keywords artificialmente.
- No trasladar datos privados al CV público o al portfolio.
- No sobrescribir el CV maestro ni enviar nada sin aprobación explícita.
