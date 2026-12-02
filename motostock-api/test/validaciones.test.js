import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authData, productData, reviewData } from '../src/validaciones.js';

test('Devuelve errores independientes por cada campo', () => {
  // La misma respuesta debe incluir los campos inválidos y el código que falta.
  assert.throws(
    () => productData({ nombre: '', precio: -1, stock: -2 }),
    e =>
      e.status === 400 &&
      !!e.errors.nombre &&
      !!e.errors.precio &&
      !!e.errors.stock &&
      !!e.errors.codigo
  );
});

test('PATCH permite un campo, PUT exige todos', () => {
  // El segundo argumento activa la validación parcial usada por PATCH.
  assert.deepEqual(productData({ stock: 2 }, true), { stock: 2 });

  // En un PUT, enviar solo el stock genera errores por los campos obligatorios.
  assert.throws(
    () => productData({ stock: 2 }),
    e => e.status === 400 && !!e.errors.nombre
  );

  // Un PATCH vacío genera un error general del formulario.
  assert.throws(
    () => productData({}, true),
    e => !!e.errors._form
  );
});

test('Impide modificar campos no autorizados y números inválidos', () => {
  // Cada caso debe devolver 400. El stock exige un entero y el precio admite hasta dos decimales.
  for (const d of [
    { id: 8 },
    { stock: 1.5 },
    { stock: null },
    { precio: '500' },
    { precio: 1.001 }
  ]) {
    assert.throws(
      () => productData(d, true),
      e => e.status === 400
    );
  }
});

test('No permite registrar un rol admin ni truncar contraseñas bcrypt', () => {
  // El registro debe rechazar el campo rol para impedir que el cliente se asigne permisos.
  assert.throws(
    () => authData({
      nombre: 'Juan',
      email: 'juan@example.com',
      password: 'Password123',
      rol: 'admin'
    }, true),
    e => !!e.errors.rol
  );

  // Estos 20 emojis ocupan 80 bytes en UTF-8. Se comprueban tanto el límite de 72 bytes como el correo inválido.
  assert.throws(
    () => authData({
      nombre: 'Juan',
      email: 'mal',
      password: '😀'.repeat(20)
    }, true),
    e => !!e.errors.password && !!e.errors.email
  );
});

test('La valoración rechazada no otorga descuento', () => {
  // En KM Verde, rechazar el repuesto usado exige dejar el descuento en cero.
  assert.throws(
    () => reviewData({
      estado: 'rechazada',
      condicion: 'No apto',
      descuento: 100,
      observaciones: 'No sirve.'
    }),
    e => !!e.errors.descuento
  );
});