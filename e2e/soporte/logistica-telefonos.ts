// El terreno de los teléfonos del cliente en la unidad (docs/GLOSARIO.md › «Teléfonos del cliente»): dos orígenes `e2e_…` con una fase de logística cada uno,
// un vehículo en cada fase vinculado a un lead de la dueña (el de O1 con dos teléfonos extra) y dos personas de logística sin `leads.ver`: una sin la clave
// y otra con `logistica.cliente_telefonos.ver` sólo en O1 (las dos ven la unidad en O1; la de la clave, también en O2).
import { CONTRASENA } from './alta'
import { admin, correoDePrueba, crearPersona, darRolDePrueba, PREFIJO_ROL_E2E } from './base'
import { PREFIJO_DE_LEAD_E2E, borrarLeadsDePrueba, crearLead, vincular } from './leads'
import { codigoDePaisDeLaEmpresa, telefonoAlAzar } from './leads-alta'
import { ponerExtras } from './leads-ficha'
import { crearFase } from './logistica'
import { PREFIJO_CLAVE_E2E, borrarOrigenes, crearOrigenDePrueba } from './origenes'
import { borrarVehiculosDe } from './vehiculos'
import { borrarFasesDe } from './vitrina'

export type UnidadConCliente = {
  id: string
  titulo: string
  origen: string
  cliente: string
  // Los números como los guarda la base (con el código de país) y como se muestran (`+591 7…`), en el orden de la base: el principal y los extras.
  telefonos: { numero: string; mostrado: string }[]
}

export type TerrenoDeTelefonos = {
  enO1: UnidadConCliente
  enO2: UnidadConCliente
  sinLaClave: string
  conLaClave: string
}

const claves = (proyecto: string) => [`tel_cliente_1_${proyecto}`, `tel_cliente_2_${proyecto}`]

async function unidadConCliente(
  proyecto: string,
  n: 1 | 2,
  duena: string,
  extras: (string | null)[],
): Promise<UnidadConCliente & { origenId: string }> {
  const clave = claves(proyecto)[n - 1] ?? ''
  const origen = await crearOrigenDePrueba(`E2E Teléfonos ${String(n)} ${proyecto}`, clave)
  const fase = await crearFase(origen.id, `Aduana ${String(n)} ${proyecto}`)
  const codigo = await codigoDePaisDeLaEmpresa()
  const telefonos = [null, ...extras].map(() => {
    const nacional = telefonoAlAzar()
    return { numero: `${codigo}${nacional}`, mostrado: `+${codigo} ${nacional}` }
  })
  const [principal, ...resto] = telefonos
  const nombre = `Cliente ${String(n)} ${proyecto}`
  const leadId = await crearLead({ nombre, telefono: principal?.numero ?? '', deQuien: duena })
  // Uno por vez, como los agrega la ficha: la base los ordena por (creado_en, id), y en un mismo insert comparten `creado_en` y el orden
  // quedaría al azar del uuid.
  for (const [i, t] of resto.entries()) {
    await ponerExtras(leadId, [{ telefono: t.numero, etiqueta: extras[i] ?? null }])
  }
  const titulo = `E2E Prado con cliente ${String(n)} ${proyecto}`
  const { data, error } = await admin()
    .from('vehiculos')
    .insert({ origen_id: origen.id, titulo, fase_id: fase.id })
    .select('id')
    .single<{ id: string }>()
  if (error) throw new Error(`No se pudo cargar el vehículo: ${error.message}`)
  await vincular(data.id, leadId)
  return {
    id: data.id,
    titulo,
    origen: origen.nombre,
    origenId: origen.id,
    cliente: `${PREFIJO_DE_LEAD_E2E}${nombre}`,
    telefonos,
  }
}

async function personaDeLogistica(
  proyecto: string,
  etiqueta: string,
  permisos: { clave: string; origenId: string }[],
): Promise<string> {
  const email = correoDePrueba(`${etiqueta}-telefonos-${proyecto}`)
  await crearPersona({
    email,
    contrasena: CONTRASENA,
    nombre: `Logística ${etiqueta} teléfonos`,
    invitada: true,
  })
  await darRolDePrueba({
    email,
    rol: {
      nombre: `${PREFIJO_ROL_E2E}${etiqueta} teléfonos ${proyecto}`,
      clave: `e2e_${etiqueta.replace(/-/g, '_')}_telefonos_${proyecto}`,
    },
    permisos,
  })
  return email
}

const verLaUnidad = (origenId: string) =>
  ['logistica.ver', 'vehiculos.ver'].map((clave) => ({ clave, origenId }))

export async function sembrarTelefonosDelCliente(
  proyecto: string,
  duena: string,
): Promise<TerrenoDeTelefonos> {
  const { origenId: o1, ...enO1 } = await unidadConCliente(proyecto, 1, duena, ['Oficina', null])
  const { origenId: o2, ...enO2 } = await unidadConCliente(proyecto, 2, duena, [])
  return {
    enO1,
    enO2,
    sinLaClave: await personaDeLogistica(proyecto, 'sin-clave', verLaUnidad(o1)),
    conLaClave: await personaDeLogistica(proyecto, 'con-clave', [
      ...verLaUnidad(o1),
      ...verLaUnidad(o2),
      { clave: 'logistica.cliente_telefonos.ver', origenId: o1 },
    ]),
  }
}

// Quita lo que `sembrarTelefonosDelCliente` creó: los vehículos, los leads de prueba, las fases y los orígenes, en ese orden. Las personas y los roles
// los limpia el spec con `borrarPersonasDePrueba` y `borrarRolesDePrueba`.
export async function borrarTelefonosDelCliente(proyecto: string): Promise<void> {
  const deLosOrigenes = claves(proyecto).map((clave) => `${PREFIJO_CLAVE_E2E}${clave}`)
  await borrarVehiculosDe(deLosOrigenes)
  await borrarLeadsDePrueba()
  await borrarFasesDe(deLosOrigenes)
  await borrarOrigenes(deLosOrigenes)
}
