export function PostureAlert({
  alertOpen,
  alertThreshold,
  cameraActive,
  loading,
  result,
  score,
  topSuggestion,
  onCheckAgain,
  onClose
}) {
  if (!alertOpen || !result) {
    return null;
  }

  return (
    <div className="alert-backdrop" role="dialog" aria-modal="true" aria-labelledby="posture-alert-title">
      <div className="posture-alert">
        <div className="alert-header">
          <div>
          <p className="alert-kicker">Accuracy below {alertThreshold}%</p>
          <h2 id="posture-alert-title">Posture Alert</h2>
          <p>
            Your current form score is <strong>{score}%</strong>. Pause the rep, adjust posture,
            then continue once alignment improves.
          </p>
          </div>
          <button
            type="button"
            className="alert-close-button"
            onClick={onClose}
            aria-label="Close posture alert"
          >
            ×
          </button>
        </div>
        <div className="alert-correction">
          <span>Correct this now</span>
          <strong>{topSuggestion}</strong>
        </div>
        <p className="alert-note">Close this alert manually once your posture is corrected.</p>
        <div className="button-row">
          <button type="button" className="secondary-button" onClick={onClose}>
            Close
          </button>
          <button type="button" onClick={onCheckAgain} disabled={!cameraActive || loading}>
            Check Again
          </button>
        </div>
      </div>
    </div>
  );
}
