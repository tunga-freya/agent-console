"""Tests for bot configuration logic."""

import json

import pytest

from config_utils import map_interruptibility, parse_config


class TestMapInterruptibility:
    def test_zero_disables_interruptions(self):
        allow, min_words = map_interruptibility(0.0)
        assert allow is False

    def test_full_allows_immediate(self):
        allow, min_words = map_interruptibility(1.0)
        assert allow is True
        assert min_words == 0

    def test_half_requires_some_words(self):
        allow, min_words = map_interruptibility(0.5)
        assert allow is True
        assert min_words > 0

    def test_low_requires_more_words(self):
        _, low_words = map_interruptibility(0.2)
        _, high_words = map_interruptibility(0.8)
        assert low_words >= high_words

    def test_monotonic_decrease(self):
        prev_words = float("inf")
        for pct in [0.1, 0.3, 0.5, 0.7, 0.9, 1.0]:
            _, words = map_interruptibility(pct)
            assert words <= prev_words
            prev_words = words


class TestParseConfig:
    def test_valid_json(self):
        config = parse_config('{"system_prompt": "Hello", "llm_temperature": 0.5}')
        assert config["system_prompt"] == "Hello"
        assert config["llm_temperature"] == 0.5

    def test_invalid_json_returns_empty(self):
        config = parse_config("not json")
        assert config == {}

    def test_empty_string_returns_empty(self):
        config = parse_config("")
        assert config == {}

    def test_roundtrip_config(self):
        original = {
            "system_prompt": "You are helpful.",
            "llm_temperature": 1.0,
            "max_tokens": 200,
            "interruptibility": 0.75,
        }
        config = parse_config(json.dumps(original))
        assert config == original
