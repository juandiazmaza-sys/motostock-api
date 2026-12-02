import express from 'express';
import cors from 'cors';
import { auth } from './middlewares/auth.middleware.js';
import { errores } from './middlewares/error.middleware.js';
import { authRoutes } from './routes/auth.routes.js';
import { repuestosRoutes } from './routes/repuestos.routes.js';
import { kmRoutes } from './routes/kmverde.routes.js';

export function createApp(db, config) {
  const app = express();
  app.disable('x-powered-by');

  // Permite que el front-end acceda a la API desde los orígenes configurados.
  app.use(cors({
    origin: (origin, callback) =>
      callback(null, !origin || config.origins.includes(origin)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

  app.use(express.json({ limit: '1mb' }));

  // Prepara el middleware que verifica el token en las rutas protegidas.
  const authenticate = auth(db, config.secret);

  // Comprueba que MySQL responde antes de devolver el estado de la API.
  app.get('/api/salud', async (req, res) => {
    await db.execute('SELECT 1');
    res.json({ estado: 'ok', baseDeDatos: 'mysql' });
  });

  app.use('/api/auth', authRoutes(db, config.secret, authenticate));
  app.use('/api/repuestos', repuestosRoutes(db, authenticate));
  app.use('/api/km-verde', kmRoutes(db, authenticate));

  // Si ninguna ruta coincide, responde con el código 404.
  app.use((req, res) =>
    res.status(404).json({
      message: 'Ruta no encontrada.',
      errors: {}
    })
  );

  app.use(errores);

  return app;
}