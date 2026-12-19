# Base de datos `sorteos`

| Archivo | Para qué |
|---|---|
| `01_esquema.sql` | Crea la base y sus tablas. No borra datos |
| `02_datos_iniciales.sql` | Usuarios del portal. Si ya existen no los cambia |
| `03_premios_evento.sql` | Premios del evento (Festival de las Estrellas) para el inventario. Se ejecuta a mano, una vez, antes de crear sorteos |

El acceso directo de la API ejecuta los dos, en ese orden, si la base no existe.
