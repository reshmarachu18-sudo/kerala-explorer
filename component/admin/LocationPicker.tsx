"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { isValidCoordinatePair } from "@/lib/api/destinations";

function createAdminPinIcon(): L.DivIcon {
  return L.divIcon({
    className: "kera-admin-pin-wrapper",
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#14291c;border:3px solid #e8c37e;box-shadow:0 4px 10px rgba(20,41,28,0.4);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

interface LocationPickerProps {
  latitude: number | null;
  longitude: number | null;
  onSelectLocation: (lat: number, lon: number) => void;
}

export default function LocationPicker({
  latitude,
  longitude,
  onSelectLocation,
}: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelectLocation);

  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  const hasValid = isValidCoordinatePair(latitude, longitude);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialCenter: L.LatLngExpression =
      latitude !== null &&
      longitude !== null &&
      isValidCoordinatePair(latitude, longitude)
        ? [latitude, longitude]
        : [10.1632, 76.6413];

    const map = L.map(el, {
      center: initialCenter,
      zoom:
        latitude !== null &&
        longitude !== null &&
        isValidCoordinatePair(latitude, longitude)
          ? 12
          : 7,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(6));
      const lon = Number(e.latlng.lng.toFixed(6));
      onSelectRef.current(lat, lon);
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    resizeObserver.observe(el);

    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize({ pan: false });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // Initialize map once; marker sync effect handles coordinate updates cleanly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasValid || latitude === null || longitude === null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const pos: L.LatLngExpression = [latitude, longitude];
    if (!markerRef.current) {
      const marker = L.marker(pos, {
        draggable: true,
        icon: createAdminPinIcon(),
      }).addTo(map);

      marker.on("dragend", () => {
        const ll = marker.getLatLng();
        onSelectRef.current(
          Number(ll.lat.toFixed(6)),
          Number(ll.lng.toFixed(6))
        );
      });

      markerRef.current = marker;
      map.setView(pos, Math.max(map.getZoom(), 11));
    } else {
      markerRef.current.setLatLng(pos);
      map.panTo(pos, { animate: true });
    }
  }, [hasValid, latitude, longitude]);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive coordinate picker map"
      className="h-[260px] w-full overflow-hidden rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]"
    />
  );
}
