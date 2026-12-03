# AGENTS.md — Career Command Center

Tablero de mando local (open-source ready) para seguimiento de candidaturas, banco de preguntas/respuestas de aplicaciones, preparación de entrevistas y práctica técnica.

## Stack y arquitectura (cerrada)

- **Backend (`backend/`):** Python 3.11+ + FastAPI + Pydantic v2 + pytest.
  - **Arquitectura hexagonal ligera** (sin boilerplate DDD pesado): `domain/` (entidades, enums, reglas), `application/` (casos de uso + puertos como `OfferRepository`), `infrastructure/` (adaptadores YAML/JSON hoy, SQLite mañana, FastAPI routers).
- **Frontend (`frontend/`):** Vite + React + TypeScript + Tailwind CSS + TanStack Query + Zod + Vitest (sin Next.js).
  - Soporte navegador: últimos 2 releases de Chrome/Firefox/Edge modernos (app local desktop-first con layout responsive).
- **Datos desacoplados:** el código nunca guarda datos privados. Lee `CAREER_DATA_DIR` desde `.env` (por defecto `./data/sample` para demos/CI; en local apunta a datos privados gitignored o `career-data-private`).

## Reglas de desarrollo

- **TDD obligatorio:** test en rojo → implementación mínima → verde → verificación.
- **Privacidad estricta:** nunca commitear `.env`, `data/local/`, datos reales de candidaturas, correos personales, DNI ni secretos.
- **Skills locales disponibles:** `.agents/skills/` (copiadas desde `ai-config`). Consultar la skill correspondiente antes de implementar cada capa (`nico-python`, `nico-api-design`, `nico-tanstack-query`, `nico-testing`, `nico-forms-inputs`, `nico-accessibility`, `nico-ui-ux`, `nico-vitest`, `run-interview-practice`).
- **Commits:** pequeños, descriptivos (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`) y solo cuando el usuario lo indique (salvo checkpoints de `STATUS.md`/`DECISIONS.md`).

## Comandos de verificación (objetivo tras scaffold)

- Backend: `pytest` (tests de dominio/casos de uso con `InMemoryOfferRepository` + tests de API FastAPI).
- Frontend: `npm run typecheck` (`tsc --noEmit`) y `npm test` (`vitest run`).
- Arranque local en un comando: `./scripts/dev.sh` (o `make dev`).

## Fuentes de verdad

- Requerimientos funcionales y backlog: `docs/REQUIREMENTS.md`
- Estado actual: `STATUS.md`
- Decisiones de arquitectura: `DECISIONS.md`
  *(Consultar on-demand con `grep -iE "^## |<tema>" DECISIONS.md`).*
