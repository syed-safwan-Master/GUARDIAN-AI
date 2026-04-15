/**
 * main.js – Map initialisation and route form handling for GUARDIAN AI
 *
 * Depends on: Google Maps JS API (loaded in index.html via callback=initMap)
 * Backend: FastAPI running at API_BASE
 */

const API_BASE = "http://localhost:8000";

let map;
let directionsService;
let directionsRenderer;
let originAutocomplete;
let destAutocomplete;

// ── Initialise Google Map ──────────────────────────────────────────────────
function initMap() {
  map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: 40.7128, lng: -74.006 },
    zoom: 13,
    styles: darkMapStyles(),
    disableDefaultUI: false,
    zoomControl: true,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
  });

  directionsService = new google.maps.DirectionsService();
  directionsRenderer = new google.maps.DirectionsRenderer({
    suppressMarkers: false,
    polylineOptions: {
      strokeColor: "#6c63ff",
      strokeWeight: 5,
      strokeOpacity: 0.85,
    },
  });
  directionsRenderer.setMap(map);

  // Autocomplete on input fields
  originAutocomplete = new google.maps.places.Autocomplete(
    document.getElementById("origin"),
    { types: ["geocode", "establishment"] }
  );
  destAutocomplete = new google.maps.places.Autocomplete(
    document.getElementById("destination"),
    { types: ["geocode", "establishment"] }
  );
}

// Expose globally so Maps API callback=initMap can find it
window.initMap = initMap;

