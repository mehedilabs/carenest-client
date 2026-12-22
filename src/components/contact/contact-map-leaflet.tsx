"use client";

import { useEffect, useRef } from "react";
import { divIcon } from "leaflet";
import type { Marker as LeafletMarker } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, ZoomControl } from "react-leaflet";

import "leaflet/dist/leaflet.css";

const BMU_POSITION: [number, number] = [23.739016, 90.3948472];

const careNestMarkerIcon = divIcon({
  className: "carenest-map-marker",
  html: '<span aria-hidden="true" style="display:block;width:22px;height:22px;border:4px solid #fff;border-radius:9999px;background:#0f766e;box-shadow:0 4px 12px rgba(15,118,110,.35)"></span><span style="position:absolute;left:29px;top:-4px;white-space:nowrap;border-radius:9999px;background:#fff;padding:5px 10px;color:#0f766e;font-size:12px;font-weight:700;box-shadow:0 4px 12px rgba(15,118,110,.18)">CareNest</span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export function ContactMapLeaflet() {
  const markerRef = useRef<LeafletMarker | null>(null);

  useEffect(() => {
    markerRef.current?.openPopup();
  }, []);

  return (
    <div className="h-72 w-full overflow-hidden rounded-2xl border border-border sm:h-80">
      <MapContainer
        center={BMU_POSITION}
        zoom={17}
        minZoom={12}
        maxZoom={19}
        zoomControl={false}
        scrollWheelZoom
        dragging
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomControl position="topright" />
        <Marker
          ref={markerRef}
          position={BMU_POSITION}
          icon={careNestMarkerIcon}
        >
          <Popup>
            <div className="space-y-1">
              <p className="font-semibold text-primary">CareNest</p>
              <p className="text-sm">Shahbag, Dhaka, Bangladesh</p>
              <p className="text-xs text-muted-foreground">
                Reference location — not CareNest&apos;s actual office.
              </p>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
