"""Pure utility functions for bot configuration.

Extracted so they can be tested without importing pipecat.
"""

import json

from loguru import logger


def map_interruptibility(percentage: float) -> tuple[bool, int]:
    """Map 0.0-1.0 interruptibility to (allow_interruptions, min_words).

    0.0  -> no interruptions
    0.5  -> interruptions allowed after 3+ words
    1.0  -> immediate interruptions (0 min words)
    """
    if percentage <= 0.0:
        return False, 0
    min_words = max(0, round((1.0 - percentage) * 5))
    return True, min_words


def parse_config(config_json: str) -> dict:
    """Parse a JSON config string, returning {} on failure."""
    try:
        config = json.loads(config_json)
    except (json.JSONDecodeError, TypeError):
        logger.error("Invalid config JSON, using defaults")
        config = {}
    return config
