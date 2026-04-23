export function ModeTabs({ inputMode, onChange }) {
  return (
    <div className="mode-tabs" role="tablist" aria-label="Posture input mode">
      <button
        type="button"
        className={inputMode === "camera" ? "active" : ""}
        onClick={() => onChange("camera")}
      >
        Live Camera
      </button>
      <button
        type="button"
        className={inputMode === "upload" ? "active" : ""}
        onClick={() => onChange("upload")}
      >
        Upload Image
      </button>
    </div>
  );
}
