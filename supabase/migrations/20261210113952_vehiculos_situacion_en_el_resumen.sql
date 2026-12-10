-- El bloque «Vehículos» de la ficha del lead muestra la situación de cada vehículo: el resumen la lleva, con la fase (su nombre y su color).
-- Sigue siendo invocadora: `fases` se lee entera con sesión. La fase sale por su clave primaria, una por fila del resumen.
create or replace function public._vehiculo_resumen(v public.vehiculos) returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', v.id, 'numero', v.numero, 'titulo', v.titulo, 'actualizado_en', v.actualizado_en,
    'origen_id', v.origen_id, 'origen_nombre', (select o.nombre from public.origenes o where o.id = v.origen_id),
    'portada', (select i.ruta_miniatura from public.vehiculos_imagenes i where i.vehiculo_id = v.id and i.es_portada limit 1),
    'situacion', v.situacion,
    'fase', (select jsonb_build_object('nombre', f.nombre, 'color', f.color) from public.fases f where f.id = v.fase_id),
    'editable', public.puede_vehiculo(v.id, 'vehiculos.editar'));
$$;
