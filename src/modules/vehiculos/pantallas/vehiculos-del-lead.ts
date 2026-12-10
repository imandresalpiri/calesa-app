// Pantalla: lo que la ficha de un lead (`/leads/[id]`) dibuja de «Vehículos»: el bloque (Relacionados del lead, con su lupa) y la gestión al pie (la compone `app/`: `leads` no importa `vehiculos`). Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`): reexporta lo que esa pantalla dibuja y nada más.
export { RelacionadosDelLeadCliente } from '../features/relacionados/components/relacionados-del-lead-cliente'
export { GestionDeVehiculosDelLead } from '../features/vinculo/components/gestion-de-vehiculos-del-lead'
