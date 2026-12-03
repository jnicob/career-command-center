---
name: find-rank-jobs
description: Use when el usuario ejecute /search, /compare, /skills-gap, /weekly-plan o /status, o pida buscar, verificar, deduplicar, puntuar, comparar o hacer seguimiento de ofertas y candidaturas
---

# Buscar, puntuar y seguir oportunidades

## Inputs

Leer perfil, preferencias, banco de evidencias y tracker. Antes de navegar en la
primera búsqueda, resumir lo ya conocido y pedir en un único mensaje todos los
valores ausentes de roles, países, modalidad, salario mínimo, idiomas, permiso de
trabajo, tecnologías deseadas y exclusiones. Esperar la respuesta y persistirla
solo con aprobación. Reutilizar esas preferencias hasta que el usuario las cambie.

## Workflow

1. Completar la confirmación única de preferencias. No buscar ni puntuar antes de
   recibirla; admitir `${VARIABLE}` solo cuando el usuario decida dejar un campo
   sin restricción o como desconocido.
2. Si hay navegación, buscar información actual y priorizar la oferta oficial de
   la empresa; complementar con LinkedIn, Wellfound, Welcome to the Jungle,
   Indeed, InfoJobs, Tecnoempleo y equivalentes regionales disponibles.
3. Verificar en la sesión actual que cada oferta siga disponible. Si no puede
   verificarse, etiquetarla `vigencia_no_verificada`, nunca `vigente`.
4. Capturar URL canónica, empresa, cargo, ubicación, modalidad, fecha publicada,
   salario si existe y fecha/hora de verificación.
5. Deduplicar por empresa normalizada + cargo normalizado + ubicación; conservar
   todas las URLs como fuentes de un único registro.
6. Extraer requisitos y puntuar de 0 a 100 contra evidencia real. Aplicar la
   fórmula y los umbrales de [ranking.md](references/ranking.md).
7. Clasificar en `aplicar_ahora`, `investigar` o `descartar`; actualizar el tracker
   solo tras mostrar los cambios propuestos.
8. Para `/skills-gap`, mapear requisitos de la URL contra evidencia y devolver
   gaps reales sin convertir información ausente en experiencia. Para `/compare`,
   comparar dos registros verificados. Para `/weekly-plan`, crear acciones
   acotadas desde el tracker. Para `/status`, resumir el pipeline real.

## Output

Entregar `oferta | match | evidencias | gaps | riesgos | enlace | siguiente acción`,
separado por clasificación. Indicar fuentes y fecha de verificación. Incluir
desglose de puntuación y cambios propuestos al tracker.

## Validaciones y guardrails

- Sin navegación, declararlo y pedir URLs o descripciones; no simular búsquedas.
- No eludir login, captcha, robots.txt ni restricciones de plataforma.
- No inferir salario, modalidad, permiso laboral ni vigencia.
- Diferenciar requisito sin evidencia, gap real e información ausente.
- No enviar candidaturas, mensajes ni publicaciones sin aprobación explícita.
- No guardar páginas completas ni datos personales innecesarios en el tracker.
