import { ControlPanel } from "./components/ControlPanel";
import { PostureAlert } from "./components/PostureAlert";
import { ProductHeader } from "./components/ProductHeader";
import { ResultsPanel } from "./components/ResultsPanel";
import { usePostureCoach } from "./hooks/usePostureCoach";

export default function App() {
  const postureCoach = usePostureCoach();

  return (
    <div className="page-shell">
      <ProductHeader />

      <main className="app-grid">
        <ControlPanel
          alertThreshold={postureCoach.alertThreshold}
          cameraActive={postureCoach.cameraActive}
          cameraLoading={postureCoach.cameraLoading}
          canvasRef={postureCoach.canvasRef}
          error={postureCoach.error}
          exerciseId={postureCoach.exerciseId}
          exercises={postureCoach.exercises}
          inputMode={postureCoach.inputMode}
          liveStatus={postureCoach.liveStatus}
          loading={postureCoach.loading}
          previewUrl={postureCoach.previewUrl}
          selectedExercise={postureCoach.selectedExercise}
          videoRef={postureCoach.videoRef}
          onCaptureLiveFrame={postureCoach.captureLiveFrame}
          onExerciseChange={postureCoach.handleExerciseChange}
          onFileChange={postureCoach.handleFileChange}
          onInputModeChange={postureCoach.setInputMode}
          onStartCamera={postureCoach.startCamera}
          onStopCamera={postureCoach.stopCamera}
          onSubmit={postureCoach.handleSubmit}
          onThresholdChange={postureCoach.handleThresholdChange}
        />

        <ResultsPanel
          inputMode={postureCoach.inputMode}
          lastCheckedAt={postureCoach.lastCheckedAt}
          liveStatus={postureCoach.liveStatus}
          needsAlert={postureCoach.needsAlert}
          result={postureCoach.result}
          topSuggestion={postureCoach.topSuggestion}
        />
      </main>

      <PostureAlert
        alertOpen={postureCoach.alertOpen}
        alertThreshold={postureCoach.alertThreshold}
        cameraActive={postureCoach.cameraActive}
        loading={postureCoach.loading}
        result={postureCoach.result}
        score={postureCoach.score}
        topSuggestion={postureCoach.topSuggestion}
        onCheckAgain={postureCoach.captureLiveFrame}
        onClose={() => postureCoach.setAlertOpen(false)}
      />
    </div>
  );
}
