import { API_URL } from "../config/api";

export async function fetchExercises() {
  const response = await fetch(`${API_URL}/api/exercises`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not load exercise options.");
  }

  return data.exercises || [];
}

export async function analyzePostureImage({ imageBlob, exerciseId, filename = "posture-frame.jpg" }) {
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
