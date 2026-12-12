/**
 * Location utilities for getting current location and reverse geocoding
 */

export interface LocationData {
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface GoogleAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

/**
 * Get current location using browser's Geolocation API
 */
export const getCurrentPosition = (): Promise<GeolocationPosition> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  });
};

/**
 * Reverse geocode coordinates using Google Maps Geocoding API
 */
export const reverseGeocode = async (
  latitude: number,
  longitude: number,
  apiKey?: string
): Promise<LocationData> => {
  // No key configured (VITE_GOOGLE_MAPS_API_KEY unset in the environment) -
  // fail fast with a clear message instead of calling Google with a bad key.
  if (!apiKey) {
    throw new Error('Google Maps API key is not configured');
  }

  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;

  const response = await fetch(url);
  const data = await response.json();

  if (data.status !== 'OK' || !data.results || data.results.length === 0) {
    throw new Error('Unable to get address from location');
  }

  const result = data.results[0];
  const addressComponents: GoogleAddressComponent[] = result.address_components;

  // Extract address components
  let streetNumber = '';
  let route = '';
  let locality = '';
  let administrativeArea = '';
  let postalCode = '';
  let country = 'India';

  addressComponents.forEach((component) => {
    const types = component.types;

    if (types.includes('street_number')) {
      streetNumber = component.long_name;
    } else if (types.includes('route')) {
      route = component.long_name;
    } else if (types.includes('locality')) {
      locality = component.long_name;
    } else if (types.includes('administrative_area_level_1')) {
      administrativeArea = component.long_name;
    } else if (types.includes('postal_code')) {
      postalCode = component.long_name;
    } else if (types.includes('country')) {
      country = component.long_name;
    }
  });

  const streetAddress =
    [streetNumber, route].filter(Boolean).join(' ') || result.formatted_address.split(',')[0];

  return {
    streetAddress,
    city: locality,
    state: administrativeArea,
    zipCode: postalCode,
    country,
    latitude,
    longitude,
  };
};

export interface GeocodedPlace {
  /** Rounded to 6 decimals, the precision the backend stores. */
  latitude: string;
  longitude: string;
  formattedAddress: string;
}

/**
 * Forward geocode a place description ("Madanapalli, Annamayya, Andhra Pradesh, India")
 * to its coordinates with the Google Maps Geocoding API.
 */
export const geocodePlace = async (query: string, apiKey?: string): Promise<GeocodedPlace> => {
  if (!apiKey) {
    throw new Error('Google Maps API key is not configured');
  }
  const params = new URLSearchParams({ address: query, region: 'in', key: apiKey });
  const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`);
  const data = await response.json();
  if (data.status !== 'OK' || !data.results?.length) {
    throw new Error(`Google could not find "${query}"`);
  }
  const [result] = data.results;
  const { lat, lng } = result.geometry.location;
  return {
    latitude: Number(lat).toFixed(6),
    longitude: Number(lng).toFixed(6),
    formattedAddress: result.formatted_address,
  };
};

/**
 * Picker options, keeping a saved value that is not in the bundled list (older
 * free-text records such as "Bengaluru") so editing never silently blanks it.
 */
export const toPickerOptions = (choices: readonly string[], current = '') =>
  (current && !choices.includes(current) ? [current, ...choices] : choices).map((choice) => ({
    value: choice,
    label: choice,
  }));

/** Google's spelling only fills a picker if it matches an option exactly. */
export const matchPickerOption = (choices: readonly string[], value: string) =>
  choices.find((choice) => choice.toLowerCase() === value.trim().toLowerCase()) ?? '';

/**
 * Get current location and reverse geocode it
 */
export const getCurrentLocationAddress = async (apiKey?: string): Promise<LocationData> => {
  try {
    const position = await getCurrentPosition();
    const { latitude, longitude } = position.coords;

    const locationData = await reverseGeocode(latitude, longitude, apiKey);
    return locationData;
  } catch (error) {
    // GeolocationPositionError is not available as a constructor for instanceof checks
    // Check for the code property instead
    if (error && typeof error === 'object' && 'code' in error) {
      const geoError = error as GeolocationPositionError;
      switch (geoError.code) {
        case 1: // PERMISSION_DENIED
          throw new Error(
            'Location permission denied. Please enable location access in your browser settings.',
            { cause: error }
          );
        case 2: // POSITION_UNAVAILABLE
          throw new Error('Location information unavailable. Please try again.', { cause: error });
        case 3: // TIMEOUT
          throw new Error('Location request timed out. Please try again.', { cause: error });
      }
    }
    throw error instanceof Error
      ? error
      : new Error('Unable to get your location. Please try again.');
  }
};
