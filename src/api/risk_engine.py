"""
risk_engine.py - Safe-time scoring logic for Safe Route AI

Risk score is a weighted sum of:
  - incident_density    : number of active incidents along the route
  - time_of_day_factor  : higher risk during late night / early morning
  - segment_base_risk   : historical risk score for each road segment
  - safety_amenity      : nearby police / hospitals / 24-hour stores
                          (more = lower risk)
"""

import json
from pathlib import Path
from typing import List, Optional
from datetime import datetime

from ..config import settings

DATA_DIR = Path(__file__).resolve().parents[3] / "data"


class RiskEngine:
    def __init__(self):
        self.segments: dict = self._load_json("segments.json")
        self.incidents: list = self._load_json("current_incidents.json")

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def score_routes(self, routes: List[dict], maps_client=None) -> List[dict]:
        """Attach a risk_score to each route dict and return the list."""
        scored = []
        for route in routes:
            # Compute amenity count once and reuse — avoids double Places API calls
            amenity_count = self._fetch_amenity_count(route, maps_client)
            score = self._compute_route_risk(route, amenity_count)
            scored.append({
                "route": route,
                "risk_score": score,
                "amenity_count": amenity_count,
            })
        return scored

    def label(self, score: float) -> str:
        """Convert numeric risk score to a human-readable label."""
        if score < 0.3:
            return "LOW"
        elif score < 0.6:
            return "MEDIUM"
        elif score < 0.8:
            return "HIGH"
        return "CRITICAL"

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _compute_route_risk(self, route: dict, amenity_count: int = 0) -> float:
        incident_factor = self._incident_density(route)
        time_factor     = self._time_of_day_factor()
        segment_factor  = self._segment_base_risk(route)
        amenity_factor  = self._amenity_factor_from_count(amenity_count)

        score = (
            settings.WEIGHT_INCIDENT * incident_factor
            + settings.WEIGHT_TIME    * time_factor
            + settings.WEIGHT_SEGMENT * segment_factor
            + settings.WEIGHT_AMENITY * amenity_factor
        )
        return round(min(max(score, 0.0), 1.0), 4)

    def _incident_density(self, route: dict) -> float:
        """Fraction of active incidents that fall near this route (placeholder logic)."""
        if not self.incidents:
            return 0.0
        return min(len(self.incidents) / 10.0, 1.0)

    def _time_of_day_factor(self) -> float:
        """Higher risk between 23:00–05:00."""
        hour = datetime.now().hour
        if 23 <= hour or hour < 5:
            return 0.8
        elif 5 <= hour < 7 or 20 <= hour < 23:
            return 0.4
        return 0.1

    def _segment_base_risk(self, route: dict) -> float:
        """Average base risk for segments in this route (placeholder)."""
        if not self.segments:
            return 0.0
        risks = [seg.get("base_risk", 0.0) for seg in self.segments.values()]
        return sum(risks) / len(risks) if risks else 0.0

    def _safety_amenity_factor(self, route: dict, maps_client=None) -> float:
        """Kept for backward compatibility — use _fetch_amenity_count + _amenity_factor_from_count instead."""
        count = self._fetch_amenity_count(route, maps_client)
        return self._amenity_factor_from_count(count)

    def _amenity_factor_from_count(self, count: int) -> float:
        """Convert amenity count to a 0–1 risk factor (more amenities = lower factor)."""
        return round(max(0.0, 1.0 - count / 15.0), 4)

    def _fetch_amenity_count(self, route: dict, maps_client=None) -> int:
        """
        Query Places API for safety amenities at the route midpoint.
        Uses a single midpoint (fastest) instead of multiple waypoints.
        Falls back to 0 if Places API is unavailable.
        """
        if maps_client is None:
            return 0
        waypoints = self._sample_route_waypoints(route, n=1)
        if not waypoints:
            return 0
        lat, lng = waypoints[0]
        return maps_client.get_nearby_safety_count(lat, lng, radius=600)

    def _get_amenity_count(self, route: dict, maps_client=None) -> int:
        """Alias kept for compatibility."""
        return self._fetch_amenity_count(route, maps_client)

    def _sample_route_waypoints(self, route: dict, n: int = 1) -> List[tuple]:
        """Extract n evenly-spaced (lat, lng) waypoints from the route step locations."""
        steps = []
        for leg in route.get("legs", []):
            for step in leg.get("steps", []):
                loc = step.get("start_location", {})
                if loc:
                    steps.append((loc["lat"], loc["lng"]))

        if not steps:
            return []
        if n == 1:
            # Return the midpoint directly — avoids division by zero
            return [steps[len(steps) // 2]]
        if len(steps) <= n:
            return steps

        # Pick evenly distributed indices across all steps
        indices = [int(i * (len(steps) - 1) / (n - 1)) for i in range(n)]
        return [steps[i] for i in indices]

    @staticmethod
    def _load_json(filename: str):
        path = DATA_DIR / filename
        if not path.exists():
            return {} if filename == "segments.json" else []
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
