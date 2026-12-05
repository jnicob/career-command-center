# Contributing to Career Command Center

Thank you for your interest in contributing! This repository is built with strict **TDD**, **lightweight hexagonal architecture**, **privacy by design**, and a **living user manual**.

## Repository Conventions

- **Language:** All code, comments, identifiers, docs, tests, sample fixtures, and commit messages are strictly in **English**. The UI must stay **bilingual (`EN` / `ES`)**.
- **Privacy:** Never commit `.env`, personal `tracker.yaml` files, CVs, personal emails, or local absolute paths. Use `data/sample/` for demos and automated tests.
- **Living User Manual:** Every PR that changes user-facing UI or API behavior must update `docs/USER_MANUAL.md` in the same PR (checked automatically by `./scripts/check_user_manual.sh` and CI).
- **Hexagonal Boundaries:** Keep `backend/src/career_command_center/domain/` free of FastAPI, Pydantic, and YAML imports (enforced by AST tests).

## Local Development Workflow

```bash
# 1. Configure sample data environment
cp .env.example .env

# 2. Install backend & frontend dependencies
cd backend && uv venv .venv && uv pip install --python .venv/bin/python -e ".[dev]" && cd ..
cd frontend && npm install && cd ..

# 3. Start backend + frontend with hot reload
./scripts/dev.sh
```

## Required Checks Before Opening a Pull Request

```bash
# Runs backend pytest, frontend tsc --noEmit, and frontend vitest run
make test

# Verifies docs/USER_MANUAL.md was updated for user-facing changes
./scripts/check_user_manual.sh origin/main

# Verifies frontend production bundle
cd frontend && npm run build
```

## Pull Request Guidelines

- Follow **TDD**: write a failing test first, implement the minimal change to pass, then refactor cleanly.
- Keep PRs small, focused, and easy to review with conventional commit titles (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`).
- Fill out `.github/PULL_REQUEST_TEMPLATE.md` completely.
