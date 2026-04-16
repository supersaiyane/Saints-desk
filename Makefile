# Saint's Desk — Makefile
# Usage: make <target>

.PHONY: help install dev start stop backend frontend build test lint typecheck fmt check doctor reindex clean

# Default
help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-15s\033[0m %s\n", $$1, $$2}'

# ─── Setup ───────────────────────────────────────────────────────────

install: ## Install all dependencies (Python + Node)
	uv sync --all-extras
	npm install

# ─── Development ─────────────────────────────────────────────────────

dev: ## Start backend + frontend in parallel (dev mode)
	@echo "Starting Saint's Desk (dev)..."
	@uv run saintsdesk serve &
	@echo "Waiting for backend..."
	@for i in 1 2 3 4 5 6 7 8 9 10; do \
		curl -sf http://127.0.0.1:8741/healthz > /dev/null 2>&1 && break; \
		sleep 1; \
	done
	@echo "Backend ready on :8741"
	npm run dev

backend: ## Start the Python backend (port 8741)
	uv run saintsdesk serve

frontend: ## Start the Vite dev server (port 1420)
	npm run dev

start: ## Start backend in background, open frontend
	@echo "Starting backend..."
	@uv run saintsdesk serve &
	@echo $$! > .backend.pid
	@for i in 1 2 3 4 5 6 7 8 9 10; do \
		curl -sf http://127.0.0.1:8741/healthz > /dev/null 2>&1 && break; \
		sleep 1; \
	done
	@echo "Backend ready on :8741"
	@echo "Starting frontend..."
	@npm run dev &
	@echo $$! > .frontend.pid
	@echo "Saint's Desk running — backend :8741, frontend :1420"

stop: ## Stop background backend + frontend
	@if [ -f .backend.pid ]; then \
		kill $$(cat .backend.pid) 2>/dev/null || true; \
		rm -f .backend.pid; \
		echo "Backend stopped."; \
	fi
	@if [ -f .frontend.pid ]; then \
		kill $$(cat .frontend.pid) 2>/dev/null || true; \
		rm -f .frontend.pid; \
		echo "Frontend stopped."; \
	fi
	@-pkill -f "saintsdesk serve" 2>/dev/null || true
	@-pkill -f "vite" 2>/dev/null || true
	@echo "All processes stopped."

# ─── MCP ─────────────────────────────────────────────────────────────

mcp: ## Start MCP server (stdio mode, for Claude Desktop)
	uv run saintsdesk serve --mcp-only --transport stdio

# ─── Build ───────────────────────────────────────────────────────────

build: ## Build frontend for production
	npm run build

tauri-dev: ## Run Tauri desktop app (dev)
	npm run tauri dev

tauri-build: ## Build Tauri desktop app (production DMG)
	npm run tauri build

# ─── Quality ─────────────────────────────────────────────────────────

test: ## Run all Python tests
	uv run pytest tests/ -v

test-quick: ## Run tests without verbose output
	uv run pytest tests/ -q

test-cov: ## Run tests with coverage report
	uv run pytest tests/ --cov=backend/saints_desk --cov-report=term-missing

lint: ## Run ruff linter
	uv run ruff check backend/ tests/

lint-fix: ## Run ruff linter with auto-fix
	uv run ruff check --fix backend/ tests/

fmt: ## Format Python code with ruff
	uv run ruff format backend/ tests/

typecheck: ## Run mypy type checker
	uv run mypy backend/

typecheck-frontend: ## Run TypeScript type checker
	npx tsc --noEmit

check: ## Run all checks (lint + typecheck + tests + frontend build)
	@echo "=== Ruff ==="
	uv run ruff check backend/ tests/
	@echo "\n=== Mypy ==="
	uv run mypy backend/
	@echo "\n=== Pytest ==="
	uv run pytest tests/ -q
	@echo "\n=== TypeScript ==="
	npx tsc --noEmit
	@echo "\n=== Vite Build ==="
	npx vite build
	@echo "\n✅ All checks passed."

# ─── Tools ───────────────────────────────────────────────────────────

doctor: ## Run health check on Saint's Desk setup
	uv run saintsdesk doctor

reindex: ## Force reindex of all notes (rebuilds SQLite)
	@echo "Deleting index..."
	rm -f ~/saintsdesk/.saintsdesk/index.sqlite
	@echo "Restart the backend to rebuild."

logs: ## Tail backend logs
	@if [ -d ~/saintsdesk/.saintsdesk/logs ]; then \
		tail -f ~/saintsdesk/.saintsdesk/logs/*.log; \
	else \
		echo "No log files found."; \
	fi

open-data: ## Open the data directory in Finder
	open ~/saintsdesk

# ─── Cleanup ─────────────────────────────────────────────────────────

clean: ## Remove build artifacts and caches
	rm -rf dist/ .pytest_cache/ .mypy_cache/ .ruff_cache/
	find . -type d -name __pycache__ -not -path "./.venv/*" -exec rm -rf {} + 2>/dev/null || true
	@echo "Cleaned."

clean-all: clean ## Remove everything including node_modules and .venv
	rm -rf node_modules/ .venv/
	@echo "Full clean done. Run 'make install' to reinstall."
