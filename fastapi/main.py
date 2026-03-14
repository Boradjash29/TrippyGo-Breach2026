"""
TrippyGo FastAPI Model Server
Run: uvicorn main:app --port 8000 --reload
"""

import json, os, re
import httpx
from pathlib import Path
from typing import Optional
from contextlib import asynccontextmanager

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI

try:
    import faiss
    from sentence_transformers import SentenceTransformer
    VECTOR_SEARCH = True
except ImportError:
    VECTOR_SEARCH = False

OPENROUTER_API_KEY = os.getenv(
    "OPENROUTER_API_KEY",
    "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"
)
MODEL_ID = "google/gemini-2.0-flash-001"
DATA_DIR = Path(__file__).parent / "data"

client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY,
    http_client=httpx.Client()
)

# ── Pydantic models ──────────────────────────────────────────
class ActivityRequest(BaseModel):
    city: str
    budget: Optional[str] = "any"
    available_time: Optional[str] = "full day"
    preferences: Optional[str] = ""

class HotelRequest(BaseModel):
    city: str
    budget: Optional[str] = "any"
    amenities: Optional[list[str]] = []

class FlightRequest(BaseModel):
    departure_city: str
    destination_city: str
    budget: Optional[str] = "any"

class TrainRequest(BaseModel):
    departure_city: str
    destination_city: str
    budget: Optional[str] = "any"

class ItineraryRequest(BaseModel):
    source: Optional[str] = ""
    destination: str
    days: Optional[int] = 5
    budget: Optional[str] = "moderate"
    preferences: Optional[str] = ""
    pinned: Optional[dict] = None

class RefineRequest(BaseModel):
    current_itinerary: dict
    instruction: str
    trip_id: Optional[str] = None

# ── Global state ─────────────────────────────────────────────
state: dict = {}

def load_json(filename):
    path = DATA_DIR / filename
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"Could not load {filename}: {e}")
        return {}

def build_index(docs):
    if not VECTOR_SEARCH or not docs:
        return None
    vecs = state["embed"].encode(docs, convert_to_numpy=True, show_progress_bar=False)
    idx = faiss.IndexFlatL2(vecs.shape[1])
    idx.add(vecs.astype("float32"))
    return idx

def vsearch(index, query, meta, k=8):
    if index is None or not VECTOR_SEARCH:
        return meta[:k]
    q = state["embed"].encode([query], convert_to_numpy=True)
    _, I = index.search(q.astype("float32"), k)
    return [meta[i] for i in I[0] if i < len(meta)]

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Starting TrippyGo FastAPI...")
    if VECTOR_SEARCH:
        state["embed"] = SentenceTransformer("all-MiniLM-L6-v2")
        print("Vector search enabled")
    else:
        state["embed"] = None
        print("Keyword search fallback (FAISS not installed)")

    # Activities
    act_raw = load_json("Activity.json")
    act_meta, act_docs = [], []
    for city, acts in (act_raw.items() if isinstance(act_raw, dict) else []):
        for a in acts:
            act_meta.append({"city": city, **a})
            act_docs.append(f"City:{city} Activity:{a.get('activity','')} Desc:{a.get('description','')} Price:{a.get('price',0)} Rating:{a.get('rating',0)}")
    state["act_meta"] = act_meta
    state["act_idx"] = build_index(act_docs)

    # Hotels
    hotel_raw = load_json("Hotel.json")
    hotel_meta, hotel_docs = [], []
    for city, hotels in (hotel_raw.items() if isinstance(hotel_raw, dict) else []):
        for h in hotels:
            hotel_meta.append({"city": city, **h})
            hotel_docs.append(f"City:{city} Hotel:{h.get('hotel_name','')} Price:{h.get('price_per_night',0)} Rating:{h.get('rating',0)} Amenities:{','.join(h.get('amenities',[]))}")
    state["hotel_meta"] = hotel_meta
    state["hotel_idx"] = build_index(hotel_docs)

    # Flights
    flight_raw = load_json("Flight.json")
    flight_docs = [f"From:{f.get('departure_cty','')} To:{f.get('destination_city','')} Airline:{f.get('airline','')} Price:{f.get('price',0)}" for f in flight_raw]
    state["flight_data"] = flight_raw
    state["flight_idx"] = build_index(flight_docs)

    # Trains
    train_raw = load_json("Train.json")
    train_docs = [f"From:{t.get('departure_city','')} To:{t.get('destination_city','')} Train:{t.get('train_name','')} Price:{t.get('price',0)}" for t in train_raw]
    state["train_data"] = train_raw
    state["train_idx"] = build_index(train_docs)

    print(f"Ready: {len(act_meta)} activities, {len(hotel_meta)} hotels, {len(flight_raw)} flights, {len(train_raw)} trains")
    yield

