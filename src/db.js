// Importa el cliente MySQL con soporte para promesas.
import mysql from 'mysql2/promise';

// Crea un grupo de conexiones reutilizables.
export const createDb = config => mysql.createPool(config);