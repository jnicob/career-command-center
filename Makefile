.PHONY: dev test test-backend test-frontend typecheck

dev:
	./scripts/dev.sh

test-backend:
	cd backend && .venv/bin/pytest -v

typecheck:
	cd frontend && npm run typecheck

test-frontend:
	cd frontend && npm test

test: test-backend typecheck test-frontend
