"""
main.py - FastAPI application entry point for Safe Route AI
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from .maps_client import MapsClient
from .risk_engine import RiskEngine
from ..config import settings

app = FastAPI(
    title="Safe Route AI",
    description="API for computing safest travel routes based on risk scoring",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

maps_client = MapsClient(api_key=settings.GOOGLE_MAPS_API_KEY)
risk_engine = RiskEngine()


class RouteRequest(BaseModel):
    origin: str
    destination: str
    departure_time: Optional[str] = None  # ISO 8601


class RouteResponse(BaseModel):
    origin: str
    destination: str
    route_info: dict          # clean extracted fields — duration, distance, ETA, turns, summary
    risk_score: float
    risk_label: str
    amenity_count: int = 0


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/route/safe", response_model=RouteResponse)
def get_safe_route(request: RouteRequest):
    """Return the safest route between origin and destination."""
    try:
        routes = maps_client.get_routes(request.origin, request.destination)
        if not routes:
            raise HTTPException(status_code=404, detail="No routes found between the given origin and destination.")
        scored = risk_engine.score_routes(routes, maps_client=maps_client)
        if not scored:
            raise HTTPException(status_code=500, detail="Risk scoring returned no results.")
        best = min(scored, key=lambda r: r["risk_score"])
        route = best["route"]
        leg   = route["legs"][0] if route.get("legs") else {}
        steps = leg.get("steps", [])
        turns = sum(1 for s in steps if s.get("maneuver", "") != "")
        route_info = {
            "duration_text":  leg.get("duration",  {}).get("text",  ""),
            "duration_value": leg.get("duration",  {}).get("value", 0),
            "distance_text":  leg.get("distance",  {}).get("text",  ""),
            "steps_count":    len(steps),
            "turns_count":    turns if turns > 0 else len(steps),
            "summary":        route.get("summary", ""),
        }
        return RouteResponse(
            origin=request.origin,
            destination=request.destination,
            route_info=route_info,
            risk_score=best["risk_score"],
            risk_label=risk_engine.label(best["risk_score"]),
            amenity_count=best.get("amenity_count", 0),
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
