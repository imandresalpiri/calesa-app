// La preferencia de la ayuda al cotizar repuestos (`repuestos.cotizar.ayuda`), que guarda la hoja de una cotización de repuestos. Sólo `src/app` importa
// este archivo (`.claude/rules/modulos.md`). Va aparte de `client.ts` a propósito: ese barril trae `VistasGuardadas` y las marcas de «visto», ≈ 4 KB gz
// de más en la hoja; acá sólo viajan la acción y la clave.
export { guardarPreferencia } from '../features/perfil/actions/guardar-preferencia'
export { CLAVE_DE_LA_AYUDA_AL_COTIZAR_REPUESTOS } from '../entities/preferencias'
