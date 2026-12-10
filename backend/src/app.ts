import express from "express";
import cors from "cors";
import morgan from "morgan";

import listingRoutes from "./routes/listing.routes";
import authRoutes from "./routes/auth.routes";
import { errorHandler } from "./middlewares/error.middleware";

const app = express();

// On Vercel the client address arrives through a proxy; the sign-in limit needs the real one.
if (process.env.VERCEL) app.set("trust proxy", 1);

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "http://localhost:5173",
  })
);

app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "SharMal Backend",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api", listingRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;