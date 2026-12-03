# Especificación de Requerimientos — Career Command Center

> Estado: **Borrador para validación** antes de iniciar el desarrollo en TDD.  
> Versión: 1.0 · Fecha: 2026-12-03

---

## 1. Visión y principios de diseño

- **Propósito:** Tablero de mando local para gestionar candidaturas laborales de punta a punta, reutilizar respuestas a formularios de aplicación, centralizar fichas de empresa/puesto para entrevistas y entrenar entrevistas y pruebas técnicas.
- **Privacidad por diseño (open-source ready):** Este repositorio contiene exclusivamente código, documentación, skills y un dataset ficticio en `data/sample/`. Todos los datos personales reales viven fuera del repositorio (vía `CAREER_DATA_DIR` en `.env`, gitignored).
- **Compatibilidad con agentes de IA:** La persistencia inicial es un archivo texto versionable (`applications/tracker.yaml`) detrás del puerto `OfferRepository`, de modo que tanto el tablero web como los agentes desde chat lean y escriban sobre la misma fuente de verdad (dejando trivial añadir `SqliteOfferRepository` en el futuro).

---

## 2. Catálogo oficial de estados (15 estados con icono y color)

Cada candidatura tiene exactamente un estado (`stage`), un icono semántico (Lucide) y un token de color consistente en todo el tablero:

| Grupo | Código | Etiqueta UI | Icono | Color | Regla / uso |
|---|---|---|---|---|---|
| **Pre-envío** | `saved` | Guardada | `bookmark` | `slate` | Oferta guardada o puntuada, pendiente de decisión |
| | `preparing` | Preparando | `file-edit` | `indigo` | Preparando CV/variante o respuestas antes de aplicar |
| **Envío y espera** | `applied` | Aplicada | `send` | `blue` | Enviada, en ventana normal (≤30 días) |
| | `viewed` | CV visto / leído | `eye` | `cyan` | Señal de lectura en portal/ATS sin contacto aún |
| | `ghosted` | Sin respuesta (+30d) | `clock-alert` | `amber` | >30 días sin actividad (sugerible/calculable automáticamente y editable manual) |
| | `on_hold` | En pausa | `pause-circle` | `purple` | Proceso congelado temporalmente con fecha de revisión (ej. hasta enero) |
| **Proceso activo** | `recruiter` | Recruiter / Screening | `phone` | `teal` | Llamada o intercambio directo con RRHH/scout |
| | `technical` | Técnica / Prueba | `code` | `emerald` | Entrevista técnica, live coding o take-home |
| | `architecture` | Arquitectura / Manager | `layers` | `green` | System design o entrevista con Tech Lead / Hiring Manager |
| | `final` | Final / Cultural | `award` | `lime` | Última ronda, equipo, dirección o alineación de condiciones |
| | `offer` | Oferta recibida | `sparkles` | `yellow` | Propuesta económica / negociación |
| **Cierre** | `accepted` | Aceptada | `check-circle-2` | `green` | Oferta aceptada/firmada |
| | `rejected` | Rechazada | `x-circle` | `rose` | Descartada por la empresa (guardar motivo y aprendizajes) |
| | `withdrawn` | Retirada por mí | `undo-2` | `orange` | Retirada voluntaria o descartada antes de aplicar |
| | `closed` | Vacante cerrada | `archive` | `zinc` | Posición cubierta o cancelada sin entrevista |

---

## 3. Requerimientos Funcionales — MVP (Fase actual)

### Gestión de candidaturas y tablero
- **RF-01 — Listado y resumen del embudo:** Vista principal de candidaturas con contadores rápidos por grupo/estado (activas, en espera, pausadas, recordatorios vencidos/próximos, cerradas) y badges visuales con **icono + color** por estado.
- **RF-02 — Filtros, búsqueda y ordenación:**
  - Filtrado combinado por **estado** (selección simple o múltiple), **grupo de estado**, **rango de fechas** (`applied_at` / `last_activity_at`), **perfil/foco** (`fullstack`, `frontend`, `ai_platform`, `healthcare`, `fde`, `backend`, `functional_analyst`), **fuente** y **solo con recordatorios pendientes**.
  - Búsqueda instantánea por **empresa** o **puesto** (y notas/resumen).
  - **Ordenación** por fecha de aplicación, fecha de última actividad, estado (orden lógico del embudo), score o nombre de empresa (asc/desc).
- **RF-03 — Cambio manual de estado con comentarios auditados:**
  - Control directo en listado y ficha para cambiar el estado de cualquier candidatura introduciendo un **comentario relacionado**.
  - Si el estado destino es cierre (`rejected`, `withdrawn`, `closed`), permitir registrar **motivo de descarte** y **aprendizajes**.
  - Si es `on_hold` o seguimiento, permitir fijar/actualizar **próxima acción** (`next_action`) y **fecha recordatorio** (`next_action_due`).
  - Cada transición queda registrada en `history[]` (`at`, `from_stage`, `to_stage`, `event`, `comment`, `source: "manual"`).
- **RF-04 — Detección de sin respuesta (+30 días):**
  - El dominio calcula si una candidatura en `applied`/`viewed` supera los 30 días desde `last_activity_at` (configurable) y muestra un indicador visual y acción rápida para marcarla como `ghosted` (o aplicarlo en lote con confirmación).
