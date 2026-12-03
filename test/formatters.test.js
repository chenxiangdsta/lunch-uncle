import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatForecast,
  formatBusArrivals,
  formatPlaces,
  CT_HUB_2,
  haversineMetres,
} from "../src/tools.js";

test("formatForecast picks the requested area", () => {
  const payload = {
    data: {
      items: [
        {
          valid_period: { text: "12 pm to 2 pm" },
          forecasts: [
            { area: "Geylang", forecast: "Fair" },
            { area: "Kallang", forecast: "Light Rain" },
          ],
        },
      ],
    },
  };

  assert.deepEqual(formatForecast(payload, "Kallang"), {
    area: "Kallang",
    forecast: "Light Rain",
    valid_period: "12 pm to 2 pm",
  });
});

test("formatBusArrivals converts durations to whole minutes", () => {
  const payload = {
    services: [
      {
        no: "13",
        next: { duration_ms: 100_798 },
        subsequent: { duration_ms: 1_210_000 },
      },
      { no: "107M", next: { duration_ms: 30_000 }, subsequent: null },
    ],
  };

  assert.deepEqual(formatBusArrivals(payload, "07371"), {
    stop_code: "07371",
    services: [
      { service: "13", next_min: 2, subsequent_min: 20 },
      { service: "107M", next_min: 1, subsequent_min: null },
    ],
  });
});

test("haversineMetres measures CT Hub 2 to Lavender MRT at under 600 m", () => {
  const ctHub2 = { latitude: 1.3115, longitude: 103.8615 };
  const lavenderMrt = { latitude: 1.3073, longitude: 103.8631 };
  const distance = haversineMetres(ctHub2, lavenderMrt);
  assert.ok(distance > 400 && distance < 550, `got ${distance}`);
});

test("formatPlaces drops places beyond walking distance and sorts by distance", () => {
  const at = (dLat) => ({
    latitude: CT_HUB_2.latitude + dLat,
    longitude: CT_HUB_2.longitude,
  });
  const places = [
    { displayName: { text: "Far" }, location: at(0.02) }, // ~2.2 km
    { displayName: { text: "Mid" }, location: at(0.005) }, // ~555 m
    { displayName: { text: "Near" }, location: at(0.001) }, // ~111 m
    { displayName: { text: "No location" } },
  ];
  const result = formatPlaces(places, CT_HUB_2);
  assert.deepEqual(
    result.map((p) => p.name),
    ["Near", "Mid"],
  );
});

test("formatBusArrivals drops buses that already left", () => {
  const payload = {
    services: [
      { no: "107", next: { duration_ms: -65012 }, subsequent: { duration_ms: 400000 } },
      { no: "13", next: { duration_ms: 365988 } },
    ],
  };
  const { services } = formatBusArrivals(payload, "07371");
  assert.equal(services[0].next_min, null);
  assert.equal(services[0].subsequent_min, 7);
  assert.equal(services[1].next_min, 6);
});
