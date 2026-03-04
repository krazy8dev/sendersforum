require("dotenv").config();
const express = require("express");
const path = require("path");
const session = require("express-session");
const emailRoutes = require("./src/routes/emailRoutes");
const authRoutes = require("./src/routes/authRoutes");
const { requireAuth } = require("./src/controllers/authController");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session middleware
app.use(
  session({
    secret: process.env.SESSION_SECRET || "bulk-email-secret-123",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }, // 1 day
  }),
);

// Auth routes
app.use("/api/auth", authRoutes);

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, "public")));

// Mount routes (protected)
app.use("/api/email", requireAuth, emailRoutes);

// Catch-all route to serve the main HTML on root or unmatched paths
app.get("/", requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Separate route for login page (even though it's the same index.html, we handle it client-side)
app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`),
);
