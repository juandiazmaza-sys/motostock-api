# MotoStock API

API REST del proyecto final MotoStock. Permite registrar usuarios, iniciar sesión, administrar el inventario de repuestos y evaluar solicitudes de descuento del programa KM Verde.

Está desarrollada con Node.js, Express y MySQL. Usa `mysql2/promise` para acceder a la base de datos, `bcrypt` para guardar los hashes de las contraseñas y JWT para autenticar las peticiones.

[Página web de MotoStock en GitHub](https://github.com/juandiazmaza-sys/motostock-front-E)

## Requisitos

- Node.js 22 o posterior y npm.
- MySQL 8.0.16 o posterior, con el servicio encendido.
- MySQL Workbench o la consola de MySQL para ejecutar el archivo SQL.

## Cómo ejecutar la API

1. Descarga o clona este repositorio.
2. Abre `motostock.sql` en MySQL Workbench y ejecuta el archivo completo. El script crea la base de datos `motostock_final`, sus tablas y 12 repuestos iniciales.
3. Abre una terminal en la carpeta que contiene `package.json`. Instala las dependencias y crea tu archivo de configuración. En Windows PowerShell ejecuta:

   ```powershell
   npm ci
   Copy-Item .env.example .env
   ```

   En Linux o macOS, el comando para copiar el archivo es `cp .env.example .env`.

4. Abre `.env` y configura `DB_USER` y `DB_PASSWORD` con las credenciales de tu instalación de MySQL. Usa `DB_NAME=motostock_final`. En `FRONT_ORIGINS` incluye el origen del front-end, por ejemplo `http://localhost:5500`.
5. Genera una clave para firmar los tokens y copia el resultado en `JWT_SECRET` dentro de `.env`:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

6. Enciende la API y deja abierta la terminal:

   ```powershell
   npm start
   ```

7. Abre [la ruta de salud](http://localhost:3000/api/salud). Si la API está conectada a MySQL, verás esta respuesta:

   ```json
   {
     "estado": "ok",
     "baseDeDatos": "mysql"
   }
   ```

La URL base para el front-end y Postman es `http://localhost:3000/api`. El repositorio incluye `.env.example` como plantilla. Las credenciales reales se guardan en el `.env` local.

## Cómo crear una cuenta de administrador

Las cuentas registradas desde la página reciben el rol `cliente`. Para probar el inventario y las validaciones de KM Verde:

1. Inicia el front-end siguiendo las instrucciones de su repositorio.
2. Registra una cuenta desde la página de acceso.
3. Abre otra terminal en la carpeta de la API y ejecuta el siguiente comando con el correo que registraste:

   ```powershell
   npm run admin -- tu-correo@ejemplo.com
   ```

4. Inicia sesión con esa cuenta para entrar al inventario.

El middleware consulta el rol actual del usuario en MySQL en cada petición protegida. Si cambia el rol, el nuevo permiso se aplica incluso cuando el usuario conserva el mismo token. Esto implementa el primer reto opcional del proyecto.

## Endpoints

Todas las rutas de la tabla comienzan por `/api`.

| Método | Ruta | Función | Acceso |
| --- | --- | --- | --- |
| GET | `/salud` | Comprueba la conexión con MySQL | Público |
| POST | `/auth/registro` | Registra una cuenta de cliente | Público |
| POST | `/auth/login` | Inicia sesión y devuelve un token JWT | Público |
| GET | `/auth/me` | Consulta el perfil y el rol actual | Usuario autenticado |
| GET | `/repuestos` | Lista los repuestos | Público |
| GET | `/repuestos/:id` | Consulta un repuesto por ID | Público |
| POST | `/repuestos` | Crea un repuesto | Administrador |
| PUT | `/repuestos/:id` | Reemplaza los datos completos de un repuesto | Administrador |
| PATCH | `/repuestos/:id` | Actualiza los campos enviados, por ejemplo el stock | Administrador |
| DELETE | `/repuestos/:id` | Elimina un repuesto | Administrador |
| POST | `/km-verde` | Registra una solicitud de valoración | Usuario autenticado |
| GET | `/km-verde` | Lista las solicitudes propias o todas para el administrador | Usuario autenticado |
| PATCH | `/km-verde/:id/validacion` | Aprueba o rechaza una solicitud | Administrador |
| GET | `/km-verde/:id/cotizacion` | Consulta el precio, el descuento y el saldo por pagar | Propietario o administrador |

Las peticiones protegidas envían el token de esta forma:

```http
Authorization: Bearer TU_TOKEN
```

La API devuelve `200` en consultas y actualizaciones, `201` al crear un recurso y `204` al eliminarlo. Los datos inválidos devuelven `400`, las credenciales o tokens inválidos devuelven `401`, la falta de permisos devuelve `403` y los recursos inexistentes devuelven `404`.

## Validación por campo

La API devuelve los errores con el nombre de cada campo para que la página pueda mostrar el mensaje debajo del control correspondiente. Por ejemplo, si se envían un nombre vacío y un precio negativo en un `PATCH`, la respuesta incluye ambos errores:

```json
{
  "message": "Revisa los campos del formulario.",
  "errors": {
    "nombre": "Escribe entre 1 y 150 caracteres.",
    "precio": "Ingresa un precio entre 0 y 99.999.999,99."
  }
}
```

## KM Verde

El cliente selecciona un repuesto nuevo y registra la pieza usada que llevará o enviará al taller. Después de inspeccionarla, el administrador registra su condición, las observaciones y el descuento autorizado. El cliente puede consultar cuánto le queda por pagar.

Por ejemplo, si el repuesto nuevo cuesta **$85.000 COP** y se aprueba un descuento de **$15.000 COP**, la cotización muestra un saldo de **$70.000 COP**. El cálculo se realiza en la API.

## Pruebas y colección de Postman

Para ejecutar las pruebas de validación, autenticación y CORS:

```powershell
npm test
```

Para probar el registro, el CRUD, los permisos y KM Verde contra una base de datos MySQL de prueba, configura `.env`, importa el SQL y ejecuta:

```powershell
npm run test:mysql
```

La colección está en `postman/MotoStock.postman_collection.json`. Para usarla:

1. Enciende la API e importa el archivo JSON en Postman.
2. Configura un correo y una contraseña de prueba en las variables de la colección.
3. Ejecuta la petición de registro.
4. Asigna el rol administrador a ese correo con `npm run admin -- tu-correo@ejemplo.com`.
5. Ejecuta la petición de login y continúa con las demás peticiones en orden. La colección guarda el token y los identificadores que necesitan las peticiones siguientes.

## Organización del repositorio

| Ruta | Contenido |
| --- | --- |
| `src/routes/` | Rutas de autenticación, repuestos y KM Verde |
| `src/middlewares/` | Verificación del token, permisos y manejo de errores |
| `src/validaciones.js` | Reglas de validación por campo |
| `src/config.js` y `src/db.js` | Configuración y conexión con MySQL |
| `src/app.js` y `src/server.js` | Configuración de Express y arranque de la API |
| `scripts/admin.js` | Asignación del rol administrador |
| `postman/` | Colección de peticiones |
| `test/` | Pruebas automatizadas |
| `motostock.sql` | Creación de la base de datos y datos iniciales |
| `.env.example` | Plantilla de configuración |