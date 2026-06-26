const express = require('express');
const pool = require('./db');
const app = express();

// Para que Express entienda JSON
app.use(express.json());

// Para permitir peticiones desde Angular
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Hola mundo
app.get('/hola-mundo', (req, res) => {
  res.send('Hello World! - API Préstamos')
});

/*
CREATE TABLE prestamos (
  id SERIAL PRIMARY KEY,
  usuario_id INT NOT NULL,
  libro_id INT NOT NULL,
  fecha_prestamo DATE NOT NULL DEFAULT CURRENT_DATE
);
*/

// --- RUTAS ---

// 1. OBTENER TODOS LOS PRÉSTAMOS
app.get('/prestamos', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM prestamos');
    res.json(resultado.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. OBTENER UN PRÉSTAMO POR ID
app.get('/prestamos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('SELECT * FROM prestamos WHERE id = $1', [id]);
    if (resultado.rows.length === 0)
      return res.status(404).json({ error: 'Préstamo no encontrado' });
    res.json(resultado.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. CREAR UN PRÉSTAMO
// Nota: Si no envías "fecha_prestamo", la base de datos usará la fecha actual por defecto.
app.post('/prestamos', async (req, res) => {
  try {
    const { usuario_id, libro_id, fecha_prestamo } = req.body;
    
    // Si viene la fecha en el body la usamos, si no, dejamos que actúe el DEFAULT de la BD
    const query = fecha_prestamo 
      ? 'INSERT INTO prestamos (usuario_id, libro_id, fecha_prestamo) VALUES ($1, $2, $3) RETURNING *'
      : 'INSERT INTO prestamos (usuario_id, libro_id) VALUES ($1, $2) RETURNING *';
    
    const params = fecha_prestamo ? [usuario_id, libro_id, fecha_prestamo] : [usuario_id, libro_id];
    
    const nuevoPrestamo = await pool.query(query, params);
    res.status(201).json(nuevoPrestamo.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. ELIMINAR UN PRÉSTAMO
app.delete('/prestamos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM prestamos WHERE id = $1', [id]);
    res.json({ mensaje: 'Préstamo eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. ACTUALIZAR UN PRÉSTAMO DE MANERA TOTAL (PUT)
app.put('/prestamos/:id', async (req, res) => {
  const { id } = req.params;
  const { usuario_id, libro_id, fecha_prestamo } = req.body;
  try {
    const query = 'UPDATE prestamos SET usuario_id = $1, libro_id = $2, fecha_prestamo = $3 WHERE id = $4 RETURNING *';
    const resultado = await pool.query(query, [usuario_id, libro_id, fecha_prestamo, id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Préstamo no encontrado' });
    }
    res.json({ mensaje: 'Actualizado con éxito', prestamo: resultado.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. ACTUALIZAR UN PRÉSTAMO DE MANERA PARCIAL (PATCH)
app.patch('/prestamos/:id', async (req, res) => {
  const { id } = req.params;
  const campos = req.body;
  if (Object.keys(campos).length === 0) {
    return res.status(400).json({ error: 'No se enviaron campos para actualizar' });
  }
  try {
    const llaves = Object.keys(campos);
    const valores = Object.values(campos);
    const setQuery = llaves
      .map((llave, index) => `${llave} = $${index + 1}`)
      .join(', ');
    const query = `UPDATE prestamos SET ${setQuery} WHERE id = $${llaves.length + 1} RETURNING *`;
    const resultado = await pool.query(query, [...valores, id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Préstamo no encontrado' });
    }
    res.json({
      mensaje: 'Campo(s) actualizado(s) con éxito',
      prestamo: resultado.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => {
  console.log(`API Préstamos corriendo en http://localhost:${PORT}`);
});
