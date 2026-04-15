# GUARDIAN AI 🛡️

A real-time safety navigation system powered by FastAPI and Google Maps. GUARDIAN AI goes beyond finding the fastest route — it analyzes multiple paths and recommends the **safest** one based on active incidents, historical data, time-of-day risks, and nearby safe havens like hospitals and police stations.

---

## ⚡ Features

- **Safe Routing Engine:** Evaluates multiple routes and scores them purely on safety.
- **Dynamic Risk Score:** Uses a weighted algorithm to calculate a risk score (0-100%).
- **Safety Amenities Detector:** Parallelized Google Places API calls to scan the route for nearby police stations, hospitals, and 24-hour convenience stores.
- **RouteBuddy AI:** A built-in virtual assistant that answers questions about safety, the app's scoring logic, and safe driving tips.
- **Premium Dark Mode UI:** A gorgeous, glassmorphic dark-themed interface optimized for night-time navigation viewing.

---

## 🗺️ Project Structure

```
safe_route_ai/
├── src/
│   ├── api/
│   │   ├── main.py              # FastAPI application & endpoints
│   │   ├── maps_client.py       # Google Maps & Places API wrapper
│   │   └── risk_engine.py       # Scoring algorithm & amenity evaluation
│   └── config.py                # Environment configs & scoring weights
├── data/
│   ├── segments.json            # Road segments with historical risk data
│   └── current_incidents.json   # Simulated real-time incidents feed
├── frontend/
│   ├── index.html               # Main Dashboard UI
│   ├── main.js                  # Map initialization, form handling & API calls
│   └── routebuddy.js            # RouteBuddy AI chatbot logic & knowledge base
└── .env                         # API Keys (Not checked into version control)
```

---

## 🚀 Quick Start

### 1. Prerequisites

- Python 3.11+
- A Google Cloud project with the following APIs enabled:
  - **Directions API**
  - **Places API** (New requirement for safety amenities detection)
  - **Maps JavaScript API**

### 2. Install dependencies

```bash
cd safe_route_ai
python -m venv .venv
.venv\Scripts\activate  # Windows
# or: source .venv/bin/activate  # Mac/Linux

pip install -r requirements.txt
```

### 3. Configure environment

Create a `.env` file in the root directory (you can copy from a template if available) and add your API weights and Google Maps key:

```env
GOOGLE_MAPS_API_KEY=your_actual_api_key_here
WEIGHT_INCIDENT=0.40
WEIGHT_TIME=0.25
WEIGHT_SEGMENT=0.15
WEIGHT_AMENITY=0.20
API_HOST=0.0.0.0
API_PORT=8000
```

### 4. Run the API backend

```bash
uvicorn src.api.main:app --reload --host 0.0.0.0 --port 8000
```

### 5. Run the Frontend

To avoid CORS issues and properly load the chatbot script, serve the frontend folder using a simple HTTP server:

```bash
# Open a new terminal
python -m http.server 3000 --directory frontend
```

Then visit **http://localhost:3000** in your web browser.

---

## 🛡️ How the Risk Score Works

The risk score (0.0 to 1.0) is calculated via a weighted sum. A **lower score means a safer route**.

| Factor | Weight | Description |
|--------|--------|-------------|
| **Incident density** | `0.40` | Active incidents, accidents, or hazards near the route. |
| **Time of day** | `0.25` | Higher risk multiplier between 11 PM and 5 AM. |
| **Safety Amenities** | `0.20` | Scans route for nearby Police, Hospitals, and 24-hr stores. *More amenities = lower risk contribution.* |
| **Segment base risk** | `0.15` | Historical accident rates for the underlying road segments. |

Risk Labels: `🟢 LOW` · `🟡 MEDIUM` · `🔴 HIGH` · `🚨 CRITICAL`

---

## 📡 API Reference

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/health` | API Health check |
| `POST` | `/route/safe` | Evaluates all possible routes and returns the safest one |

### POST `/route/safe`

**Request Body:**
```json
{
  "origin": "Communipaw, Jersey City",
  "destination": "Liberty Harbor, Jersey City"
}
```

**Response Payload:**
```json
{
  "origin": "Communipaw, Jersey City",
  "destination": "Liberty Harbor, Jersey City",
  "route_info": {
    "duration_text": "14 mins",
    "duration_value": 840,
    "distance_text": "2.1 miles",
    "steps_count": 8,
    "turns_count": 5,
    "summary": "Grand St"
  },
  "risk_score": 0.28,
  "risk_label": "LOW",
  "amenity_count": 12
}
```

---

## 🤖 RouteBuddy Chatbot

GUARDIAN AI includes **RouteBuddy**, an embedded safety chatbot. 
RouteBuddy is a rule-based assistant that runs entirely client-side, packed with over 20+ topic categories including:
- Route score explanations
- Driving safety tips (weather, fatigue, night driving)
- Emergency step-by-step procedures
- How the application works 

---

## License

MIT
