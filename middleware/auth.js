function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  req.session.returnTo = req.originalUrl;
  res.redirect('/admin/login');
}

function redirectIfAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return res.redirect('/admin/dashboard');
  next();
}

module.exports = { requireAdmin, redirectIfAdmin };
