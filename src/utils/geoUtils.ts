/**
 * Geographic utilities for distance calculation and Google Maps navigation.
 * Pure mathematical algorithms (Haversine) - 100% free, zero external API keys needed.
 */

export interface BranchLocation {
  id: string;
  shortLabel: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
  phone: string;
  hours: string;
  googleMapsPlaceUrl: string;
  isFlagship?: boolean;
}

/** 4 Hyderabad Operating Locations */
export const DEFAULT_BRANCHES: BranchLocation[] = [
  {
    id: 'gachibowli-flagship',
    shortLabel: 'Gachibowli',
    name: 'Gachibowli Flagship',
    address: 'Opposite Gachibowli DLF Gate, Cyberabad Phase 2, Gachibowli',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500032',
    lat: 17.4474,
    lng: 78.3582,
    phone: '+91 98765 43210',
    hours: '8:00 AM – 10:30 PM (Daily)',
    googleMapsPlaceUrl: 'https://www.google.com/maps/search/?api=1&query=DLF+Cyber+City+Gachibowli+Hyderabad',
    isFlagship: true
  },
  {
    id: 'jubilee-hills',
    shortLabel: 'Jubilee Hills',
    name: 'Jubilee Hills Heritage',
    address: 'Road No. 36, Near Peddamma Temple Metro, Jubilee Hills',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500033',
    lat: 17.4319,
    lng: 78.4073,
    phone: '+91 98765 43211',
    hours: '11:00 AM – 11:00 PM (Daily)',
    googleMapsPlaceUrl: 'https://www.google.com/maps/search/?api=1&query=Road+No+36+Jubilee+Hills+Hyderabad',
    isFlagship: false
  },
  {
    id: 'hitech-city',
    shortLabel: 'HITECH City',
    name: 'HITECH City Express',
    address: 'Near Cyber Towers, Madhapur, HITECH City',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500081',
    lat: 17.4504,
    lng: 78.3808,
    phone: '+91 98765 43212',
    hours: '9:00 AM – 10:30 PM (Daily)',
    googleMapsPlaceUrl: 'https://www.google.com/maps/search/?api=1&query=Cyber+Towers+Hitec+City+Hyderabad',
    isFlagship: false
  },
  {
    id: 'kondapur',
    shortLabel: 'Kondapur',
    name: 'Kondapur Botanical Kitchen',
    address: 'Botanical Garden Road, Sri Ram Nagar, Kondapur',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500084',
    lat: 17.4602,
    lng: 78.3612,
    phone: '+91 98765 43214',
    hours: '8:30 AM – 10:30 PM (Daily)',
    googleMapsPlaceUrl: 'https://www.google.com/maps/search/?api=1&query=Botanical+Garden+Road+Kondapur+Hyderabad',
    isFlagship: false
  }
];

/**
 * Calculates straight-line distance in kilometers between two geo-coordinates
 * using the Haversine formula.
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // Round to 1 decimal place (e.g. 3.4 km)
}

/**
 * Generates an official, free Google Maps Directions link.
 * When clicked on mobile or desktop, opens Google Maps app or web with turn-by-turn navigation.
 */
export function getGoogleMapsDirectionsUrl(
  destinationLat: number,
  destinationLng: number,
  destinationName?: string
): string {
  const destinationQuery = destinationName
    ? encodeURIComponent(`${destinationName}`)
    : `${destinationLat},${destinationLng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destinationQuery}&destination_place_id=&travelmode=driving`;
}

/**
 * Generates an official, free Google Maps search embed URL for standard iframes.
 * Does not require any API key or billing account.
 */
export function getGoogleMapsEmbedUrl(
  query: string
): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}
