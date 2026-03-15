export interface AetnaOffice {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  region: string;
  lat: number;
  lng: number;
  phone?: string;
  type: 'headquarters' | 'regional' | 'satellite';
}

export interface OfficeResult {
  office: AetnaOffice;
  distanceMi: number;
  driveMins: number;
}

export const AETNA_OFFICES: AetnaOffice[] = [
  { id: 'aetna-1',  name: 'Aetna National HQ',           address: '151 Farmington Ave',     city: 'Hartford',      state: 'CT', zip: '06156', region: 'Northeast',    lat: 41.7658, lng: -72.6734, phone: '(860) 273-0123', type: 'headquarters' },
  { id: 'aetna-2',  name: 'CVS Health – Woonsocket',      address: '1 CVS Dr',               city: 'Woonsocket',    state: 'RI', zip: '02895', region: 'Northeast',    lat: 42.0029, lng: -71.5145, phone: '(401) 765-1500', type: 'headquarters' },
  { id: 'aetna-3',  name: 'Aetna New York',               address: '100 Park Ave',           city: 'New York',      state: 'NY', zip: '10017', region: 'Northeast',    lat: 40.7512, lng: -73.9781, phone: '(212) 457-0100', type: 'regional' },
  { id: 'aetna-4',  name: 'CVS Health Philadelphia',      address: '1901 Market St',         city: 'Philadelphia',  state: 'PA', zip: '19103', region: 'Mid-Atlantic', lat: 39.9526, lng: -75.1652, phone: '(215) 241-3000', type: 'regional' },
  { id: 'aetna-5',  name: 'Aetna Washington DC',          address: '1 Massachusetts Ave NW', city: 'Washington',    state: 'DC', zip: '20001', region: 'Mid-Atlantic', lat: 38.9022, lng: -77.0071, phone: '(202) 756-2700', type: 'regional' },
  { id: 'aetna-6',  name: 'Aetna Atlanta',                address: '2727 Paces Ferry Rd SE', city: 'Atlanta',       state: 'GA', zip: '30339', region: 'Southeast',    lat: 33.8651, lng: -84.4699, phone: '(770) 346-5500', type: 'regional' },
  { id: 'aetna-7',  name: 'Aetna Jacksonville',           address: '4800 Deerwood Campus',   city: 'Jacksonville',  state: 'FL', zip: '32246', region: 'Southeast',    lat: 30.2295, lng: -81.5542, type: 'satellite' },
  { id: 'aetna-8',  name: 'Aetna Nashville',              address: '3322 West End Ave',      city: 'Nashville',     state: 'TN', zip: '37203', region: 'Southeast',    lat: 36.1487, lng: -86.8125, type: 'satellite' },
  { id: 'aetna-9',  name: 'Aetna Chicago',                address: '233 S Wacker Dr',        city: 'Chicago',       state: 'IL', zip: '60606', region: 'Midwest',      lat: 41.8781, lng: -87.6298, phone: '(312) 928-3000', type: 'regional' },
  { id: 'aetna-10', name: 'Aetna Columbus',               address: '100 E Broad St',         city: 'Columbus',      state: 'OH', zip: '43215', region: 'Midwest',      lat: 39.9612, lng: -83.0007, type: 'satellite' },
  { id: 'aetna-11', name: 'CVS Health Scottsdale',        address: '9501 E Shea Blvd',       city: 'Scottsdale',    state: 'AZ', zip: '85260', region: 'Southwest',    lat: 33.5826, lng: -111.8753, phone: '(480) 391-3000', type: 'regional' },
  { id: 'aetna-12', name: 'Aetna Irving (Dallas)',        address: '6300 Legacy Dr',         city: 'Irving',        state: 'TX', zip: '75063', region: 'Southwest',    lat: 32.9141, lng: -96.9582, phone: '(972) 813-6000', type: 'regional' },
  { id: 'aetna-13', name: 'Aetna Houston',                address: '2 Houston Center',       city: 'Houston',       state: 'TX', zip: '77010', region: 'Southwest',    lat: 29.7544, lng: -95.3620, type: 'satellite' },
  { id: 'aetna-14', name: 'Aetna San Francisco',          address: '1 Market St',            city: 'San Francisco', state: 'CA', zip: '94105', region: 'West Coast',    lat: 37.7897, lng: -122.3972, phone: '(415) 547-6000', type: 'regional' },
  { id: 'aetna-15', name: 'Aetna Los Angeles',            address: '333 S Grand Ave',        city: 'Los Angeles',   state: 'CA', zip: '90071', region: 'West Coast',    lat: 34.0522, lng: -118.2437, phone: '(213) 553-4000', type: 'regional' },
  { id: 'aetna-16', name: 'Aetna Seattle',                address: '1201 Third Ave',         city: 'Seattle',       state: 'WA', zip: '98101', region: 'West Coast',    lat: 47.6062, lng: -122.3321, type: 'satellite' },
];

