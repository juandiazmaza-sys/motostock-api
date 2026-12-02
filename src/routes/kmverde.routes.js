import { Router } from 'express';
import { requestData, reviewData } from '../validaciones.js';
import { ApiError, idParam } from '../errors.js';
import { soloAdmin } from '../middlewares/auth.middleware.js';

const joined = `SELECT s.*,r.nombre AS producto_nombre,r.precio AS precio_actual,r.stock,u.nombre AS cliente_nombre FROM solicitudes_km s JOIN repuestos r ON r.id=s.producto_id JOIN usuarios u ON u.id=s.usuario_id`;

export function kmRoutes(db, authenticate) {
  const r = Router();

  r.use(authenticate);

  const find = async (id, user) => {
    const [rows] = await db.execute(joined + ' WHERE s.id=?', [id]);
    const row = rows[0];

    if (!row)
      throw new ApiError(404, 'Solicitud no encontrada.');

    if (user.rol !== 'admin' && row.usuario_id !== user.id)
      throw new ApiError(404, 'Solicitud no encontrada.');

    return row;
  };

  r.get('/', async (req, res) => {
    const admin = req.usuario.rol === 'admin';

    const [rows] = await db.execute(
      joined + (admin ? '' : ' WHERE s.usuario_id=?') + ' ORDER BY s.id DESC',
      admin ? [] : [req.usuario.id]
    );

    res.json(rows);
  });

  r.post('/', async (req, res) => {
    const d = requestData(req.body);

    const [p] = await db.execute(
      'SELECT id,stock FROM repuestos WHERE id=?',
      [d.producto_id]
    );

    if (!p.length || p[0].stock <= 0)
      throw new ApiError(400, 'Repuesto no disponible.', {
        producto_id: 'Elige un repuesto disponible.'
      });

    const [result] = await db.execute(
      'INSERT INTO solicitudes_km(usuario_id,producto_id,repuesto_usado,descripcion,entrega) VALUES(?,?,?,?,?)',
      [req.usuario.id, d.producto_id, d.repuesto_usado, d.descripcion, d.entrega]
    );

    res.status(201).json(await find(result.insertId, req.usuario));
  });

  r.patch('/:id/validacion', soloAdmin, async (req, res) => {
    const id = idParam(req.params.id),
          d = reviewData(req.body),
          conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      const [rows] = await conn.execute(
        'SELECT s.*,r.precio,r.stock FROM solicitudes_km s JOIN repuestos r ON r.id=s.producto_id WHERE s.id=? FOR UPDATE',
        [id]
      );

      const s = rows[0];

      if (!s)
        throw new ApiError(404, 'Solicitud no encontrada.');

      if (s.estado !== 'pendiente')
        throw new ApiError(400, 'La solicitud ya fue evaluada.', {
          _form: 'La valoración es definitiva.'
        });

      if (
        d.estado === 'aprobada' &&
        (d.descuento > Number(s.precio) || s.stock <= 0)
      )
        throw new ApiError(400, 'Descuento no válido.', {
          descuento: 'No puede superar el precio actual y el repuesto debe estar disponible.'
        });

      await conn.execute(
        'UPDATE solicitudes_km SET estado=?,condicion=?,descuento=?,observaciones=?,evaluador_id=?,evaluada_en=NOW() WHERE id=?',
        [d.estado, d.condicion, d.descuento, d.observaciones, req.usuario.id, id]
      );

      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    res.json(await find(id, req.usuario));
  });

  r.get('/:id/cotizacion', async (req, res) => {
    const s = await find(idParam(req.params.id), req.usuario);

    if (s.estado !== 'aprobada')
      throw new ApiError(400, 'La solicitud no tiene un descuento aprobado.');

    if (s.stock <= 0)
      throw new ApiError(400, 'El repuesto nuevo está agotado.');

    const precio = Number(s.precio_actual),
          descuento = Math.min(precio, Number(s.descuento));

    res.json({
      solicitud_id: s.id,
      producto_id: s.producto_id,
      producto: s.producto_nombre,
      precio,
      descuento,
      restante: Number((precio - descuento).toFixed(2))
    });
  });

  return r;
}