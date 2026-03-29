import { useState, useRef, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { createReport, getCommunityCategories } from "../lib/firestore";
import { uploadReportImages } from "../lib/storage";
import { DEFAULT_CATEGORIES } from "../types";
import type { ParcelInfo, ReportSeverity } from "../types";

interface ReportFormProps {
  parcel: ParcelInfo;
  onClose: () => void;
  onSubmitted: () => void;
}

export default function ReportForm({ parcel, onClose, onSubmitted }: ReportFormProps) {
  const { user } = useAuth();
  const [allCategories, setAllCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [filteredSuggestions, setFilteredSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [severity, setSeverity] = useState<ReportSeverity>(2);
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getCommunityCategories()
      .then(setAllCategories)
      .catch(() => {});
  }, []);

  const handleInputChange = (value: string) => {
    setCustomInput(value);
    if (value.trim().length > 0) {
      const lower = value.toLowerCase();
      const matches = allCategories.filter(
        (c) => c.toLowerCase().includes(lower) && !selectedCategories.includes(c),
      );
      setFilteredSuggestions(matches.slice(0, 6));
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const addCategory = (cat: string) => {
    const trimmed = cat.trim();
    if (!trimmed || selectedCategories.includes(trimmed)) return;
    setSelectedCategories([...selectedCategories, trimmed]);
    setCustomInput("");
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const removeCategory = (cat: string) => {
    setSelectedCategories(selectedCategories.filter((c) => c !== cat));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filteredSuggestions.length > 0) {
        addCategory(filteredSuggestions[0]);
      } else if (customInput.trim()) {
        addCategory(customInput);
      }
    }
    if (e.key === "Backspace" && !customInput && selectedCategories.length > 0) {
      removeCategory(selectedCategories[selectedCategories.length - 1]);
    }
  };

  const toggleQuickCategory = (cat: string) => {
    if (selectedCategories.includes(cat)) {
      removeCategory(cat);
    } else {
      addCategory(cat);
    }
  };

  const handleFiles = (newFiles: FileList | null) => {
    if (!newFiles) return;
    const combined = [...files, ...Array.from(newFiles)].slice(0, 5);
    setFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleSubmit = async () => {
    if (selectedCategories.length === 0) {
      setError("Please select at least one category.");
      return;
    }
    if (!description.trim()) {
      setError("Please describe the issue.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const tempId = crypto.randomUUID();
      let imageUrls: string[] = [];
      if (files.length > 0) {
        imageUrls = await uploadReportImages(tempId, files);
      }
      await createReport({
        pin: parcel.PIN,
        parcelAddress: parcel.Address,
        ownerName: parcel.OwnerName,
        propertyClass: parcel.PropertyClass,
        landUse: parcel.LandUse,
        totalValue: parcel.TotalValue,
        description: description.trim(),
        categories: selectedCategories,
        severity,
        imageUrls,
        lat: parcel.lat,
        lng: parcel.lng,
        authorUid: user?.uid || "anonymous",
        authorDisplayName: user?.displayName || "Anonymous",
      });
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setSubmitting(false);
    }
  };

  // Show top quick-pick categories (ones not already selected)
  const quickPicks = allCategories.filter((c) => !selectedCategories.includes(c)).slice(0, 8);

  return (
    <div className="side-panel">
      <div className="side-panel-header">
        <h2>Report Property</h2>
        <button onClick={onClose} className="btn-close">&times;</button>
      </div>

      <div className="side-panel-scroll">
        <div className="parcel-summary">
          <p className="parcel-highlight">{parcel.OwnerName}</p>
          <p className="parcel-highlight">${parcel.TotalValue > 0 ? parcel.TotalValue.toLocaleString() : "N/A"}</p>
          <div className="parcel-info-rows">
            <p><span className="parcel-info-label">Address:</span> {parcel.Address}</p>
            <p><span className="parcel-info-label">Zoning Category:</span> {parcel.LandUse}{parcel.PropertyClass ? ` — ${parcel.PropertyClass}` : ""}</p>
          </div>
        </div>

        <div className="form-body">
          <label className="form-label">Categories</label>

          {/* Selected tags */}
          <div className="tag-input-container">
            {selectedCategories.map((cat) => (
              <span key={cat} className="tag">
                {cat}
                <button className="tag-remove" onClick={() => removeCategory(cat)}>&times;</button>
              </span>
            ))}
            <div className="tag-input-wrapper">
              <input
                ref={inputRef}
                type="text"
                className="tag-input"
                value={customInput}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => customInput.trim() && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder={selectedCategories.length === 0 ? "Type or pick below..." : "Add more..."}
              />
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="suggestions-dropdown">
                  {filteredSuggestions.map((s) => (
                    <button key={s} className="suggestion-item" onMouseDown={() => addCategory(s)}>
                      {s}
                    </button>
                  ))}
                  {customInput.trim() && !allCategories.some((c) => c.toLowerCase() === customInput.toLowerCase()) && (
                    <button className="suggestion-item suggestion-new" onMouseDown={() => addCategory(customInput)}>
                      + Create "{customInput.trim()}"
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Quick picks */}
          {quickPicks.length > 0 && (
            <div className="quick-picks">
              {quickPicks.map((cat) => (
                <button key={cat} className="quick-pick-btn" onClick={() => toggleQuickCategory(cat)}>
                  {cat}
                </button>
              ))}
            </div>
          )}

          <label className="form-label">Photos (up to 5)</label>
          <div className="upload-area">
            {previews.map((src, i) => (
              <div key={i} className="preview-thumb">
                <img src={src} alt={`Preview ${i + 1}`} />
                <button className="remove-thumb" onClick={() => removeFile(i)}>&times;</button>
              </div>
            ))}
            {files.length < 5 && (
              <button className="upload-btn" onClick={() => fileRef.current?.click()}>
                + Add Photo
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => handleFiles(e.target.files)}
            />
          </div>

          <label className="form-label">Description</label>
          <textarea
            className="form-textarea"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the condition of this property..."
            maxLength={2000}
          />

          <label className="form-label">Severity</label>
          <div className="severity-row">
            {([1, 2, 3] as ReportSeverity[]).map((s) => (
              <button
                key={s}
                className={`severity-btn ${severity === s ? "active" : ""}`}
                onClick={() => setSeverity(s)}
              >
                {s === 1 ? "Minor" : s === 2 ? "Moderate" : "Severe"}
              </button>
            ))}
          </div>

          {error && <p className="form-error">{error}</p>}

          <button
            className="btn btn-danger btn-full"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "🔥 File Report"}
          </button>
        </div>
      </div>
    </div>
  );
}
