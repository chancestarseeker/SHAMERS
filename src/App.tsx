import { useState, useEffect, useCallback } from "react";
import Header from "./components/Header";
import MapView from "./components/MapView";
import ReportForm from "./components/ReportForm";
import ReportFeed from "./components/ReportFeed";
import { listReports } from "./lib/firestore";
import type { Report, ParcelInfo } from "./types";

export default function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedParcel, setSelectedParcel] = useState<ParcelInfo | null>(null);
  const [focusLocation, setFocusLocation] = useState<[number, number] | null>(null);

  const fetchReports = useCallback(async () => {
    try {
      const data = await listReports();
      setReports(data);
    } catch (err) {
      console.error("Failed to load reports:", err);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleParcelSelect = useCallback((parcel: ParcelInfo) => {
    setSelectedParcel(parcel);
  }, []);

  const handleReportSubmitted = () => {
    setSelectedParcel(null);
    fetchReports();
  };

  const handleFocusReport = (lat: number, lng: number) => {
    setFocusLocation([lat, lng]);
  };

  return (
    <div className="app">
      <Header />
      <main className="main">
        <div className="map-and-panel">
          <MapView
            reports={reports}
            onParcelSelect={handleParcelSelect}
            focusLocation={focusLocation}
          />
          {selectedParcel && (
            <ReportForm
              parcel={selectedParcel}
              onClose={() => setSelectedParcel(null)}
              onSubmitted={handleReportSubmitted}
            />
          )}
        </div>
        <ReportFeed reports={reports} onFocusReport={handleFocusReport} />
      </main>
    </div>
  );
}