const ZIP_PREFIX_REGION: Record<string, string> = {
  '0': 'Northeast', '1': 'Northeast', '2': 'Mid-Atlantic', '3': 'Southeast', '4': 'Southeast',
  '5': 'Midwest', '6': 'Midwest', '7': 'Southwest', '8': 'West Coast', '9': 'West Coast',
};

const ZIP_COORDS: Record<string, { lat: number; lng: number }> = {
  '06156': { lat: 41.7658, lng: -72.6734 }, '02895': { lat: 42.0029, lng: -71.5145 },
  '10017': { lat: 40.7512, lng: -73.9781 }, '19103': { lat: 39.9526, lng: -75.1652 },
  '20001': { lat: 38.9072, lng: -77.0369 }, '30339': { lat: 33.8651, lng: -84.4699 },
  '32246': { lat: 30.2295, lng: -81.5542 }, '37203': { lat: 36.1487, lng: -86.8125 },
  '60606': { lat: 41.8781, lng: -87.6298 }, '43215': { lat: 39.9612, lng: -83.0007 },
  '85260': { lat: 33.5826, lng: -111.8753 }, '75063': { lat: 32.9141, lng: -96.9582 },
  '77010': { lat: 29.7544, lng: -95.3620 }, '94105': { lat: 37.7897, lng: -122.3972 },
  '90071': { lat: 34.0522, lng: -118.2437 }, '98101': { lat: 47.6062, lng: -122.3321 },
  '10001': { lat: 40.7506, lng: -73.9971 }, '02108': { lat: 42.3551, lng: -71.0655 },
  '33101': { lat: 25.7617, lng: -80.1918 }, '75201': { lat: 32.7767, lng: -96.7970 },
  '85004': { lat: 33.4484, lng: -112.0740 }, '80202': { lat: 39.7392, lng: -104.9903 },
  '37201': { lat: 36.1627, lng: -86.7816 }, '28202': { lat: 35.2271, lng: -80.8431 },
  '55401': { lat: 44.9778, lng: -93.2650 }, '53202': { lat: 43.0389, lng: -87.9065 },
  '46204': { lat: 39.7684, lng: -86.1581 }, '73102': { lat: 35.4676, lng: -97.5164 },
  '87102': { lat: 35.0844, lng: -106.6504 }, '77002': { lat: 29.7604, lng: -95.3698 },
  '30301': { lat: 33.7490, lng: -84.3880 }, '02101': { lat: 42.3601, lng: -71.0589 },
  '06101': { lat: 41.7637, lng: -72.6851 }, '48201': { lat: 42.3314, lng: -83.0458 },
  '63101': { lat: 38.6270, lng: -90.1994 }, '44101': { lat: 41.4993, lng: -81.6944 },
  '15201': { lat: 40.4406, lng: -79.9959 }, '21201': { lat: 39.2904, lng: -76.6122 },
  '23219': { lat: 37.5407, lng: -77.4360 }, '27601': { lat: 35.7796, lng: -78.6382 },
  '29201': { lat: 34.0007, lng: -81.0348 }, '70112': { lat: 29.9511, lng: -90.0715 },
  '35203': { lat: 33.5207, lng: -86.8025 }, '39201': { lat: 32.2988, lng: -90.1848 },
  '97201': { lat: 45.5051, lng: -122.6750 }, '89101': { lat: 36.1699, lng: -115.1398 },
};

