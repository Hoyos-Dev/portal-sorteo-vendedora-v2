-- Pagar ganador
UPDATE ganadores
SET estado_proceso = 'pagado',
    fecha_pago = NOW(),
    usuario_pagador_id = %s,
    metodo_pago = %s,
    numero_comprobante = %s
WHERE ganador_id = %s
