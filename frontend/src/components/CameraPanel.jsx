export function CameraPanel({
  cameraActive,
  cameraLoading,
  canvasRef,
  liveStatus,
  loading,
  videoRef,
  onCapture,
  onStart,
  onStop
}) {
  return (
    <div className="camera-stack">
      <div className="camera-frame">
        <video ref={videoRef} playsInline muted />
        {!cameraActive ? (
          <div className="camera-placeholder">
            <strong>Live posture scan</strong>
            <span>Stand fully in frame before starting feedback.</span>
          </div>
        ) : null}
        <span className="live-badge">{liveStatus}</span>
      </div>
      <canvas ref={canvasRef} className="capture-canvas" aria-hidden="true" />
      <div className="button-row">
        {cameraActive ? (
          <>
            <button type="button" className="secondary-button" onClick={onCapture} disabled={loading}>
              Check Now
            </button>
            <button type="button" className="danger-button" onClick={onStop}>
              Stop Camera
            </button>
          </>
        ) : (
          <button type="button" onClick={onStart} disabled={cameraLoading}>
            {cameraLoading ? "Starting..." : "Start Live Feedback"}
          </button>
        )}
      </div>
    </div>
  );
}
