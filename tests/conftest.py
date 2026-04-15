"""
conftest.py - Shared pytest fixtures for Safe Route AI tests
"""

import json
import pytest
from pathlib import Path
from unittest.mock import patch


MOCK_SEGMENTS = {
    "seg_001": {"name": "Main St", "base_risk": 0.4},
    "seg_002": {"name": "Highway 1", "base_risk": 0.2},
}

MOCK_INCIDENTS = [
    {"id": "inc_001", "type": "accident", "severity": "high"},
]


@pytest.fixture(autouse=False)
def mock_data_files():
    """Patch RiskEngine._load_json to return in-memory mock data."""
    def _loader(filename: str):
        if filename == "segments.json":
            return MOCK_SEGMENTS
        if filename == "current_incidents.json":
            return MOCK_INCIDENTS
        return {}

    with patch("src.api.risk_engine.RiskEngine._load_json", side_effect=_loader):
        yield


@pytest.fixture
def sample_route() -> dict:
    """A minimal route dict mirroring the Google Maps Directions API shape."""
    return {
        "summary": "Main St",
        "legs": [
            {
                "distance": {"value": 5000, "text": "5 km"},
                "duration": {"value": 600, "text": "10 mins"},
                "steps": [],
            }
        ],
        "overview_polyline": {"points": ""},
    }
