import {
  ActivityIcon,
  ChartColumnIcon,
  DatabaseIcon,
  SettingsIcon,
  UserRoundIcon,
  type LucideIcon,
} from 'lucide-react'

// El ícono de cada acceso de la zona «usuario» del menú del perfil (`navegacion.ts`), por su clave. Aparte de `NAVEGACION`: el menú es un Client Component y esa
// lista (con todas las entradas) no viaja con él; `iconos-del-usuario.test.ts` compara las claves.
export const ICONO_DE_ENTRADA_DEL_USUARIO: Readonly<Record<string, LucideIcon>> = {
  perfil: UserRoundIcon,
  tablero: ChartColumnIcon,
  configuracion: SettingsIcon,
  actividad: ActivityIcon,
  datos: DatabaseIcon,
}
