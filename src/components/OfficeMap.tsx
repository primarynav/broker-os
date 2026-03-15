import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { AetnaOffice } from '../data/aetnaOffices';

export interface MapMarker {
  lat: number;
  lng: number;
  label: string;
  detail?: string;
  color: string;
  type: 'office' | 'user' | 'broker';
}

interface Props {
  office: AetnaOffice;
  userCoords?: { lat: number; lng: number } | null;
  extraMarkers?: MapMarker[];
  className?: string;
}

function markerIcon(color: string, type: 'office' | 'user' | 'broker') {
  const size = type === 'office' ? 28 : type === 'user' ? 22 : 18;
  const inner = type === 'office'
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="14" height="14" style="margin:auto;display:block;"><path d="M3 21V7l9-4 9 4v14h-7v-5h-4v5H3z"/></svg>`
    : type === 'user'
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="12" height="12" style="margin:auto;display:block;"><circle cx="12" cy="8" r="4"/><path d="M12 14c-4 0-8 2-8 4v2h16v-2c0-2-4-4-8-4z"/></svg>`
    : '';
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background:${color};
      width:${size}px;height:${size}px;
      border-radius:50%;
      border:3px solid white;
      box-shadow:0 2px 8px rgba(0,0,0,0.3);
      display:flex;align-items:center;justify-content:center;
    ">${inner}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export default function OfficeMap({ office, userCoords, extraMarkers = [], className = '' }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const points: L.LatLngExpression[] = [[office.lat, office.lng]];
    if (userCoords) points.push([userCoords.lat, userCoords.lng]);
    extraMarkers.forEach(m => points.push([m.lat, m.lng]));

    const bounds = L.latLngBounds(points as [number, number][]);

    const map = L.map(containerRef.current, { scrollWheelZoom: false }).fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    L.marker([office.lat, office.lng], { icon: markerIcon('#6b21d6', 'office') })
      .addTo(map)
      .bindPopup(`<div style="font-family:Inter,system-ui,sans-serif;"><strong>${office.name}</strong><br/><span style="font-size:12px;color:#6e7590;">${office.address}<br/>${office.city}, ${office.state} ${office.zip}</span></div>`)
      .openPopup();

    if (userCoords) {
      L.marker([userCoords.lat, userCoords.lng], { icon: markerIcon('#0d8a4a', 'user') })
        .addTo(map)
        .bindPopup('<strong>Your Location</strong>');

      const line = L.polyline([[userCoords.lat, userCoords.lng], [office.lat, office.lng]], {
        color: '#6b21d6',
        weight: 2,
        opacity: 0.4,
        dashArray: '6 8',
      });
      line.addTo(map);
    }

    extraMarkers.forEach(m => {
      L.marker([m.lat, m.lng], { icon: markerIcon(m.color, m.type) })
        .addTo(map)
        .bindPopup(`<strong>${m.label}</strong>${m.detail ? `<br/><span style="font-size:12px;color:#6e7590;">${m.detail}</span>` : ''}`);
    });

    mapRef.current = map;
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [office.id, userCoords?.lat, userCoords?.lng, extraMarkers.length]);

  return <div ref={containerRef} className={`${className} rounded-lg overflow-hidden bg-surface-tertiary`} style={{ minHeight: 320 }} />;
}
