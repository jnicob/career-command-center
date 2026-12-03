# STATUS — career-command-center

Actualizado: 2026-12-03 · Rama: `main`

## Ahora
- Repositorio limpio inicializado y optimizado (open-source ready), configurado localmente vía `.env` (gitignored) para leer el directorio privado externo (`CAREER_DATA_DIR`).
- Requerimientos completos documentados en `docs/REQUIREMENTS.md`, pendientes de validación final antes de escribir el primer test en rojo.

## Hecho
- Copiadas 22 skills relevantes desde `ai-config/skills/` a `.agents/skills/`.
- Configurada separación estricta código vs. datos privados (`.gitignore`, `.env.example`, `.env` local, dataset demo anonimizado en `data/sample/applications/tracker.yaml`).
- Documentadas arquitectura, reglas TDD, catálogo de 15 estados (icono + color), banco buscable `application_qa`, entrenamiento de entrevistas/pruebas técnicas y roadmap futuro (panel IA + sync/búsqueda de emails) en `AGENTS.md`, `README.md`, `DECISIONS.md` y `docs/REQUIREMENTS.md`.

## Siguiente acción (próxima sesión)
1. Validar con el usuario `docs/REQUIREMENTS.md` (ajustar cualquier detalle si hace falta).
2. Inicializar `backend/` (Python + FastAPI + Pydantic + pytest, hexagonal ligera) y `frontend/` (Vite + React + TS + Tailwind + TanStack Query + Vitest) con un **tracer slice end-to-end en TDD** (listar ofertas + catálogo de 15 estados desde `CAREER_DATA_DIR`).
3. Implementar iterativamente en TDD: filtros/ordenación/búsqueda → cambio manual de estado con comentario + detección `+30d ghosted` → entrada rápida → ficha de oferta + banco buscable `application_qa` → sección de entrevistas (práctica por oferta/técnica, banco STAR ES/EN, consejos por etapa) → script único `./scripts/dev.sh`.

## Pendientes del usuario (no bloqueantes)
- Validar `docs/REQUIREMENTS.md` al iniciar la nueva sesión.

## Fuentes de verdad
- `docs/REQUIREMENTS.md` · `AGENTS.md` · `DECISIONS.md` · `data/sample/applications/tracker.yaml`
- Datos locales reales configurados únicamente vía `CAREER_DATA_DIR` en `.env` (fuera de git).
