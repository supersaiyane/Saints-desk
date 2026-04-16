"""Structured logging setup per §12."""

from __future__ import annotations

import logging
import os
import sys

import structlog


def setup_logging(log_level: str = "INFO", stderr_only: bool = False) -> None:
    """Configure structlog.

    Args:
        log_level: Minimum log level.
        stderr_only: If True, logs go to stderr (required for MCP stdio mode).
    """
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)

    use_json = os.environ.get("SAINTSDESK_LOG_JSON", "").lower() in ("1", "true", "yes")

    if use_json:
        renderer: structlog.types.Processor = structlog.processors.JSONRenderer()
    else:
        renderer = structlog.dev.ConsoleRenderer()

    # MCP stdio uses stdout for JSON-RPC — logs must go to stderr
    if stderr_only:
        factory = structlog.PrintLoggerFactory(file=sys.stderr)
    else:
        factory = structlog.PrintLoggerFactory()

    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.TimeStamper(fmt="iso"),
            _redact_processor,
            renderer,
        ],
        wrapper_class=structlog.make_filtering_bound_logger(numeric_level),
        context_class=dict,
        logger_factory=factory,
        cache_logger_on_first_use=True,
    )


def _redact_processor(
    logger: object, method_name: str, event_dict: structlog.types.EventDict
) -> structlog.types.EventDict:
    """Redact sensitive patterns from log output."""
    sensitive_keys = {"password", "secret", "token", "api_key", "authorization"}
    for key in list(event_dict.keys()):
        if key.lower() in sensitive_keys:
            event_dict[key] = "[REDACTED]"
    return event_dict
