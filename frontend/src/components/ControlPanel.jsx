import { CameraPanel } from "./CameraPanel";
import { ErrorMessage } from "./ErrorMessage";
import { ImagePreview } from "./ImagePreview";
import { ModeTabs } from "./ModeTabs";

export function ControlPanel({
  alertThreshold,
  cameraActive,
  cameraLoading,
  canvasRef,
  error,
  exerciseId,
  exercises,
  inputMode,
  liveStatus,
  loading,
  previewUrl,
  selectedExercise,
  videoRef,
  onCaptureLiveFrame,
  onExerciseChange,
  onFileChange,
  onInputModeChange,
  onStartCamera,
  onStopCamera,
  onSubmit,
  onThresholdChange
}) {
  return (
    <section className="control-panel">
      <ModeTabs inputMode={inputMode} onChange={onInputModeChange} />

      <form className="upload-form" onSubmit={onSubmit}>
        <label>
          Exercise
          <select value={exerciseId} onChange={(event) => onExerciseChange(event.target.value)}>
            {exercises.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
        </label>

        {selectedExercise ? <p className="exercise-note">{selectedExercise.description}</p> : null}

        <div className="alert-controls">
          <label>
            Alert below {alertThreshold}% accuracy
            <input
              type="range"
              min="40"
              max="90"
              step="5"
              value={alertThreshold}
              onChange={(event) => onThresholdChange(Number(event.target.value))}
            />
          </label>
        </div>

        {inputMode === "camera" ? (
          <CameraPanel
            cameraActive={cameraActive}
            cameraLoading={cameraLoading}
            canvasRef={canvasRef}
            liveStatus={liveStatus}
            loading={loading}
            videoRef={videoRef}
            onCapture={onCaptureLiveFrame}
            onStart={onStartCamera}
            onStop={onStopCamera}
          />
        ) : (
          <>
            <label className="file-input">
              Upload image
              <input type="file" accept="image/*" onChange={onFileChange} />
            </label>

            <button type="submit" disabled={loading}>
              {loading ? "Analyzing..." : "Analyze Posture"}
            </button>
          </>
        )}
      </form>

      <ErrorMessage error={error} />
      <ImagePreview inputMode={inputMode} previewUrl={previewUrl} />
    </section>
  );
}
