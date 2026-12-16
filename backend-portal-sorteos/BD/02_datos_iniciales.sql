-- Usuarios del portal. Si ya existen no se modifican.
-- admin y sorteos entran con contraseña; los demás, solo eligiendo el rol.
USE sorteos;

INSERT IGNORE INTO usuarios (nombre_usuario, hash_contrasena, rol) VALUES
    ('admin', '$2b$12$otqoAiEF6G3lwHSeF5bJmO5ou8w3LEQXCx0jiy9s3Mb8rDQF/snDu', 'admin'),
    ('auditoria', '', 'auditoria'),
    ('tesoreria', '', 'tesoreria'),
    ('sorteos', '$2b$12$tmwE0UAAsg2typS.gQrAPuUs5omc9RS77qghZ4tZkE65mpZ9wU46u', 'sorteos');
