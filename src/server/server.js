import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// ✅ Connect to MongoDB Compass
mongoose.connect("mongodb://127.0.0.1:27017/apiprodb")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB Error:", err));

// Profile Schema
const profileSchema = new mongoose.Schema({
  fullName: String,
  phoneNumber: String,
  role: String,
  purpose: String,
}, { timestamps: true });

const Profile = mongoose.model("Profile", profileSchema);

// Routes
app.get("/", (req, res) => {
  res.send("🚀 Backend is running!");
});

// Get all profiles
app.get("/api/profiles", async (req, res) => {
  try {
    const profiles = await Profile.find();
    res.json(profiles);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Save profile
app.post("/api/profiles", async (req, res) => {
  try {
    const profile = new Profile(req.body);
    await profile.save();
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(5000, () => console.log("🚀 Server running at http://localhost:5000"));
