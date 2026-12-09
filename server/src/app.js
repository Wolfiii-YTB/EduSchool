import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import apiRoutes from './routes/api.js';
import schoolRoutes from './routes/school.js';
import organizationRoutes from './routes/organizations.js';
import db from './db.js';

// Première exécution : on initialise automatiquement la base de démonstration.
if (db.prepare('SELECT COUNT(*) AS n FROM tenants').get().n === 0) {
  await import('./seed.js');
}

const app = express();
const PORT = process.env.PORT || 5000;

// Origines autorisées : CORS_ORIGIN="https://mon-site.github.io,https://autre.fr"
// Par défaut, toutes les origines sont acceptées (authentification par jeton Bearer, sans cookie).
const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'EduSchool API' }));
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/api', schoolRoutes);
app.use('/api', organizationRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

app.listen(PORT, () => console.log(`🚀 EduSchool API démarrée sur http://localhost:${PORT}`));
