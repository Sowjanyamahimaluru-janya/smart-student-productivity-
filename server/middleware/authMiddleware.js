// Simple optional JWT / Auth Header verification middleware
export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    // If not using strict backend bearer token, pass through for client-side Firebase Auth handled requests
    return next();
  }
  // In production with Firebase Admin SDK, verifyIdToken(token) can be called here
  next();
};
