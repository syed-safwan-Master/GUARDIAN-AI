"""
maps_client.py - Google Maps API wrapper for Safe Route AI
"""

import requests
from typing import List
from concurrent.futures import ThreadPoolExecutor, as_completed


class MapsClient:
    BASE_URL   = "https://maps.googleapis.com/maps/api/directions/json"
    PLACES_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
    SAFETY_TYPES = ["police", "hospital", "convenience_store"]

    def __init__(self, api_key: str):
        self.api_key = api_key

    def get_routes(self, origin: str, destination: str, alternatives: bool = True) -> List[dict]:
        """
        Fetch route alternatives from the Google Maps Directions API.

        Args:
            origin: Starting address or lat/lng string.
            destination: Ending address or lat/lng string.
            alternatives: Whether to request alternative routes.

        Returns:
            List of route dicts as returned by the API.
        """
        params = {
            "origin": origin,
            "destination": destination,
            "alternatives": "true" if alternatives else "false",
            "key": self.api_key,
        }
        response = requests.get(self.BASE_URL, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()

        if data.get("status") != "OK":
            raise RuntimeError(f"Maps API error: {data.get('status')} - {data.get('error_message', '')}")

        return data.get("routes", [])

    def get_nearby_safety_count(self, lat: float, lng: float, radius: int = 600) -> int:
        """
        Query the Places API for police stations, hospitals, and 24-hour stores
        within `radius` metres of (lat, lng).

        All three type searches run in parallel for speed.
        Returns total count of unique safety amenities found.
        """
        seen_ids: set = set()
        total = 0

        def _fetch(place_type: str) -> list:
            params = {
                "location": f"{lat},{lng}",
                "radius": radius,
                "type": place_type,
                "key": self.api_key,
            }
            try:
                resp = requests.get(self.PLACES_URL, params=params, timeout=4)
                resp.raise_for_status()
                data = resp.json()
                if data.get("status") in ("OK", "ZERO_RESULTS"):
                    return [p.get("place_id") for p in data.get("results", []) if p.get("place_id")]
            except Exception:
                pass
            return []

        with ThreadPoolExecutor(max_workers=3) as executor:
            futures = {executor.submit(_fetch, t): t for t in self.SAFETY_TYPES}
            for future in as_completed(futures):
                for pid in future.result():
                    if pid not in seen_ids:
                        seen_ids.add(pid)
                        total += 1

        return total

    def decode_polyline(self, encoded: str) -> List[tuple]:
        """Decode a Google Maps encoded polyline string into (lat, lng) pairs."""
        points = []
        index, lat, lng = 0, 0, 0
        while index < len(encoded):
            for coord in [True, False]:
                shift, result = 0, 0
                while True:
                    b = ord(encoded[index]) - 63
                    index += 1
                    result |= (b & 0x1F) << shift
                    shift += 5
                    if b < 0x20:
                        break
                delta = ~(result >> 1) if result & 1 else result >> 1
                if coord:
                    lat += delta
                else:
                    lng += delta
            points.append((lat / 1e5, lng / 1e5))
        return points
