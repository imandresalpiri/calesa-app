// La portada de cada vehículo de la demo: un dibujo con su color y su carrocería (no hay fotos reales en el repo), pasado a WebP
// con `sharp` en los dos tamaños de la app y registrado como lo hace la pantalla: los objetos por hash en el bucket `vehiculos`
// y `vehiculo_fotos_agregar()`, con la sesión del dueño. Un vehículo que ya tiene fotos no se toca.
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const ANCHO = 1280
const ALTO = 960
const ANCHO_DE_LA_MINIATURA = 480

const PINTURA = {
  Blanco: '#f4f5f7',
  Gris: '#7c838d',
  Plata: '#b9bfc7',
  Negro: '#25282e',
  Azul: '#2f5f9e',
  Rojo: '#b23a35',
}

// El contorno de la carrocería, visto de lado, y sus vidrios.
const CARROCERIAS = {
  SUV: {
    cuerpo: 'M150 660V540L270 515L390 370H870L1010 515L1130 550V660Z',
    vidrios: 'M345 505L420 405H620V505ZM650 405H845L950 505H650Z',
  },
  Pickup: {
    cuerpo: 'M150 660V540L260 515L370 370H690L730 520H1130V660Z',
    vidrios: 'M335 505L400 405H530V505ZM560 405H665L690 505H560Z',
  },
  Sedán: {
    cuerpo: 'M150 660V560L330 525L460 400H800L940 525L1130 555V660Z',
    vidrios: 'M420 515L490 430H625V515ZM655 430H780L880 515H655Z',
  },
}

/** @param {Record<string, unknown>} atributos */
export function dibujoDeDemo({ color, carroceria }) {
  const pintura = PINTURA[String(color)] ?? PINTURA.Gris
  const forma = CARROCERIAS[String(carroceria)] ?? CARROCERIAS.SUV
  const rueda = (x) =>
    `<circle cx="${x}" cy="660" r="95" fill="#1b1d21"/><circle cx="${x}" cy="660" r="42" fill="#aab0b8"/>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}" viewBox="0 0 ${ANCHO} ${ALTO}">`,
    `<rect width="${ANCHO}" height="${ALTO}" fill="#dbe4ee"/>`,
    `<rect y="720" width="${ANCHO}" height="240" fill="#9aa4b1"/>`,
    `<path d="${forma.cuerpo}" fill="${pintura}" stroke="#1b1d21" stroke-width="8" stroke-linejoin="round"/>`,
    `<path d="${forma.vidrios}" fill="#34475c"/>`,
    rueda(350),
    rueda(930),
    '</svg>',
  ].join('')
}

async function fotoDeDemo(atributos) {
  const dibujo = Buffer.from(dibujoDeDemo(atributos))
  const completa = await sharp(dibujo).webp().toBuffer()
  const miniatura = await sharp(dibujo).resize(ANCHO_DE_LA_MINIATURA).webp().toBuffer()
  return { completa, miniatura }
}

const hashDe = (contenido) => createHash('sha256').update(contenido).digest('hex')

// El nombre es el hash del contenido: subir de nuevo lo que ya está no es un error.
async function subir(cliente, carpeta, contenido) {
  const ruta = `${carpeta}/${hashDe(contenido)}.webp`
  const { error } = await cliente.storage
    .from('vehiculos')
    .upload(ruta, contenido, { contentType: 'image/webp', cacheControl: '31536000', upsert: false })
  if (error && !/exists|duplicate/i.test(error.message)) throw new Error(error.message)
  return ruta
}

export async function sembrarPortadas({ dueno, vehiculos, r }) {
  for (const v of vehiculos) {
    try {
      const previas = await dueno.cliente
        .from('vehiculos_imagenes')
        .select('id')
        .eq('vehiculo_id', v.id)
        .limit(1)
      if (previas.error) throw new Error(previas.error.message)
      if (previas.data.length) continue
      const { completa, miniatura } = await fotoDeDemo(v.atributos)
      const foto = {
        hash: hashDe(completa),
        ruta: await subir(dueno.cliente, v.id, completa),
        ruta_miniatura: await subir(dueno.cliente, v.id, miniatura),
        ancho: ANCHO,
        alto: ALTO,
        bytes: completa.length,
        es_portada: true,
      }
      const { error } = await dueno.cliente.rpc('vehiculo_fotos_agregar', {
        p_vehiculo: v.id,
        p_fotos: [foto],
      })
      if (error) throw new Error(error.message)
      r.portadas++
    } catch (error) {
      r.fallos.push(`portada de ${v.datos.titulo}: ${error.message}`)
    }
  }
}
