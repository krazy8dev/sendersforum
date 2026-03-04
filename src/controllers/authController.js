const ADMIN_USER = process.env.ADMIN_USER;
const ADMIN_PASS = process.env.ADMIN_PASS;

exports.login = (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.authenticated = true;
    return res.json({ success: true, message: "Logged in successfully" });
  }
  res.status(401).json({ success: false, message: "Invalid credentials" });
};

exports.status = (req, res) => {
  res.json({ authenticated: !!req.session.authenticated });
};

exports.logout = (req, res) => {
  req.session.destroy();
  res.json({ success: true });
};

exports.requireAuth = (req, res, next) => {
  if (req.session.authenticated) {
    return next();
  }
  if (req.path.startsWith("/api/")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  res.redirect("/login");
};