- **RF-05 — Entrada rápida de nuevas ofertas:**
  - Formulario ágil (modal o drawer) para dar de alta nuevas candidaturas (empresa, puesto, URLs, fecha, perfil/foco, variante de CV, estado inicial, notas y primeras preguntas/respuestas de aplicación), validando duplicados por `dedupe_key` y compatible con altas hechas desde chat en el mismo YAML.

### Ficha de oferta y banco de preguntas de aplicación
- **RF-06 — Ficha completa de oferta y empresa para entrevistas:**
  - Vista de detalle a mano durante llamadas/entrevistas: resumen de oferta y empresa, variante de CV usada, score y gaps, contactos (nombre, rol, email, canal), URLs consolidadas (oferta oficial, portal, empresa), recordatorio activo (`next_action` + `next_action_due`), notas privadas editables e historial cronológico completo.
- **RF-07 — Banco de preguntas y respuestas de aplicaciones (`application_qa`):**
  - En cada oferta, poder añadir, editar y eliminar pares **Pregunta + Respuesta + Etiquetas + Fecha** contestados en formularios de aplicación (ej. expectativa salarial, tarifa diaria, disponibilidad, motivación, nivel de inglés, experiencia concreta) para tenerlos a mano si llaman.
  - **Vista/buscador global de respuestas previas:** buscar por palabra clave o etiqueta a través de **todas** las candidaturas para localizar y copiar con un clic respuestas ya redactadas a preguntas repetitivas.

### Entrevistas y entrenamiento activo
- **RF-08 — Modo de práctica para procesos activos:**
  - Desde cualquier candidatura en proceso activo (`recruiter`, `technical`, `architecture`, `final`, `offer`) —y desde la sección dedicada de Entrevistas— acceder a opciones para:
    - **Practicar entrevista adaptada a la oferta** (guion de preguntas probables según puesto/foco + comando/prompt listo para lanzar `run-interview-practice` en el agente).
    - **Practicar pruebas técnicas / live coding / arquitectura** ligadas al stack del puesto (checklist de ejercicios, temas clave y seguimiento de sesiones de práctica).
- **RF-09 — Banco de diálogos e historias STAR (ES y EN):**
  - Catálogo buscable y filtrable por skill/experiencia/etapa de historias STAR ligadas al banco de evidencias real (`evidence-bank.yaml`), en **español e inglés**, para repasar antes de entrevistas.
- **RF-10 — Consejos y checklist por etapa de entrevista:**
  - Guías prácticas accionables por etapa: **Recruiter/Screening**, **Técnica/Live coding**, **Arquitectura/System Design** y **Behavioral/Cierre y negociación** (incluyendo preguntas recomendadas para hacer al entrevistador).
- **RF-11 — Recordatorios / TODOs accionables:**
  - Panel o filtro rápido de próximas acciones con fecha (`next_action_due`), resaltando tareas vencidas o próximas (ej. retomar procesos pausados en enero, follow-ups pendientes).

---

## 4. Requerimientos No Funcionales

- **RNF-01 — Arquitectura hexagonal ligera (Backend):** Separación estricta `domain/` (cero imports de FastAPI/YAML), `application/` (casos de uso + puertos como `OfferRepository`, `InterviewBankRepository`), `infrastructure/` (adaptador YAML atómico con escritura segura + FastAPI routers/DTOs Pydantic).
- **RNF-02 — Persistencia intercambiable:** Toda lectura/escritura pasa por `OfferRepository`, permitiendo añadir `SqliteOfferRepository` en el futuro sin tocar `domain/` ni `application/`.
- **RNF-03 — Calidad y TDD:** `pytest` (unitarios de dominio/casos de uso con `InMemoryOfferRepository` + integración API), `tsc --noEmit` sin errores, `vitest run` en verde.
- **RNF-04 — Arranque local en un comando:** Script único (`./scripts/dev.sh` o `Makefile`) que levante backend FastAPI y frontend Vite en local con recarga en caliente.
- **RNF-05 — Seguridad y privacidad:** Cero secretos o PII en git; soporte `.env` + `CAREER_DATA_DIR`; CORS restringido a `localhost`/`127.0.0.1`; validación estricta con Pydantic y Zod en fronteras.
- **RNF-06 — Accesibilidad y UX:** Teclado operable en filtros/modales, contraste AA en badges de estado (icono + texto, nunca depender solo del color), diseño limpio desktop-first y usable en móvil/tablet.

---

## 5. Roadmap — Etapas futuras (NO bloquean el MVP)

- **FUT-01 — Panel de sugerencias asistido por IA:**
  - Sugerir prioridades de seguimiento (a quién escribir hoy y a quién no), detectar patrones en motivos de descarte (ej. profundidad en un stack, tarifa freelance, inglés), recomendar qué variante de CV usar y proponer borradores de respuestas para preguntas de aplicación reutilizando `application_qa` + `evidence-bank.yaml`.
- **FUT-02 — Sincronización y búsqueda de emails relacionados (Gmail):**
  - Botón/flujo en la ficha o barra superior para buscar correos relacionados con una empresa/oferta (acuses, rechazos, citas de entrevista) y proponer actualizaciones de estado (siempre con confirmación del usuario antes de escribir).
- **FUT-03 — Adaptador SQLite + import/export bidireccional:**
  - Añadir `SqliteOfferRepository` opcional con migración limpia desde/hacia `tracker.yaml`.
- **FUT-04 — Publicación open-source:**
  - CI con GitHub Actions (`pytest`, `tsc`, `vitest`), capturas/GIF sobre `data/sample/`, licencia MIT y guía de despliegue local.
