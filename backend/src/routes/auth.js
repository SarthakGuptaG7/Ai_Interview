import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { v4 as uuidv4 } from "uuid";

const router = Router();
const users = new Map();

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || undefined);
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

function createToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/signup", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "fullName, email, and password are required" });
    }

    const normalizedEmail = String(email).toLowerCase();
    if (users.has(normalizedEmail)) {
      return res.status(409).json({ message: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = {
      id: uuidv4(),
      fullName,
      email: normalizedEmail,
      passwordHash,
      provider: "local",
      createdAt: new Date().toISOString(),
    };

    users.set(normalizedEmail, user);
    const token = createToken(user);

    return res.json({ token, user: { id: user.id, fullName: user.fullName, email: user.email } });
  } catch (error) {
    return res.status(500).json({ message: "Signup failed", error: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    const normalizedEmail = String(email).toLowerCase();
    const user = users.get(normalizedEmail);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = createToken(user);
    return res.json({ token, user: { id: user.id, fullName: user.fullName, email: user.email } });
  } catch (error) {
    return res.status(500).json({ message: "Login failed", error: error.message });
  }
});

router.post("/google", async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ message: "Google credential is required" });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ message: "GOOGLE_CLIENT_ID is not configured on server" });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const normalizedEmail = String(payload.email || "").toLowerCase();
    if (!normalizedEmail) {
      return res.status(400).json({ message: "Google account email missing" });
    }

    let user = users.get(normalizedEmail);
    if (!user) {
      user = {
        id: uuidv4(),
        fullName: payload.name || "Google User",
        email: normalizedEmail,
        provider: "google",
        passwordHash: null,
        createdAt: new Date().toISOString(),
      };
      users.set(normalizedEmail, user);
    }

    const token = createToken(user);
    return res.json({ token, user: { id: user.id, fullName: user.fullName, email: user.email } });
  } catch (error) {
    return res.status(500).json({ message: "Google signup/login failed", error: error.message });
  }
});

export default router;
