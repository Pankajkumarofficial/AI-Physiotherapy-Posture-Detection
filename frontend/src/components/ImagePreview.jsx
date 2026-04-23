export function ImagePreview({ inputMode, previewUrl }) {
  if (inputMode !== "upload" || !previewUrl) {
    return null;
  }

  return (
    <div className="preview-panel">
      <p>Selected image</p>
      <img src={previewUrl} alt="Preview" />
    </div>
  );
}