app = FastAPI(title="TrippyGo Model API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ── Helpers ──────────────────────────────────────────────────
def call_ai(prompt):
    r = client.chat.completions.create(
        model=MODEL_ID,
        messages=[
            {"role": "system", "content": "You are an expert travel planner. Return ONLY valid JSON when asked. No markdown."},
            {"role": "user", "content": prompt}
        ],
        temperature=0.4
    )
    return r.choices[0].message.content

def parse_json(text):
    text = re.sub(r"```json|```", "", text).strip()
    try:
        return json.loads(text)
    except:
        for pat in [r"(\[.*\])", r"(\{.*\})"]:
            m = re.search(pat, text, re.DOTALL)
            if m:
                try:
                    return json.loads(m.group(1))
                except:
                    continue
    return None

def kw_acts(city, k=8):
    r = [a for a in state["act_meta"] if a.get("city","").lower() == city.lower()]
    return (r or state["act_meta"])[:k]

def kw_hotels(city, k=6):
    r = [h for h in state["hotel_meta"] if h.get("city","").lower() == city.lower()]
    return (r or state["hotel_meta"])[:k]

def kw_flights(dep, dst, k=8):
    r = [f for f in state["flight_data"] if dep.lower() in f.get("departure_cty","").lower() or dst.lower() in f.get("destination_city","").lower()]
    r.sort(key=lambda x: x.get("price", 9999))
    return (r or state["flight_data"])[:k]

def kw_trains(dep, dst, k=8):
    r = [t for t in state["train_data"] if dep.lower() in t.get("departure_city","").lower() or dst.lower() in t.get("destination_city","").lower()]
    r.sort(key=lambda x: x.get("price", 9999))
    return (r or state["train_data"])[:k]

# ── Endpoints ────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "vector_search": VECTOR_SEARCH, "data": {"activities": len(state.get("act_meta",[])), "hotels": len(state.get("hotel_meta",[])), "flights": len(state.get("flight_data",[])), "trains": len(state.get("train_data",[]))}}

@app.post("/activities")
def recommend_activities(req: ActivityRequest):
    pool = vsearch(state.get("act_idx"), f"{req.city} activities {req.preferences}", state["act_meta"], 10) if VECTOR_SEARCH else kw_acts(req.city, 10)
    if not pool:
        raise HTTPException(404, f"No activities found for {req.city}")
    ctx = "\n".join(f"Activity:{a['activity']}\nCity:{a['city']}\nDescription:{a.get('description','')}\nTime:{a.get('time_hr','')}hr\nPrice:Rs{a.get('price',0)}\nRating:{a.get('rating',0)}" for a in pool)
    prompt = f"""You are a travel activity recommendation expert.
User visiting: {req.city}
Budget: {req.budget}
Available time: {req.available_time}
Preferences: {req.preferences or 'any'}

Available activities:
{ctx}

Select the best 4 activities. Return ONLY a JSON array:
[{{"activity":"","city":"","description":"","time_hr":0,"price":0,"rating":0,"instaScore":85,"reason":""}}]"""
    result = parse_json(call_ai(prompt))
    if isinstance(result, list):
        return result
    pool.sort(key=lambda x: x.get("rating",0), reverse=True)
    return pool[:4]

@app.post("/hotels")
def recommend_hotels(req: HotelRequest):
    pool = vsearch(state.get("hotel_idx"), f"{req.city} hotel {' '.join(req.amenities)}", state["hotel_meta"], 8) if VECTOR_SEARCH else kw_hotels(req.city, 8)
    if not pool:
        raise HTTPException(404, f"No hotels found for {req.city}")
    ctx = "\n".join(f"Hotel:{h['hotel_name']}\nCity:{h['city']}\nPrice:Rs{h.get('price_per_night',0)}/night\nRating:{h.get('rating',0)}\nAmenities:{', '.join(h.get('amenities',[]))}" for h in pool)
    prompt = f"""You are a hotel recommendation expert.
User wants hotel in: {req.city}
Budget per night: {req.budget}
Desired amenities: {', '.join(req.amenities) or 'any'}

Available hotels:
{ctx}

Select the best 3 hotels. Return ONLY a JSON array:
[{{"hotel_name":"","city":"","price_per_night":0,"rating":0,"amenities":[],"description":"","reason":""}}]"""
    result = parse_json(call_ai(prompt))
    if isinstance(result, list):
        return result
    pool.sort(key=lambda x: x.get("rating",0), reverse=True)
    return pool[:3]

@app.post("/flights")
def recommend_flights(req: FlightRequest):
    pool = vsearch(state.get("flight_idx"), f"flight from {req.departure_city} to {req.destination_city}", state["flight_data"], 10) if VECTOR_SEARCH else kw_flights(req.departure_city, req.destination_city, 10)
    if not pool:
        raise HTTPException(404, "No flights found for this route")
    ctx = "\n".join(f"Flight:{f.get('flight_number','')} Airline:{f.get('airline','')}\nFrom:{f.get('departure_cty','')} To:{f.get('destination_city','')}\nPrice:Rs{f.get('price',0)} Duration:{f.get('duration_hours',0)}hr" for f in pool)
    prompt = f"""You are a flight recommendation expert.
User wants: Flight from {req.departure_city} to {req.destination_city}
Budget: {req.budget}

Available flights:
{ctx}

Select top 3. Prefer cheaper and shorter. Return ONLY a JSON array:
[{{"flight_number":"","airline":"","departure_cty":"","destination_city":"","price":0,"duration_hours":0,"reason":""}}]"""
    result = parse_json(call_ai(prompt))
    if isinstance(result, list):
        return result
    pool.sort(key=lambda x: x.get("price",9999))
    return pool[:3]

@app.post("/trains")
def recommend_trains(req: TrainRequest):
    pool = vsearch(state.get("train_idx"), f"train from {req.departure_city} to {req.destination_city}", state["train_data"], 10) if VECTOR_SEARCH else kw_trains(req.departure_city, req.destination_city, 10)
    if not pool:
        raise HTTPException(404, "No trains found for this route")
    ctx = "\n".join(f"Train:{t.get('train_name','')} No:{t.get('train_no','')}\nFrom:{t.get('departure_city','')} To:{t.get('destination_city','')}\nPrice:Rs{t.get('price',0)} Duration:{t.get('duration_hours',0)}hr" for t in pool)
    prompt = f"""You are a train recommendation expert.
User wants: Train from {req.departure_city} to {req.destination_city}
Budget: {req.budget}

Available trains:
{ctx}

Select best 3. Return ONLY a JSON array:
[{{"train_no":"","train_name":"","departure_city":"","destination_city":"","price":0,"duration_hours":0,"reason":""}}]"""
    result = parse_json(call_ai(prompt))
    if isinstance(result, list):
        return result
    pool.sort(key=lambda x: x.get("price",9999))
    return pool[:3]

@app.post("/itinerary")
def generate_itinerary(req: ItineraryRequest):
    if not req.destination:
        raise HTTPException(400, "destination is required")
    acts  = vsearch(state.get("act_idx"),    f"{req.destination} activities",                 state["act_meta"],   8) if VECTOR_SEARCH else kw_acts(req.destination, 8)
    htls  = vsearch(state.get("hotel_idx"),  f"{req.destination} hotel",                      state["hotel_meta"], 4) if VECTOR_SEARCH else kw_hotels(req.destination, 4)
    flts  = vsearch(state.get("flight_idx"), f"flight from {req.source} to {req.destination}",state["flight_data"],4) if (VECTOR_SEARCH and req.source) else (kw_flights(req.source, req.destination, 4) if req.source else [])
    trns  = vsearch(state.get("train_idx"),  f"train from {req.source} to {req.destination}", state["train_data"], 4) if (VECTOR_SEARCH and req.source) else (kw_trains(req.source, req.destination, 4) if req.source else [])

    prompt = f"""You are a professional travel planner building itineraries for TrippyGo.

Create a complete {req.days}-day trip itinerary from "{req.source or 'origin'}" to "{req.destination}".
Budget level: {req.budget}
User preferences: {req.preferences or 'none'}

PIVOTAL: The user has explicitly selected (pinned) these specific items. You MUST include these in the itinerary:
Pinned Items: {json.dumps(req.pinned, indent=2) if req.pinned else 'None'}

Available Pool (for remaining slots):
Activities: {json.dumps(acts, indent=2)}
Hotels: {json.dumps(htls, indent=2)}
Flights: {json.dumps(flts, indent=2)}
Trains: {json.dumps(trns, indent=2)}

Rules:
- You MUST prioritize all Pinned Items if provided.
- Day 1 MUST include a transport item (flight or train) if source city is provided.
- Day 1 MUST include a hotel check-in item.
- Every day must have 2-3 activity items with realistic time slots.
- instaScore must be integer 0-100.
- price must be a realistic number.

Return ONLY this exact JSON (no markdown):
{{"title":"Trip to {req.destination}","destination":"{req.destination}","source":"{req.source}","totalDays":{req.days},"estimatedBudget":0,"days":[{{"dayNumber":1,"theme":"Arrival & First Impressions","items":[{{"type":"flight","name":"Flight name","startTime":"08:00","endTime":"12:00","price":2500,"location":"Airport","notes":"","instaScore":null}},{{"type":"hotel","name":"Hotel name","startTime":"14:00","endTime":"23:59","price":5000,"location":"City centre","notes":"","instaScore":null}},{{"type":"activity","name":"Activity name","startTime":"15:00","endTime":"17:00","price":500,"location":"Location","notes":"Brief description","instaScore":85}}]}}]}}"""

    result = parse_json(call_ai(prompt))
    if not result or not isinstance(result, dict) or "days" not in result:
        raise HTTPException(500, "AI failed to generate a valid itinerary. Try again.")
    return result

@app.post("/refine")
def refine_itinerary(req: RefineRequest):
    if not req.instruction:
        raise HTTPException(400, "instruction is required")
    prompt = f"""You are a travel planner refining an existing itinerary for TrippyGo.

Current itinerary:
{json.dumps(req.current_itinerary, indent=2)}

User instruction: "{req.instruction}"

Apply the requested changes. Keep the same JSON structure. Only modify what the user asked.
Return ONLY the complete updated itinerary JSON. No markdown. No explanation."""
    result = parse_json(call_ai(prompt))
    if not result or not isinstance(result, dict):
        raise HTTPException(500, "AI failed to refine itinerary. Try again.")
    return result
