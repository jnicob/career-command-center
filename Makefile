.PHONY: dev down test test-backend test-frontend typecheck check-docs

dev:
	./scripts/dev.sh

down:
	./scripts/down.sh

test-backend:
	cd backend && .venv/bin/pytest -v

typecheck:
	cd frontend && npm run typecheck

test-frontend:
	cd frontend && npm test

check-docs:
	./scripts/check_user_manual.sh

test: test-backend typecheck test-frontend
