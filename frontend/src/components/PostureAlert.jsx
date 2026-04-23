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
        <div>
          <p className="alert-kicker">Accuracy below {alertThreshold}%</p>
          <h2 id="posture-alert-title">Posture Alert</h2>
          <p>
            Your current form score is <strong>{score}%</strong>. Pause the rep, adjust posture,
            then continue once alignment improves.
          </p>
        </div>
        <div className="alert-correction">
          <span>Correct this now</span>
          <strong>{topSuggestion}</strong>
        </div>
        <div className="button-row">
          <button type="button" className="secondary-button" onClick={onClose}>
            Got it
          </button>
          <button type="button" onClick={onCheckAgain} disabled={!cameraActive || loading}>
            Check Again
          </button>
        </div>
      </div>
    </div>
  );
}
