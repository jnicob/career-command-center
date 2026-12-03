# DECISIONS — career-command-center

Historial breve de decisiones técnicas y de producto (≤6 líneas por entrada).

## 2026-12-03 — Repositorio separado y limpio (open-source ready) desacoplado de datos privados [decisión]
- **Contexto:** Evaluar publicar el tablero en el futuro para visibilidad técnica y utilidad comunitaria sin riesgo de filtrar datos privados del historial de git.
- **Hallazgo / Descartado:** Descartado publicar `career-data-private` (contiene historial con CVs, preferencias salariales y notas privadas).
- **Decisión:** Crear `career-command-center` como repo limpio con `CAREER_DATA_DIR` configurable vía `.env` (gitignored), dataset ficticio en `data/sample/` para demos/CI y publicación pública prevista al madurar el MVP.
- **Refs:** `AGENTS.md`, `.env.example`, `docs/REQUIREMENTS.md`.

## 2026-12-03 — Stack y arquitectura: FastAPI hexagonal ligera + Vite/React/TS + 15 estados + banco Q&A [decisión]
- **Contexto:** Cerrar alcance y contrato funcional antes de iniciar la implementación en TDD.
- **Hallazgo / Descartado:** Descartado Next.js (innecesario para app local), MongoDB y DDD pesado con boilerplate.
- **Decisión:** Backend Python + FastAPI + Pydantic + pytest (`domain/`, `application/`, `infrastructure/`, puerto `OfferRepository` sobre YAML intercambiable a SQLite), frontend Vite + React + TS + Tailwind + TanStack Query + Vitest, 15 estados con icono/color, banco buscable `application_qa` y módulo de práctica de entrevistas/pruebas técnicas. Panel IA y sync de emails anotados como etapa futura.
- **Refs:** `docs/REQUIREMENTS.md`.
