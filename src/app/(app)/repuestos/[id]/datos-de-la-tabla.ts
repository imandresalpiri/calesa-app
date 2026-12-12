import type { LlegadaDelVehiculo, ProveedoresDeItems } from '@/modules/repuestos'

// Lo que la tabla de repuestos muestra además de cada fila: el proveedor, el instante de la lectura (el del servidor) para «hace N días» y lo del proyecto que la hoja «Pedidos» repite en cada una.
export function datosDeLaTabla(d: {
  hoja: { apVenceEl: string | null; llegadaDelVehiculo: LlegadaDelVehiculo | null }
  proveedores: ProveedoresDeItems | null
  zona: string
}) {
  return {
    proveedores: d.proveedores,
    ahora: new Date().toISOString(),
    zona: d.zona,
    apVenceEl: d.hoja.apVenceEl,
    llegadaDelVehiculo: d.hoja.llegadaDelVehiculo,
  }
}
