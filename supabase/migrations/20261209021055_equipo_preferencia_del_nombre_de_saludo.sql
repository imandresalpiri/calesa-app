-- El nombre de saludo (docs/GLOSARIO.md › «Nombre de saludo»): con qué nombre saluda la barra superior a la persona que lo eligió en
-- /perfil. Un texto de 1 a 20 caracteres, sin espacios en los bordes; sin fila, sale del nombre del perfil.
alter table public.preferencias_usuario add constraint preferencias_saludo_nombre_valida check (
  clave <> 'saludo.nombre'
  or (jsonb_typeof(valor) = 'string'
      and char_length(valor #>> '{}') between 1 and 20
      and (valor #>> '{}') = btrim(valor #>> '{}'))
);
