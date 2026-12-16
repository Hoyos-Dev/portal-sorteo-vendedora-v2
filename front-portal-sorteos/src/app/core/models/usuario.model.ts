export type Rol = 'auditoria' | 'tesoreria' | 'sorteos' | 'admin';

export interface User {
  role: Rol;
  roleLabel: string;
  username: string;
}

export interface LoginResponse {
  access_token: string;
  usuario: {
    nombre_usuario: string;
    rol: Rol;
  };
}
