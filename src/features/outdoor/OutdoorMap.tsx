"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";
import { getDemoOutdoorRoute } from "./routeProvider";

type OutdoorMapProps = {
  showRoute: boolean;
  userPosition: {
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null;
  trackingPaused: boolean;
  onMapMoved: () => void;
  onReturnToLocation: () => void;
};

const facilityPosition: [number, number] = [139.7649, 35.67661];

export function OutdoorMap({
  showRoute,
  userPosition,
  trackingPaused,
  onMapMoved,
  onReturnToLocation,
}: OutdoorMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const userMarkerRef = useRef<import("maplibre-gl").Marker | null>(null);
  const showRouteRef = useRef(showRoute);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );

  useEffect(() => {
    showRouteRef.current = showRoute;
  }, [showRoute]);

  useEffect(() => {
    let disposed = false;
    let facilityMarker: import("maplibre-gl").Marker | null = null;

    async function initializeMap() {
      if (!containerRef.current) {
        return;
      }

      try {
        const maplibre = await import("maplibre-gl");
        if (disposed || !containerRef.current) {
          return;
        }

        const style: import("maplibre-gl").StyleSpecification = {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "osm",
              type: "raster",
              source: "osm",
              paint: {
                "raster-saturation": -0.65,
                "raster-contrast": -0.04,
                "raster-brightness-min": 0.14,
                "raster-brightness-max": 0.95,
              },
            },
          ],
        };

        const map = new maplibre.Map({
          container: containerRef.current,
          style,
          center: [139.7638, 35.6757],
          zoom: 16.1,
          attributionControl: false,
          maxZoom: 19,
          minZoom: 14,
        });
        mapRef.current = map;

        map.on("dragstart", onMapMoved);
        map.on("load", () => {
          if (disposed) {
            return;
          }

          const route = getDemoOutdoorRoute();
          map.addSource("mie-route", {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: route.geometry,
            },
          });
          map.addLayer({
            id: "mie-route-outline",
            type: "line",
            source: "mie-route",
            layout: {
              "line-cap": "round",
              "line-join": "round",
              visibility: showRouteRef.current ? "visible" : "none",
            },
            paint: {
              "line-color": "#ffffff",
              "line-width": 10,
              "line-opacity": 0.92,
            },
          });
          map.addLayer({
            id: "mie-route-line",
            type: "line",
            source: "mie-route",
            layout: {
              "line-cap": "round",
              "line-join": "round",
              visibility: showRouteRef.current ? "visible" : "none",
            },
            paint: {
              "line-color": "#e88a16",
              "line-width": 6,
            },
          });

          const markerElement = document.createElement("div");
          markerElement.className = "facility-map-marker";
          markerElement.innerHTML =
            '<span class="facility-map-marker__dot"></span><span class="facility-map-marker__label">東京国際フォーラム<br><strong>ガラス棟</strong></span>';
          facilityMarker = new maplibre.Marker({
            element: markerElement,
            anchor: "bottom",
          })
            .setLngLat(facilityPosition)
            .addTo(map);

          setMapStatus("ready");
        });
        map.on("error", () => {
          if (!disposed) {
            setMapStatus("fallback");
          }
        });
      } catch {
        if (!disposed) {
          setMapStatus("fallback");
        }
      }
    }

    void initializeMap();

    return () => {
      disposed = true;
      facilityMarker?.remove();
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [onMapMoved]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) {
      return;
    }

    const visibility = showRoute ? "visible" : "none";
    if (map.getLayer("mie-route-outline")) {
      map.setLayoutProperty("mie-route-outline", "visibility", visibility);
    }
    if (map.getLayer("mie-route-line")) {
      map.setLayoutProperty("mie-route-line", "visibility", visibility);
    }
  }, [showRoute, mapStatus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPosition) {
      return;
    }

    async function updateMarker() {
      const maplibre = await import("maplibre-gl");
      const element = document.createElement("div");
      element.className = "confirmed-outdoor-marker";
      element.setAttribute("aria-label", "端末から取得した屋外現在地");

      userMarkerRef.current?.remove();
      userMarkerRef.current = new maplibre.Marker({
        element,
        anchor: "center",
      })
        .setLngLat([userPosition.longitude, userPosition.latitude])
        .addTo(map);
    }

    void updateMarker();
  }, [userPosition, mapStatus]);

  return (
    <section className="map-stage" aria-label="屋外2D地図">
      <div className="map-fallback-art" aria-hidden="true">
        <span className="map-block map-block--a" />
        <span className="map-block map-block--b" />
        <span className="map-block map-block--c" />
        <span className="map-road map-road--one" />
        <span className="map-road map-road--two" />
      </div>
      <div ref={containerRef} className="maplibre-host" aria-hidden="true" />
      {mapStatus === "loading" && (
        <div className="map-loading" role="status">
          <span className="map-loading__pulse" />
          地図を準備しています
        </div>
      )}
      {mapStatus === "fallback" && (
        <div className="map-note" role="status">
          軽量地図で表示中
        </div>
      )}
      <div className="map-context-card">
        <span className="map-context-card__eyebrow">目的地の施設</span>
        <strong>東京国際フォーラム</strong>
        <span>ガラス棟</span>
      </div>
      {trackingPaused && userPosition && (
        <button
          className="floating-map-button"
          type="button"
          onClick={onReturnToLocation}
        >
          <LocateFixed size={19} aria-hidden="true" />
          現在地へ戻る
        </button>
      )}
    </section>
  );
}
