const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// Routes publiques (mode spectateur) : AUCUNE authentification requise.
// Ne jamais exposer ici d'action d'écriture ni de donnée privée.

// Limitation simple en mémoire par IP pour freiner le scraping des profils
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 30;
const hits = new Map();

function guestRateLimit(req, res, next) {
  const now = Date.now();
  // Derrière un reverse proxy, req.ip serait l'IP du proxy pour tout le monde :
  // on prend la première IP de X-Forwarded-For si présente.
  const forwarded = req.headers['x-forwarded-for'];
  const key = (forwarded ? String(forwarded).split(',')[0].trim() : req.ip) || 'unknown';
  const entry = hits.get(key);

  if (!entry || now - entry.start > WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
  } else {
    entry.count += 1;
    if (entry.count > MAX_REQUESTS_PER_WINDOW) {
      return res.status(429).json({ message: 'Trop de requêtes, réessayez plus tard.' });
    }
  }

  // Nettoyage occasionnel pour éviter que la Map grossisse indéfiniment
  if (hits.size > 10000) {
    for (const [k, v] of hits) {
      if (now - v.start > WINDOW_MS) hits.delete(k);
    }
  }

  next();
}

router.get('/profiles', guestRateLimit, publicController.getGuestProfiles);

module.exports = router;
