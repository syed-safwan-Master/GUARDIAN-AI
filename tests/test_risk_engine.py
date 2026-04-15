"""
test_risk_engine.py - Unit tests for the RiskEngine scoring logic
"""

import pytest
from unittest.mock import patch, MagicMock

from src.api.risk_engine import RiskEngine


@pytest.fixture
def engine(mock_data_files):
    """Return a RiskEngine instance backed by mock data."""
    return RiskEngine()


class TestLabel:
    def test_low(self, engine):
        assert engine.label(0.1) == "LOW"

    def test_medium(self, engine):
        assert engine.label(0.45) == "MEDIUM"

    def test_high(self, engine):
        assert engine.label(0.7) == "HIGH"

    def test_critical(self, engine):
        assert engine.label(0.9) == "CRITICAL"

    def test_boundary_low_medium(self, engine):
        assert engine.label(0.3) == "MEDIUM"

    def test_boundary_medium_high(self, engine):
        assert engine.label(0.6) == "HIGH"


class TestScoreRoutes:
    def test_returns_list(self, engine):
        routes = [{"legs": []}, {"legs": []}]
        result = engine.score_routes(routes)
        assert isinstance(result, list)
        assert len(result) == 2

    def test_each_item_has_risk_score(self, engine):
        routes = [{"legs": []}]
        result = engine.score_routes(routes)
        assert "risk_score" in result[0]
        assert 0.0 <= result[0]["risk_score"] <= 1.0

    def test_empty_routes(self, engine):
        assert engine.score_routes([]) == []


class TestTimeOfDayFactor:
    @pytest.mark.parametrize("hour,expected_range", [
        (2, (0.7, 1.0)),   # late night → high
        (6, (0.3, 0.5)),   # early morning → medium
        (14, (0.0, 0.2)),  # midday → low
        (21, (0.3, 0.5)),  # evening → medium
    ])
    def test_time_factors(self, engine, hour, expected_range):
        with patch("src.api.risk_engine.datetime") as mock_dt:
            mock_dt.now.return_value = MagicMock(hour=hour)
            factor = engine._time_of_day_factor()
        low, high = expected_range
        assert low <= factor <= high
