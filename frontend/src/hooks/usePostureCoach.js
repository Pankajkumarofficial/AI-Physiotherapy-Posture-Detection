import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchExercises, analyzePostureImage } from "../services/postureApi";
import { clampScore } from "../utils/formatters";

function getCurrentTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function usePostureCoach() {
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
  const alertDismissedRef = useRef(false);

  const selectedExercise = useMemo(
    () => exercises.find((exercise) => exercise.id === exerciseId),
    [exerciseId, exercises]
  );
  const topSuggestion = result?.suggestions?.[0] || "Start camera or upload an image to get correction guidance.";
  const score = result ? clampScore(result.score) : null;
  const needsAlert = score !== null && score < alertThreshold;

  const stopCamera = useCallback(() => {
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
  }, []);

  const analyzeImageBlob = useCallback(
    (imageBlob, filename = "posture-frame.jpg") =>
      analyzePostureImage({
        imageBlob,
        exerciseId,
        filename
      }),
    [exerciseId]
  );

  const captureLiveFrame = useCallback(async () => {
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
      const scoreBelowThreshold = data.score < alertThreshold;

      setResult(data);
      setAlertOpen((currentOpen) => {
        if (!scoreBelowThreshold) {
          alertDismissedRef.current = false;

          // Keep the current alert open until the user closes it manually.
          return currentOpen;
        }

        return currentOpen || !alertDismissedRef.current;
      });
      setLiveStatus(scoreBelowThreshold ? "Correction needed" : "Posture looks good");
      setLastCheckedAt(getCurrentTimeLabel());
    } catch (liveError) {
      // Preserve the last successful posture result until a new valid capture succeeds.
      setLiveStatus("Waiting for a clear posture");
      setError({
        message: liveError.message || "Live analysis failed.",
        details: liveError.details || "Stand fully in frame with good lighting."
      });
    } finally {
      analyzingLiveRef.current = false;
      setLoading(false);
    }
  }, [alertThreshold, analyzeImageBlob]);

  useEffect(() => {
    let ignore = false;

    fetchExercises()
      .then((loadedExercises) => {
        if (!ignore) {
          setExercises(loadedExercises);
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
    };
  }, [stopCamera]);

  useEffect(() => {
    return () => {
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
  }, [cameraActive, exerciseId, captureLiveFrame]);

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

  async function handleSubmit(event) {
    event.preventDefault();

    if (!file) {
      setError({ message: "Please choose an image to analyze." });
      return;
    }

    setLoading(true);
    setError(null);
    alertDismissedRef.current = false;

    try {
      const data = await analyzeImageBlob(file, file.name);
      const scoreBelowThreshold = data.score < alertThreshold;

      setResult(data);
      setAlertOpen(scoreBelowThreshold);
      setLastCheckedAt(getCurrentTimeLabel());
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

  function handleExerciseChange(nextExerciseId) {
    setExerciseId(nextExerciseId);
    setResult(null);
    setAlertOpen(false);
    alertDismissedRef.current = false;
  }

  function handleThresholdChange(nextThreshold) {
    setAlertThreshold(nextThreshold);
    const shouldOpenAlert = result ? result.score < nextThreshold : false;
    setAlertOpen(shouldOpenAlert);

    if (!shouldOpenAlert) {
      alertDismissedRef.current = false;
    }
  }

  function closeAlert() {
    alertDismissedRef.current = true;
    setAlertOpen(false);
  }

  return {
    alertOpen,
    alertThreshold,
    cameraActive,
    cameraLoading,
    canvasRef,
    error,
    exerciseId,
    exercises,
    inputMode,
    lastCheckedAt,
    liveStatus,
    loading,
    needsAlert,
    previewUrl,
    result,
    score,
    selectedExercise,
    topSuggestion,
    videoRef,
    captureLiveFrame,
    handleExerciseChange,
    handleFileChange,
    handleSubmit,
    handleThresholdChange,
    closeAlert,
    setInputMode,
    startCamera,
    stopCamera
  };
}