// ── Route Request ──────────────────────────────────────────────────────────
document.getElementById("find-route-btn").addEventListener("click", async () => {
  const origin      = document.getElementById("origin").value.trim();
  const destination = document.getElementById("destination").value.trim();

  if (!origin || !destination) {
    showToast("Please enter both an origin and a destination.");
    return;
  }

  setLoading(true);
  hideRiskCard();

  try {
    const response = await fetch(`${API_BASE}/route/safe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin, destination }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "API error");
    }

    const data = await response.json();
    displayRisk(data.risk_score, data.risk_label, data.amenity_count ?? 0);
    displayRouteDetails(data.route_info);
    drawRoute(origin, destination);
  } catch (err) {
    console.error(err);
    showToast(`Error: ${err.message}`);
  } finally {
    setLoading(false);
  }
});

// Allow Enter key to trigger search
["origin", "destination"].forEach(id => {
  document.getElementById(id).addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("find-route-btn").click();
  });
});

// ── Draw Route on Map ──────────────────────────────────────────────────────
function drawRoute(origin, destination) {
  directionsService.route(
    {
      origin,
      destination,
      travelMode: google.maps.TravelMode.DRIVING,
      provideRouteAlternatives: true,
    },
    (result, status) => {
      if (status === "OK") {
        directionsRenderer.setDirections(result);

        // Fit map to route bounds
        const bounds = new google.maps.LatLngBounds();
        result.routes[0].legs[0].steps.forEach(step => {
          bounds.extend(step.start_location);
          bounds.extend(step.end_location);
        });
        map.fitBounds(bounds, { top: 60, right: 60, bottom: 60, left: 60 });
      } else {
        console.warn("Directions render failed:", status);
      }
    }
  );
}

// ── Risk Card ──────────────────────────────────────────────────────────────
function displayRisk(score, label, amenityCount = 0) {
  const card      = document.getElementById("risk-card");
  const scoreEl   = document.getElementById("risk-score-num");
  const badgeEl   = document.getElementById("risk-badge");
  const barEl     = document.getElementById("risk-bar");
  const timeFactor= document.getElementById("time-factor");
  const incidentEl= document.getElementById("incident-val");

  const pct = (score * 100).toFixed(1);
  scoreEl.textContent = pct + "%";

  badgeEl.textContent = label;
  badgeEl.className   = `risk-badge risk-${label}`;

  // Animate bar
  requestAnimationFrame(() => {
    barEl.style.width = pct + "%";
  });

  // Time factor display
  const hour = new Date().getHours();
  let timeRisk = "Low";
  if (hour >= 23 || hour < 5)       timeRisk = "🔴 High (night)";
  else if (hour < 7 || hour >= 20)  timeRisk = "🟡 Medium";
  else                               timeRisk = "🟢 Low";
  timeFactor.textContent = timeRisk;

  // Real amenity count from Places API
  incidentEl.textContent = amenityCount > 0
    ? `${amenityCount} nearby`
    : "None found";

  card.classList.add("show");
}

function hideRiskCard() {
  document.getElementById("risk-card").classList.remove("show");
  hideRouteDetails();
}

// ── Route Details ──────────────────────────────────────────────────────────
function displayRouteDetails(info) {
  if (!info) return;

  // Duration
  document.getElementById("route-duration").textContent =
    info.duration_text || "—";

  // Distance
  document.getElementById("route-distance").textContent =
    info.distance_text || "—";

  // ETA
  const secs = info.duration_value || 0;
  if (secs > 0) {
    const eta = new Date(Date.now() + secs * 1000);
    document.getElementById("route-eta").textContent =
      eta.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } else {
    document.getElementById("route-eta").textContent = "—";
  }

  // Turns
  document.getElementById("route-turns").textContent =
    info.turns_count ?? info.steps_count ?? "—";

  // Road summary
  document.getElementById("route-summary").textContent =
    info.summary ? `Via ${info.summary}` : "Route loaded";

  document.getElementById("route-details").classList.add("show");
}

function hideRouteDetails() {
  document.getElementById("route-details").classList.remove("show");
}

// ── Loading State ──────────────────────────────────────────────────────────
function setLoading(active) {
  const btn     = document.getElementById("find-route-btn");
  const spinner = document.getElementById("spinner");
  spinner.classList.toggle("active", active);
  btn.disabled = active;
  btn.querySelector(".btn-inner").style.opacity = active ? "0" : "1";
}

// ── Toast notification ─────────────────────────────────────────────────────
function showToast(message) {
  // Remove existing toast
  const existing = document.getElementById("guardian-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.id = "guardian-toast";
  toast.textContent = message;
  Object.assign(toast.style, {
    position: "fixed",
    bottom: "2rem",
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(244,63,94,0.15)",
    backdropFilter: "blur(20px)",
    border: "1px solid rgba(244,63,94,0.3)",
    color: "#f43f5e",
    padding: "0.75rem 1.5rem",
    borderRadius: "999px",
    fontSize: "0.85rem",
    fontWeight: "500",
    zIndex: "9999",
    animation: "slide-up 0.3s ease",
    whiteSpace: "nowrap",
    maxWidth: "90vw",
    overflow: "hidden",
    textOverflow: "ellipsis",
  });
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

// ── Dark Map Styles ────────────────────────────────────────────────────────
function darkMapStyles() {
  return [
    { elementType: "geometry",            stylers: [{ color: "#0a0d14" }] },
    { elementType: "labels.text.fill",    stylers: [{ color: "#64748b" }] },
    { elementType: "labels.text.stroke",  stylers: [{ color: "#06080f" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
    { featureType: "road",                elementType: "geometry",            stylers: [{ color: "#1e2433" }] },
    { featureType: "road.arterial",       elementType: "geometry",            stylers: [{ color: "#263047" }] },
    { featureType: "road.highway",        elementType: "geometry",            stylers: [{ color: "#2d3a5a" }] },
    { featureType: "road.highway",        elementType: "geometry.stroke",     stylers: [{ color: "#1a2340" }] },
    { featureType: "road.highway",        elementType: "labels.text.fill",    stylers: [{ color: "#94a3b8" }] },
    { featureType: "transit",             elementType: "geometry",            stylers: [{ color: "#12151e" }] },
    { featureType: "water",               elementType: "geometry",            stylers: [{ color: "#0c1220" }] },
    { featureType: "water",               elementType: "labels.text.fill",    stylers: [{ color: "#253c5b" }] },
    { featureType: "poi",                                                      stylers: [{ visibility: "off" }] },
    { featureType: "poi.park",            elementType: "geometry",            stylers: [{ color: "#0d1a12" }] },
  ];
}
