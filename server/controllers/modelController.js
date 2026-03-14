// server/controllers/modelController.js
import { prisma } from "../index.js";
import { getActivities, getHotels, getFlights, getTrains, generateItinerary, refineItinerary } from "../services/modelService.js";

export const recommendActivities = async (req, res) => {
  try {
    const { city, budget, available_time, preferences } = req.query;
    if (!city) return res.status(400).json({ error: "city is required" });
    const data = await getActivities({ city, budget, available_time, preferences });
    return res.status(200).json(data);
  } catch (err) {
    console.error("recommendActivities:", err.message);
    return res.status(502).json({ error: "Model API unavailable. Is uvicorn running on port 8000?", detail: err.message });
  }
};

export const recommendHotels = async (req, res) => {
  try {
    const { city, budget, amenities } = req.query;
    if (!city) return res.status(400).json({ error: "city is required" });
    const amenitiesArr = amenities ? amenities.split(",").map(a => a.trim()) : [];
    const data = await getHotels({ city, budget, amenities: amenitiesArr });
    return res.status(200).json(data);
  } catch (err) {
    console.error("recommendHotels:", err.message);
    return res.status(502).json({ error: "Model API unavailable", detail: err.message });
  }
};

export const recommendFlights = async (req, res) => {
  try {
    const { from, to, budget } = req.query;
    if (!from || !to) return res.status(400).json({ error: "from and to are required" });
    const data = await getFlights({ departure_city: from, destination_city: to, budget });
    return res.status(200).json(data);
  } catch (err) {
    console.error("recommendFlights:", err.message);
    return res.status(502).json({ error: "Model API unavailable", detail: err.message });
  }
};

export const recommendTrains = async (req, res) => {
  try {
    const { from, to, budget } = req.query;
    if (!from || !to) return res.status(400).json({ error: "from and to are required" });
    const data = await getTrains({ departure_city: from, destination_city: to, budget });
    return res.status(200).json(data);
  } catch (err) {
    console.error("recommendTrains:", err.message);
    return res.status(502).json({ error: "Model API unavailable", detail: err.message });
  }
};

export const generateAndSave = async (req, res) => {
  try {
    const { source, destination, days, budget, preferences, pinned } = req.body;
    if (!destination) return res.status(400).json({ error: "destination is required" });

    let itinerary;
    try {
      itinerary = await generateItinerary({ source, destination, days, budget, preferences, pinned });
    } catch (err) {
      return res.status(502).json({ error: "FastAPI model unavailable. Run: uvicorn main:app --port 8000 --reload", detail: err.message });
    }

    const trip = await prisma.trip.create({
      data: {
        userId: req.userId,
        title: itinerary.title || `Trip to ${destination}`,
        destination: itinerary.destination || destination,
        budget: parseFloat(itinerary.estimatedBudget) || 0,
        tripType: "Leisure",
        days: {
          create: (itinerary.days || []).map((day) => ({
            dayNumber: day.dayNumber,
            theme: day.theme || "",
            items: {
              create: (day.items || []).map((item, idx) => ({
                type: item.type || "activity",
                name: item.name || "Unnamed",
                startTime: item.startTime || null,
                endTime: item.endTime || null,
                price: parseFloat(item.price) || 0,
                location: item.location || null,
                notes: item.notes || null,
                instaScore: item.instaScore != null ? parseInt(item.instaScore) : null,
                sortOrder: idx,
              })),
            },
          })),
        },
      },
      include: {
        days: { orderBy: { dayNumber: "asc" }, include: { items: { orderBy: { sortOrder: "asc" } } } },
      },
    });

    return res.status(201).json(trip);
  } catch (err) {
    console.error("generateAndSave:", err);
    return res.status(500).json({ error: "Failed to save trip", detail: err.message });
  }
};

export const refineAndSave = async (req, res) => {
  try {
    const { tripId, instruction } = req.body;
    if (!tripId || !instruction) return res.status(400).json({ error: "tripId and instruction are required" });

    const trip = await prisma.trip.findUnique({
      where: { id: tripId, userId: req.userId },
      include: { days: { orderBy: { dayNumber: "asc" }, include: { items: { orderBy: { sortOrder: "asc" } } } } },
    });
    if (!trip) return res.status(404).json({ error: "Trip not found" });

    let refined;
    try {
      refined = await refineItinerary({ current_itinerary: trip, instruction, trip_id: tripId });
    } catch (err) {
      return res.status(502).json({ error: "FastAPI model unavailable", detail: err.message });
    }

    await prisma.itineraryDay.deleteMany({ where: { tripId } });

    const updatedTrip = await prisma.trip.update({
      where: { id: tripId },
      data: {
        budget: parseFloat(refined.estimatedBudget) || trip.budget,
        days: {
          create: (refined.days || []).map((day) => ({
            dayNumber: day.dayNumber,
            theme: day.theme || "",
            items: {
              create: (day.items || []).map((item, idx) => ({
                type: item.type || "activity",
                name: item.name || "Unnamed",
                startTime: item.startTime || null,
                endTime: item.endTime || null,
                price: parseFloat(item.price) || 0,
                location: item.location || null,
                notes: item.notes || null,
                instaScore: item.instaScore != null ? parseInt(item.instaScore) : null,
                sortOrder: idx,
              })),
            },
          })),
        },
      },
      include: {
        days: { orderBy: { dayNumber: "asc" }, include: { items: { orderBy: { sortOrder: "asc" } } } },
      },
    });

    return res.status(200).json(updatedTrip);
  } catch (err) {
    console.error("refineAndSave:", err);
    return res.status(500).json({ error: "Failed to refine trip", detail: err.message });
  }
};
