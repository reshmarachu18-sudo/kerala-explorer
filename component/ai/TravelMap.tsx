"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import type { AIDestinationMapRef } from "@/lib/api/ai";
import {
  buildGoogleMapsDirectionsUrl,
  isValidCoordinatePair,
  resolveDestinationImageSrc,
} from "@/lib/api/destinations";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createNumberedIcon(order: number, isActive: boolean): L.DivIcon {
  const bg = isActive ? "#000000" : "#ffffff";
  const border = isActive ? "#ffffff" : "#111111";
  const textColor = isActive ? "#ffffff" : "#111111";

  return L.divIcon({
    className: "kera-map-pin-wrapper",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${bg};color:${textColor};border:2px solid ${border};font-size:12px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,0.28);cursor:pointer;">${order}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

interface TravelMapProps {
  destinations: AIDestinationMapRef[];
  activeDestinationId: number | null;
  onSelectDestination?: (dest: AIDestinationMapRef) => void;
  heightClassName?: string;
  enableScrollWheelZoom?: boolean;
}

export default function TravelMap({
  destinations,
  activeDestinationId,
  onSelectDestination,
  heightClassName = "h-[240px]",
  enableScrollWheelZoom = false,
}: TravelMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<number, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelectDestination);

  useEffect(() => {
    onSelectRef.current = onSelectDestination;
  }, [onSelectDestination]);

  const validDestinations = destinations.filter((d) =>
    isValidCoordinatePair(d.latitude, d.longitude)
  );

  // Initialize Leaflet map instance cleanly once on mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [10.1632, 76.6413],
      zoom: 7,
      zoomControl: true,
      scrollWheelZoom: enableScrollWheelZoom,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    const markerMap = markerByIdRef.current;
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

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
      markerMap.clear();
      layerGroup.clearLayers();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [enableScrollWheelZoom]);

  // Sync markers and fit bounds whenever destination list changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerByIdRef.current.clear();

    if (validDestinations.length === 0) return;

    const bounds = L.latLngBounds([]);

    validDestinations.forEach((dest, idx) => {
      const orderNum = dest.order || idx + 1;
      const latLng: L.LatLngExpression = [dest.latitude, dest.longitude];
      bounds.extend(latLng);

      const imgUrl = resolveDestinationImageSrc(dest.image);
      const directionsUrl = buildGoogleMapsDirectionsUrl([dest]);

      const popupHtml = `
        <div style="min-width:185px;max-width:215px;font-family:Inter,system-ui,sans-serif;color:#111111;">
          <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(dest.name)}" style="width:100%;height:84px;object-fit:cover;border-radius:8px;margin-bottom:8px;background:#F5F5F5;" />
          <div style="font-size:11px;font-weight:600;color:#737373;margin-bottom:2px;">
            Stop ${orderNum}${dest.district ? ` · ${escapeHtml(dest.district)}` : ""}
          </div>
          <div style="font-size:14px;font-weight:600;color:#111111;margin-bottom:6px;">
            ${escapeHtml(dest.name)}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <a href="/destination/${encodeURIComponent(dest.slug)}" style="display:inline-block;padding:5px 10px;border-radius:9999px;background:#000000;color:#ffffff;font-size:11px;font-weight:500;text-decoration:none;">View</a>
            ${
              directionsUrl
                ? `<a href="${escapeHtml(directionsUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:5px 10px;border-radius:9999px;border:1px solid #E5E5E5;background:#ffffff;color:#111111;font-size:11px;font-weight:500;text-decoration:none;">Directions</a>`
                : ""
            }
          </div>
        </div>
      `;

      const marker = L.marker(latLng, {
        icon: createNumberedIcon(orderNum, dest.id === activeDestinationId),
        title: `${orderNum}. ${dest.name}`,
      });

      marker.bindPopup(popupHtml, { maxWidth: 230 });
      marker.on("click", () => {
        onSelectRef.current?.(dest);
      });

      marker.addTo(layer);
      markerByIdRef.current.set(dest.id, marker);
    });

    if (validDestinations.length === 1) {
      map.setView(
        [validDestinations[0].latitude, validDestinations[0].longitude],
        11
      );
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    }

    map.invalidateSize({ pan: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(validDestinations)]);

  // Update active marker icon styling without re-fitting bounds unexpectedly
  useEffect(() => {
    validDestinations.forEach((dest, idx) => {
      const marker = markerByIdRef.current.get(dest.id);
      if (!marker) return;
      marker.setIcon(
        createNumberedIcon(dest.order || idx + 1, dest.id === activeDestinationId)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDestinationId]);

  if (validDestinations.length === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive Kerala travel map"
      className={`relative z-0 w-full max-w-full overflow-hidden rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] ${heightClassName}`}
    />
  );
}
