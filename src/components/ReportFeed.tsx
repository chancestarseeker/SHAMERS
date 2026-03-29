import type { Report } from "../types";
import ReportCard from "./ReportCard";

interface ReportFeedProps {
  reports: Report[];
  onFocusReport: (lat: number, lng: number) => void;
}

export default function ReportFeed({ reports, onFocusReport }: ReportFeedProps) {
  return (
    <section className="feed-section">
      <div className="feed-header">
        <h2>🔥 Recent Reports</h2>
        <p className="feed-subtitle">{reports.length} properties reported</p>
      </div>
      {reports.length === 0 ? (
        <div className="feed-empty">
          <p>No reports yet. Zoom into the map, click a commercial parcel, and file the first report.</p>
        </div>
      ) : (
        <div className="feed-grid">
          {reports.map((r) => (
            <ReportCard key={r.id} report={r} onFocus={onFocusReport} />
          ))}
        </div>
      )}
    </section>
  );
}
