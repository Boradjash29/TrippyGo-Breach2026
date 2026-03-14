// server/services/modelService.js
// Calls the FastAPI model server (port 8000) from Express (port 5000)

import axios from "axios";

const MODEL_URL = process.env.MODEL_API_URL || "http://localhost:8000";

const modelClient = axios.create({
  baseURL: MODEL_URL,
  timeout: 60000,
  headers: { "Content-Type": "application/json" },
});

export async function checkModelHealth() {
  try {
    const { data } = await modelClient.get("/health");
    console.log("✅ FastAPI model connected:", data.data);
    return data;
  } catch {
    console.warn("⚠️  FastAPI model not reachable at", MODEL_URL);
    console.warn("   Run: cd fastapi && uvicorn main:app --port 8000 --reload");
    return null;
  }
}

export async function getActivities({ city, budget, available_time, preferences }) {
  const { data } = await modelClient.post("/activities", { city, budget: budget || "any", available_time: available_time || "full day", preferences: preferences || "" });
  return data;
}

export async function getHotels({ city, budget, amenities = [] }) {
  const { data } = await modelClient.post("/hotels", { city, budget: budget || "any", amenities });
  return data;
}

export async function getFlights({ departure_city, destination_city, budget }) {
  const { data } = await modelClient.post("/flights", { departure_city, destination_city, budget: budget || "any" });
  return data;
}

export async function getTrains({ departure_city, destination_city, budget }) {
  const { data } = await modelClient.post("/trains", { departure_city, destination_city, budget: budget || "any" });
  return data;
}

export async function generateItinerary({ source, destination, days, budget, preferences, pinned }) {
  const { data } = await modelClient.post("/itinerary", { 
    source: source || "", 
    destination, 
    days: days || 5, 
    budget: budget || "moderate", 
    preferences: preferences || "",
    pinned: pinned || null
  });
  return data;
}

export async function refineItinerary({ current_itinerary, instruction, trip_id }) {
  const { data } = await modelClient.post("/refine", { current_itinerary, instruction, trip_id: trip_id || null });
  return data;
}
