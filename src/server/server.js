// src/server/server.js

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

// Profile Schema - IMPORTANT: Made email and password required for validation
const profileSchema = new mongoose.Schema({
  email: { type: String, required: true }, // Now explicitly required
  password: { type: String, required: true }, // Now explicitly required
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

app.get("/api/profiles", async (req, res) => {
  try {
    const profiles = await Profile.find();
    res.json(profiles);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Save a new profile (with improved error handling)
app.post("/api/profiles", async (req, res) => {
  try {
    const profile = new Profile(req.body);
    await profile.save();
    // Respond with 201 Created for a new resource
    res.status(201).json(profile); 
  } catch (err) {
    // ❌ CRITICAL: Log the detailed Mongoose error to the server console
    console.error("❌ Mongoose Save Error Details:", err); 
    
    // Send a 400 Bad Request response with the error details
    res.status(400).json({ 
      error: "Validation Failed or Server Error", 
      message: err.message 
    });
  }
});

app.listen(5000, () => console.log("🚀 Server running at http://localhost:5000"));