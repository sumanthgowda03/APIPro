import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import { exec } from "child_process"; // For Git
import path from "path";
import util from "util"; // For promisify

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// ✅ Connect to MongoDB using environment variable
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/apiprodb")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB Error:", err));

// Profile Schema
const profileSchema = new mongoose.Schema({
  email: { type: String, required: true },
  password: { type: String, required: true },
  fullName: String,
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

app.post("/api/profiles", async (req, res) => {
  try {
    const profile = new Profile(req.body);
    await profile.save();
    res.status(201).json(profile); 
  } catch (err) {
    console.error("❌ Mongoose Save Error Details:", err); 
    res.status(400).json({ 
      error: "Validation Failed or Server Error", 
      message: err.message 
    });
  }
});

// Git Execution Endpoint
const execPromise = util.promisify(exec);
app.post("/api/git/execute", async (req, res) => {
  const { command } = req.body;
  if (!command || !command.startsWith('git ')) {
    return res.status(400).json({ error: 'Invalid command - must start with "git "' });
  }

  const repoDir = path.join(process.cwd(), 'repo');

  try {
    const { stdout, stderr } = await execPromise(command, { cwd: repoDir });
    const output = stdout + (stderr ? `\n${stderr}` : '');
    const success = !stderr || stderr.includes('warning');

    res.json({ output, success });
  } catch (error) {
    console.error('Git execution error:', error);
    res.status(500).json({ output: error.message, success: false });
  }
});

// Docker Execution Endpoint
app.post("/api/docker/execute", async (req, res) => {
  const { command } = req.body;
  if (!command || !command.startsWith('docker ')) {
    return res.status(400).json({ error: 'Invalid command - must start with "docker "' });
  }

  const allowedPrefixes = ['docker build', 'docker run', 'docker-compose up', 'docker-compose down'];
  if (!allowedPrefixes.some(prefix => command.startsWith(prefix))) {
    return res.status(400).json({ error: 'Command not allowed - use build, run, or compose' });
  }

  const projectDir = process.cwd();

  try {
    const { stdout, stderr } = await execPromise(command, { cwd: projectDir });
    const output = stdout + (stderr ? `\n${stderr}` : '');
    const success = !stderr || stderr.includes('warning') || stderr.includes('Using default tag');

    res.json({ output, success });
  } catch (error) {
    console.error('Docker execution error:', error);
    res.status(500).json({ output: error.message, success: false });
  }
});

// New CI/CD Trigger Endpoint
app.post("/api/cicd/trigger", async (req, res) => {
  try {
    const pipelineSteps = [
      "git pull",                    // Update repository
      "npm install",                 // Install dependencies
      "npm test",                    // Run tests (assuming you have a test script)
      "docker build -t my-api .",    // Build Docker image
      "docker-compose up --build -d" // Deploy with Compose
    ];

    let output = "";
    let success = true;

    for (const step of pipelineSteps) {
      if (step.startsWith('git ')) {
        const gitResponse = await execPromise(step, { cwd: path.join(process.cwd(), 'repo') });
        output += `\n${step}:\n${gitResponse.stdout}${gitResponse.stderr ? `\n${gitResponse.stderr}` : ''}`;
        if (gitResponse.stderr && !gitResponse.stderr.includes('warning')) success = false;
      } else if (step.startsWith('docker ') || step.startsWith('npm ')) {
        const dockerResponse = await execPromise(step, { cwd: process.cwd() });
        output += `\n${step}:\n${dockerResponse.stdout}${dockerResponse.stderr ? `\n${dockerResponse.stderr}` : ''}`;
        if (dockerResponse.stderr && !dockerResponse.stderr.includes('warning') && !dockerResponse.stderr.includes('Using default tag')) success = false;
      }
    }

    res.json({ output, success });
  } catch (error) {
    console.error('CI/CD execution error:', error);
    res.status(500).json({ output: `Error: ${error.message}`, success: false });
  }
});

app.listen(5000, () => console.log("🚀 Server running at http://localhost:5000"));