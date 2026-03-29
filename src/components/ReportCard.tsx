import type { Report } from "../types";
import { SEVERITY_LABELS } from "../types";

interface ReportCardProps {
  report: Report;
  onFocus: (lat: number, lng: number) => void;
}

export default function ReportCard({ report, onFocus }: ReportCardProps) {
  const sev = SEVERITY_LABELS[report.severity] || SEVERITY_LABELS[2];
  const date = new Date(report.createdAt).toLocaleDateString();

  return (
    <div className="report-card" onClick={() => onFocus(report.lat, report.lng)}>
      {report.imageUrls.length > 0 ? (
        <img src={report.imageUrls[0]} alt="Property" className="report-card-img" />
      ) : (
        <div className="report-card-img-placeholder">
          <span>🏚️</span>
        </div>
      )}
      <div className="report-card-body">
        <h3 className="report-card-address">{report.parcelAddress}</h3>
        <p className="report-card-owner">Owner: {report.ownerName}</p>
        <div className="report-card-meta">
          <span className="badge" style={{ background: sev.color }}>{sev.label}</span>
          {report.categories.map((cat) => (
            <span key={cat} className="badge badge-outline">{cat}</span>
          ))}
        </div>
        <p className="report-card-desc">{report.description}</p>
        <div className="report-card-footer">
          <span className="report-card-author">by {report.authorDisplayName}</span>
          <span className="report-card-date">{date}</span>
        </div>
      </div>
    </div>
  );
}
