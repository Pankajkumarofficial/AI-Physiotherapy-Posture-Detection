import { clampScore, formatAngle, formatLabel } from "../utils/formatters";

export function ResultsPanel({ inputMode, lastCheckedAt, liveStatus, needsAlert, result, topSuggestion }) {
  return (
    <section className="results-card">
      <div className="results-header">
        <div>
          <h2>Coach Feedback</h2>
          <p>{lastCheckedAt ? `Last checked at ${lastCheckedAt}` : "Waiting for first posture check"}</p>
        </div>
        <span className={`status-pill ${result && result.score >= 80 ? "good" : ""}`}>
          {result ? result.mode : inputMode === "camera" ? liveStatus : "Awaiting input"}
        </span>
      </div>

      {result ? (
        <div className="results-content">
          <div className="score-summary">
            <div className="score-ring" style={{ "--score-angle": `${clampScore(result.score) * 3.6}deg` }}>
              <strong>{clampScore(result.score)}%</strong>
              <span>Correctness</span>
            </div>
            <div className="correction-callout">
              <span>{needsAlert ? "Alert correction" : "Next correction"}</span>
              <strong>{topSuggestion}</strong>
            </div>
          </div>

          {result.annotatedImageBase64 ? (
            <img
              className="annotated-image"
              src={`data:image/jpeg;base64,${result.annotatedImageBase64}`}
              alt="Annotated posture"
            />
          ) : null}

          <div className="result-columns">
            <div>
              <h3>Joint Angles</h3>
              <ul>
                {Object.entries(result.displayAngles || result.angles).map(([key, value]) => (
                  <li key={key}>
                    <span>{formatLabel(key)}</span>
                    <strong>{formatAngle(value)}</strong>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3>Suggestions</h3>
              <ul>
                {result.suggestions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h3>Mistakes Detected</h3>
            <ul>
              {result.mistakes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="empty-state">
          Choose an exercise, then start live feedback or upload an image to generate posture correction.
        </p>
      )}
    </section>
  );
}
