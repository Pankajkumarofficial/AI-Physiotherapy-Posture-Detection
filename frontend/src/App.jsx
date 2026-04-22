import { useEffect, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function formatAngle(value) {
  return `${Math.round(value)}°`;
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatLabel(label) {
  return label.replaceAll("_", " ");
}

export default function App() {
  const [exercises, setExercises] = useState([]);
  const [exerciseId, setExerciseId] = useState("overhead-arm-raise");
  const [inputMode, setInputMode] = useState("camera");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState("Camera is off");
  const [lastCheckedAt, setLastCheckedAt] = useState("");
  const [alertThreshold, setAlertThreshold] = useState(70);
  const [alertOpen, setAlertOpen] = useState(false);
  const [error, setError] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const liveTimerRef = useRef(null);
  const analyzingLiveRef = useRef(false);

  useEffect(() => {
    let ignore = false;

    fetch(`${API_URL}/api/exercises`)
      .then((response) => response.json())
      .then((data) => {
        if (!ignore) {
          setExercises(data.exercises || []);
        }
      })
      .catch(() => {
        if (!ignore) {
          setError({
            message: "Could not load exercise options.",
            details: "Please check that the backend server is running."
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!cameraActive) {
      window.clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
      analyzingLiveRef.current = false;
      return;
    }

    captureLiveFrame();
    liveTimerRef.current = window.setInterval(captureLiveFrame, 3000);

    return () => {
      window.clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
    };
  }, [cameraActive, exerciseId]);

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    setResult(null);
    setError(null);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (selectedFile) {
      setPreviewUrl(URL.createObjectURL(selectedFile));
    } else {
      setPreviewUrl("");
    }
  }

  async function analyzeImageBlob(imageBlob, filename = "posture-frame.jpg") {
    const formData = new FormData();
    formData.append("image", imageBlob, filename);
    formData.append("exerciseId", exerciseId);

    const response = await fetch(`${API_URL}/api/analyze`, {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw {
        message: data.message || "Analysis failed.",
        details: data.details || "Please try again with a clearer image."
      };
    }

    return data;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!file) {
      setError("Please choose an image to analyze.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await analyzeImageBlob(file, file.name);
      setResult(data);
      setAlertOpen(data.score < alertThreshold);
      setLastCheckedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (submitError) {
      setResult(null);
      setError({
        message: submitError.message || "Analysis failed.",
        details: "Please try again with a clearer image."
      });
    } finally {
      setLoading(false);
    }
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError({
        message: "Live camera is not available in this browser.",
        details: "Use Chrome, Edge, or another browser with webcam support."
      });
      return;
    }

    setCameraLoading(true);
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setInputMode("camera");
      setCameraActive(true);
      setLiveStatus("Live feedback running");
    } catch (cameraError) {
      setCameraActive(false);
      setLiveStatus("Camera permission needed");
      setError({
        message: "Could not start the live camera.",
        details: cameraError.message || "Please allow camera access and try again."
      });
    } finally {
      setCameraLoading(false);
    }
  }

  function stopCamera() {
    window.clearInterval(liveTimerRef.current);
    liveTimerRef.current = null;
    analyzingLiveRef.current = false;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraActive(false);
    setLiveStatus("Camera is off");
  }

  async function captureLiveFrame() {
    if (!videoRef.current || !canvasRef.current || analyzingLiveRef.current) {
      return;
    }

    const video = videoRef.current;

    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return;
    }

    analyzingLiveRef.current = true;
    setLoading(true);
    setLiveStatus("Checking posture...");
    setError(null);

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));

      if (!blob) {
        throw {
          message: "Could not capture camera frame.",
          details: "Please try again."
        };
      }

      const data = await analyzeImageBlob(blob);
      setResult(data);
      setAlertOpen(data.score < alertThreshold);
      setLiveStatus(data.score >= alertThreshold ? "Posture looks good" : "Correction needed");
      setLastCheckedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (liveError) {
      setResult(null);
      setLiveStatus("Waiting for a clear posture");
      setError({
        message: liveError.message || "Live analysis failed.",
        details: liveError.details || "Stand fully in frame with good lighting."
      });
    } finally {
      analyzingLiveRef.current = false;
      setLoading(false);
    }
  }

  const selectedExercise = exercises.find((exercise) => exercise.id === exerciseId);
  const topSuggestion = result?.suggestions?.[0] || "Start camera or upload an image to get correction guidance.";
  const score = result ? clampScore(result.score) : null;
  const needsAlert = score !== null && score < alertThreshold;

  return (
    <div className="page-shell">
      <header className="product-header">
        <div>
          <p className="eyebrow">AI Physiotherapy Assistant</p>
          <h1>Posture Coach for live exercise correction.</h1>
          <p className="hero-copy">
            Use live camera feedback during practice or upload a photo for a saved posture check.
            The system detects joints, scores form, and explains how to correct mistakes.
          </p>
        </div>
        <div className="product-metrics" aria-label="Product capabilities">
          <span>Live posture alerts</span>
          <span>Upload analysis</span>
          <span>Correction tips</span>
        </div>
      </header>

      <main className="app-grid">
        <section className="control-panel">
          <div className="mode-tabs" role="tablist" aria-label="Posture input mode">
            <button
              type="button"
              className={inputMode === "camera" ? "active" : ""}
              onClick={() => setInputMode("camera")}
            >
              Live Camera
            </button>
            <button
              type="button"
              className={inputMode === "upload" ? "active" : ""}
              onClick={() => setInputMode("upload")}
            >
              Upload Image
            </button>
          </div>

          <form className="upload-form" onSubmit={handleSubmit}>
            <label>
              Exercise
              <select
                value={exerciseId}
                onChange={(event) => {
                  setExerciseId(event.target.value);
                  setResult(null);
                }}
              >
                {exercises.map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>
                    {exercise.name}
                  </option>
                ))}
              </select>
            </label>

            {selectedExercise ? (
              <p className="exercise-note">{selectedExercise.description}</p>
            ) : null}

            <div className="alert-controls">
              <label>
                Alert below {alertThreshold}% accuracy
                <input
                  type="range"
                  min="40"
                  max="90"
                  step="5"
                  value={alertThreshold}
                  onChange={(event) => {
                    const nextThreshold = Number(event.target.value);
                    setAlertThreshold(nextThreshold);
                    setAlertOpen(result ? result.score < nextThreshold : false);
                  }}
                />
              </label>
            </div>

            {inputMode === "camera" ? (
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
                      <button type="button" className="secondary-button" onClick={captureLiveFrame} disabled={loading}>
                        Check Now
                      </button>
                      <button type="button" className="danger-button" onClick={stopCamera}>
                        Stop Camera
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={startCamera} disabled={cameraLoading}>
                      {cameraLoading ? "Starting..." : "Start Live Feedback"}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <label className="file-input">
                  Upload image
                  <input type="file" accept="image/*" onChange={handleFileChange} />
                </label>

                <button type="submit" disabled={loading}>
                  {loading ? "Analyzing..." : "Analyze Posture"}
                </button>
              </>
            )}
          </form>

          {error ? (
            <div className="error-box">
              <p className="error-text">{error.message}</p>
              {error.details ? <p className="error-detail">{error.details}</p> : null}
            </div>
          ) : null}

          {inputMode === "upload" && previewUrl ? (
            <div className="preview-panel">
              <p>Selected image</p>
              <img src={previewUrl} alt="Preview" />
            </div>
          ) : null}
        </section>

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
                <div
                  className="score-ring"
                  style={{ "--score-angle": `${clampScore(result.score) * 3.6}deg` }}
                >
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
      </main>

      {alertOpen && result ? (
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
              <button type="button" className="secondary-button" onClick={() => setAlertOpen(false)}>
                Got it
              </button>
              <button type="button" onClick={captureLiveFrame} disabled={!cameraActive || loading}>
                Check Again
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
