import { useEffect, useCallback, useState, useRef } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents, GeoJSON, CircleMarker, Popup } from "react-leaflet";
import L from "leaflet";
import type { Report, ParcelInfo } from "../types";
import { SEVERITY_LABELS } from "../types";

const RICHMOND_CENTER: [number, number] = [37.5407, -77.436];
const PARCELS_QUERY_URL = "https://services1.arcgis.com/k3vhq11XkBNeeOfM/arcgis/rest/services/Parcels/FeatureServer/0/query";

const BASEMAP = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

interface MapViewProps {
  reports: Report[];
  onParcelSelect: (parcel: ParcelInfo) => void;
  focusLocation: [number, number] | null;
}

interface ParcelResult {
  parcel: ParcelInfo;
  geojson: GeoJSON.Feature;
}

const RESIDENTIAL_USES = new Set(["Single Family", "Multi-Family"]);

type QueryResult =
  | { kind: "parcel"; data: ParcelResult }
  | { kind: "residential" }
  | { kind: "empty" };

async function queryParcelAtPoint(lat: number, lng: number): Promise<QueryResult> {
  const buffer = 0.00015;
  const envelope = `${lng - buffer},${lat - buffer},${lng + buffer},${lat + buffer}`;
  const params = new URLSearchParams({
    geometry: envelope,
    geometryType: "esriGeometryEnvelope",
    inSR: "4326",
    outSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "PIN,OwnerName,PropertyClass,PropertyClassID,LandUse,TotalValue,AsrLocationBldgNo,MailAddress,MailCity,MailState,MailZip",
    returnGeometry: "true",
    f: "geojson",
  });

  const res = await fetch(`${PARCELS_QUERY_URL}?${params}`);
  const data = await res.json();
  const features = data.features || [];
  if (features.length === 0) return { kind: "empty" };

  // Prefer non-residential parcel if multiple overlap
  const nonResidential = features.find((f: any) => !RESIDENTIAL_USES.has(f.properties?.LandUse || ""));
  const feature = nonResidential || features[0];
  const attrs = feature.properties;

  if (RESIDENTIAL_USES.has(attrs.LandUse || "")) {
    return { kind: "residential" };
  }

  const street = attrs.MailAddress || attrs.AsrLocationBldgNo || "";
  const city = attrs.MailCity || "Richmond";
  const state = attrs.MailState || "VA";
  const zip = attrs.MailZip || "";
  const address = [street, city, [state, zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");

  return {
    kind: "parcel",
    data: {
      parcel: {
        PIN: attrs.PIN || "",
        OwnerName: attrs.OwnerName || "Unknown",
        PropertyClass: attrs.PropertyClass || "",
        LandUse: attrs.LandUse || "",
        TotalValue: attrs.TotalValue || 0,
        Address: address || "Unknown Address",
        lat,
        lng,
      },
      geojson: feature,
    },
  };
}

function ClickHandler({
  onResult,
  onLoading,
  onResidential,
}: {
  onResult: (result: ParcelResult | null) => void;
  onLoading: (loading: boolean) => void;
  onResidential: () => void;
}) {
  useMapEvents({
    async click(e) {
      const { lat, lng } = e.latlng;
      onLoading(true);
      try {
        const result = await queryParcelAtPoint(lat, lng);
        if (result.kind === "parcel") {
          onResult(result.data);
        } else if (result.kind === "residential") {
          onResult(null);
          onResidential();
        } else {
          onResult(null);
        }
      } catch (err) {
        console.error("[SHAMERS] Parcel query failed:", err);
        onResult(null);
      } finally {
        onLoading(false);
      }
    },
  });
  return null;
}

function HighlightedParcel({ geojson }: { geojson: GeoJSON.Feature | null }) {
  const map = useMap();
  const layerRef = useRef<L.GeoJSON | null>(null);

  useEffect(() => {
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }

    if (geojson) {
      layerRef.current = L.geoJSON(geojson as any, {
        style: {
          color: "#ef4444",
          weight: 3,
          fillColor: "#dc2626",
          fillOpacity: 0.3,
          dashArray: "",
        },
      }).addTo(map);
    }

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [geojson, map]);

  return null;
}

function FocusHandler({ location }: { location: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo(location, 18, { duration: 1 });
    }
  }, [location, map]);
  return null;
}

export default function MapView({ reports, onParcelSelect, focusLocation }: MapViewProps) {
  const [selectedGeojson, setSelectedGeojson] = useState<GeoJSON.Feature | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleResult = useCallback(
    (result: ParcelResult | null) => {
      setToast(null);
      if (result) {
        setSelectedGeojson(result.geojson);
        onParcelSelect(result.parcel);
      } else {
        setSelectedGeojson(null);
      }
    },
    [onParcelSelect],
  );

  const handleResidential = useCallback(() => {
    setSelectedGeojson(null);
    setToast("That's a residential parcel. Please select a commercial, vacant, or institutional property.");
    setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <div className="map-container">
      {loading && <div className="map-loading">Looking up parcel...</div>}
      {toast && <div className="map-toast">{toast}</div>}
      <MapContainer
        center={RICHMOND_CENTER}
        zoom={15}
        style={{ width: "100%", height: "100%" }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
          url={BASEMAP}
          maxZoom={20}
        />
        <ClickHandler onResult={handleResult} onLoading={setLoading} onResidential={handleResidential} />
        <HighlightedParcel geojson={selectedGeojson} />
        <FocusHandler location={focusLocation} />

        {reports.map((r) => (
          <CircleMarker
            key={r.id}
            center={[r.lat, r.lng]}
            radius={8}
            pathOptions={{
              color: SEVERITY_LABELS[r.severity]?.color || "#ef4444",
              fillColor: SEVERITY_LABELS[r.severity]?.color || "#ef4444",
              fillOpacity: 0.7,
              weight: 2,
            }}
          >
            <Popup>
              <div className="map-popup">
                <strong>{r.parcelAddress}</strong>
                <p className="popup-owner">Owner: {r.ownerName}</p>
                <p className="popup-meta">
                  {r.categories.join(", ")}
                  {" — "}
                  <span style={{ color: SEVERITY_LABELS[r.severity]?.color }}>
                    {SEVERITY_LABELS[r.severity]?.label}
                  </span>
                </p>
                <p className="popup-desc">{r.description}</p>
                {r.imageUrls.length > 0 && (
                  <img src={r.imageUrls[0]} alt="Report" className="popup-img" />
                )}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      <div className="map-legend">
        <span className="legend-title">Click anywhere to identify a parcel</span>
        <div className="legend-items">
          <span className="legend-dot" style={{ background: "#dc2626" }}></span> Selected parcel
          <span className="legend-dot" style={{ background: "#f59e0b" }}></span> Minor
          <span className="legend-dot" style={{ background: "#f97316" }}></span> Moderate
          <span className="legend-dot" style={{ background: "#ef4444" }}></span> Severe
        </div>
      </div>
    </div>
  );
}
