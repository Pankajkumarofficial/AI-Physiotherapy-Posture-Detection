import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { exercises } from "./exercises.js";

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const PORT = process.env.PORT || 4000;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:5050";
const HOST = process.env.HOST || "127.0.0.1";

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "backend" });
});

app.get("/api/exercises", (_req, res) => {
  res.json({ exercises });
});

app.post("/api/analyze", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image upload is required." });
    }

    const formData = new FormData();
    const blob = new Blob([req.file.buffer], { type: req.file.mimetype });

    formData.append("image", blob, req.file.originalname);
    formData.append("exerciseId", req.body.exerciseId || "overhead-arm-raise");

    const response = await fetch(`${AI_SERVICE_URL}/analyze`, {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      let errorPayload = null;

      try {
        errorPayload = await response.json();
      } catch {
        errorPayload = null;
      }

      return res.status(response.status).json({
        message:
          errorPayload?.message || "The selected image could not be analyzed for this exercise.",
        details:
          errorPayload?.details ||
          "Try a clearer image or choose an exercise that matches the visible posture."
      });
    }

    const result = await response.json();
    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      message: "Unexpected backend error.",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

const server = app.listen(PORT, HOST, () => {
  console.log(`Backend listening on http://${HOST}:${PORT}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Backend is already running on http://${HOST}:${PORT}. Stop the old process or use a different PORT.`
    );
    process.exit(0);
  }

  if (error.code === "EPERM") {
    console.error(
      `Backend could not bind to http://${HOST}:${PORT}. Check whether another process is using the port or restart the terminal.`
    );
    process.exit(1);
  }

  throw error;
});
