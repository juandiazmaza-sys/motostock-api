// Guarda el estado HTTP, el mensaje y los errores por campo.
export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// Lanza un error 400 si el formulario tiene campos inválidos.
export const invalid = errors => {
  if (Object.keys(errors).length)
    throw new ApiError(400, 'Revisa los campos del formulario.', errors);
};

// Valida que el ID sea un entero positivo seguro y lo devuelve como número.
export function idParam(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value)))
    throw new ApiError(400, 'Identificador inválido.', {
      id: 'Debe ser un entero positivo.'
    });

  return Number(value);
}