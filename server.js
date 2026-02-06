import "dotenv/config";
import express from "express";
import submitLead from "./dist/api/submit-lead.js";

const app = express();

/* ✅ CORS + OPTIONS ONLY */
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", process.env.FRONTEND_ORIGIN);
  res.header("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
});

/* ❌ NO body parser
   ❌ NO express.json
   ❌ NO express.raw
*/

app.post("/api/submit-lead", (req, res) => {
  console.log("✅ POST HIT");
  submitLead(req, res);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on ${PORT}`);
});
