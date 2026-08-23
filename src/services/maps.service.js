import { env } from '../config/env.js';

const BASE = 'https://maps.googleapis.com/maps/api';

// Deterministic offline estimate used when no key is set OR the API call fails.
function estimate(origin, destination) {
  
  const km = Math.max(5, (origin.length + destination.length) % 180 + 20);
  return { distanceKm: km, durationText: `${Math.round(km / 40 * 60)} mins`, mocked: true };
}

// Distance Matrix — returns { distanceKm, durationText }.
// IMPORTANT: never throws. If Google errors (API not enabled, key restricted,
// billing off), we log the reason and fall back so the car list still loads.
export async function getDistance(origin, destination) {
  // Convert "My location (12.8809, 77.6015)" to "12.8809,77.6015"
  const normalizeLocation = (location) => {
    if (!location) return '';

    const match = location.match(/\((-?\d+\.?\d*),\s*(-?\d+\.?\d*)\)/);

    if (match) {
      return `${match[1]},${match[2]}`;
    }

    return location;
  };

  const cleanOrigin = normalizeLocation(origin).replace(/\|/g, ' ');
  const cleanDestination = normalizeLocation(destination).replace(/\|/g, ' ');

  console.log('Origin:', cleanOrigin);
  console.log('Destination:', cleanDestination);

  if (!env.GOOGLE_MAPS_API_KEY) {
    return estimate(cleanOrigin, cleanDestination);
  }

  try {
    const url =
      `${BASE}/distancematrix/json?origins=${encodeURIComponent(cleanOrigin)}` +
      `&destinations=${encodeURIComponent(cleanDestination)}` +
      `&key=${env.GOOGLE_MAPS_API_KEY}`;

    const res = await fetch(url);
    const data = await res.json();

    console.log(JSON.stringify(data, null, 2));

    if (data.status && data.status !== 'OK') {
      console.warn(
        '[Maps] Distance Matrix status:',
        data.status,
        data.error_message || ''
      );
      return estimate(cleanOrigin, cleanDestination);
    }

    const element = data?.rows?.[0]?.elements?.[0];

    if (!element || element.status !== 'OK') {
      console.warn('[Maps] element status:', element?.status);
      return estimate(cleanOrigin, cleanDestination);
    }

    return {
      distanceKm: Number((element.distance.value / 1000).toFixed(1)),
      durationText: element.duration.text,
      mocked: false,
    };
  } catch (error) {
    console.warn(
      '[Maps] Distance Matrix fetch failed:',
      error.message
    );

    return estimate(cleanOrigin, cleanDestination);
  }
}
// Server-side Places Autocomplete proxy. Also never throws.
export async function placesAutocomplete(input) {
  if (!env.GOOGLE_MAPS_API_KEY) {
    return [{ description: `${input}, Bengaluru, Karnataka`, place_id: 'mock' }];
  }
  try {
    const url = `${BASE}/place/autocomplete/json?input=${encodeURIComponent(input)}&components=country:in&location=12.9716,77.5946&radius=50000&key=${env.GOOGLE_MAPS_API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.status && data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.warn('[Maps] Places status:', data.status, data.error_message || '');
      return [];
    }
    return (data.predictions || []).map(p => ({ description: p.description, place_id: p.place_id }));
  } catch (e) {
    console.warn('[Maps] Places fetch failed:', e.message);
    return [];
  }
}
// Reverse geocode latitude/longitude into a human-readable address.
export async function reverseGeocode(lat, lng) {
  if (!env.GOOGLE_MAPS_API_KEY) {
    return {
      address: `${lat}, ${lng}`,
      lat,
      lng,
    };
  }

  try {
    const url =
      `${BASE}/geocode/json?latlng=${encodeURIComponent(`${lat},${lng}`)}` +
      `&key=${env.GOOGLE_MAPS_API_KEY}`;

    const res = await fetch(url);
    const data = await res.json();

    if (data.status !== 'OK' || !data.results?.length) {
      console.warn(
        '[Maps] Reverse geocode:',
        data.status,
        data.error_message || ''
      );

      return {
        address: `${lat}, ${lng}`,
        lat,
        lng,
      };
    }

    return {
      address: data.results[0].formatted_address,
      lat,
      lng,
    };
  } catch (error) {
    console.warn(
      '[Maps] Reverse geocode failed:',
      error.message
    );

    return {
      address: `${lat}, ${lng}`,
      lat,
      lng,
    };
  }
}