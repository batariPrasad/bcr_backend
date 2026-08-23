import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDB, sequelize } from './config/database.js';
import './models/index.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimit.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', apiLimiter, routes);
app.get('/health', (req, res) => res.json({ ok: true }));
app.use(notFound);
app.use(errorHandler);

(async () => {
  try {
    await connectDB();
    await sequelize.sync({ alter: env.NODE_ENV === 'development' });
    app.listen(env.PORT, () => console.log(`✓ API on http://localhost:${env.PORT}`));
  } catch (e) {
    console.error('Startup failed:', e.message);
    process.exit(1);
  }
})();