export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** ~45 mph average for drive-time estimate */
function estimateDriveMins(distanceMi: number): number {
  return Math.round(distanceMi / 45 * 60);
}

export function getZipCoords(zip: string): { lat: number; lng: number } | null {
  const cleaned = zip.replace(/\D/g, '').slice(0, 5);
  if (ZIP_COORDS[cleaned]) return ZIP_COORDS[cleaned];

  if (cleaned.length >= 3) {
    const prefix3 = cleaned.slice(0, 3);
    const base = parseInt(prefix3, 10);
    const prefix1 = cleaned[0];
    const region = ZIP_PREFIX_REGION[prefix1] || 'Midwest';
    const offices = AETNA_OFFICES.filter(o => o.region === region);
    if (offices.length > 0) {
      const o = offices[0];
      const jitter = ((base % 50) - 25) * 0.04;
      return { lat: o.lat + jitter, lng: o.lng + jitter * 1.2 };
    }
  }

  const prefix = cleaned[0] || '0';
  const region = ZIP_PREFIX_REGION[prefix] || 'Midwest';
  const office = AETNA_OFFICES.find(o => o.region === region);
  return office ? { lat: office.lat, lng: office.lng } : null;
}

/** Return all offices ranked by distance, with distance + drive time */
export function getRankedOffices(zip: string, region?: string): OfficeResult[] {
  const coords = getZipCoords(zip);
  if (!coords) return AETNA_OFFICES.map(o => ({ office: o, distanceMi: 0, driveMins: 0 }));

  const candidates = region
    ? AETNA_OFFICES.filter(o => o.region === region)
    : AETNA_OFFICES;

  return candidates
    .map(office => {
      const distanceMi = Math.round(haversine(coords.lat, coords.lng, office.lat, office.lng));
      return { office, distanceMi, driveMins: estimateDriveMins(distanceMi) };
    })
    .sort((a, b) => a.distanceMi - b.distanceMi);
}

export function getClosestOffice(zip: string, region?: string): AetnaOffice | null {
  const ranked = getRankedOffices(zip, region);
  return ranked[0]?.office ?? null;
}

/**
 * Find the optimal office for a group of brokers by computing
 * the geographic centroid of their locations, then ranking all
 * offices by distance from that centroid.
 */
export function getOptimalOfficeForBrokers(
  brokerCoords: { lat: number; lng: number }[],
  region?: string,
): { centroid: { lat: number; lng: number }; ranked: OfficeResult[] } {
  if (brokerCoords.length === 0) {
    return { centroid: { lat: 39.8, lng: -98.5 }, ranked: AETNA_OFFICES.map(o => ({ office: o, distanceMi: 0, driveMins: 0 })) };
  }

  const centroid = {
    lat: brokerCoords.reduce((s, c) => s + c.lat, 0) / brokerCoords.length,
    lng: brokerCoords.reduce((s, c) => s + c.lng, 0) / brokerCoords.length,
  };

  const candidates = region
    ? AETNA_OFFICES.filter(o => o.region === region)
    : AETNA_OFFICES;

  const ranked = candidates
    .map(office => {
      const distanceMi = Math.round(haversine(centroid.lat, centroid.lng, office.lat, office.lng));
      return { office, distanceMi, driveMins: estimateDriveMins(distanceMi) };
    })
    .sort((a, b) => a.distanceMi - b.distanceMi);

  return { centroid, ranked };
}

export function getGoogleMapsUrl(office: AetnaOffice): string {
  const q = encodeURIComponent(`${office.name}, ${office.address}, ${office.city}, ${office.state} ${office.zip}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function getGoogleMapsDirectionsUrl(fromCoords: { lat: number; lng: number }, office: AetnaOffice): string {
  const dest = encodeURIComponent(`${office.address}, ${office.city}, ${office.state} ${office.zip}`);
  return `https://www.google.com/maps/dir/${fromCoords.lat},${fromCoords.lng}/${dest}`;
}

export function getGoogleMapsEmbedUrl(office: AetnaOffice): string {
  return `https://www.google.com/maps?q=${office.lat},${office.lng}&z=14&output=embed`;
}
