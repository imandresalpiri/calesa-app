// El mensaje de un `git commit` pasa por commitlint antes del pre-commit (`bloquear-mensaje.sh`). `ARCHIVO_BUENO` y `ARCHIVO_MALO` se
// reemplazan por archivos temporales de la prueba (un mensaje que commitlint acepta y otro que no).
const TITULO_LARGO =
  'feat(leads): ' + 'verificar el teléfono al tipear en todas las pantallas '.repeat(2).trim()
const LINEA_LARGA = 'palabra '.repeat(30).trim()

export const BLOQUEA_MENSAJE = [
  // el título: largo (72), mayúscula, scope que no está, sin tipo
  `git commit -m '${TITULO_LARGO}'`,
  `git commit -m "feat(leads): Verificar el teléfono"`,
  "git commit -m 'feat(zzz): verificar el teléfono'",
  "git commit -m 'verificar el teléfono'",
  "git commit -m 'feat(leads): verificar el teléfono.'",
  // el cuerpo: una línea de más de 100
  `git commit -m 'feat(leads): verificar el teléfono' -m '${LINEA_LARGA}'`,
  `git commit -m "feat(leads): verificar el teléfono

${LINEA_LARGA}"`,
  // varias formas de pasarlo
  "git commit -am 'feat(zzz): verificar el teléfono'",
  "git commit --message='feat(zzz): verificar el teléfono'",
  "git commit --message 'feat(zzz): verificar el teléfono'",
  "git commit --amend -m 'feat(zzz): verificar el teléfono'",
  "git -C . commit -m 'feat(zzz): verificar el teléfono'",
  "git add -A && git commit -m 'feat(zzz): verificar el teléfono' && git status",
  "git add -A; git commit -m 'feat(zzz): verificar el teléfono'",
  "git commit -m 'feat(leads): bien hecho' && git commit -m 'feat(zzz): mal'",
  'git commit -F ARCHIVO_MALO',
  'git commit -FARCHIVO_MALO',
  'git commit --file=ARCHIVO_MALO',
  // el heredoc: el de `-F -` y el de `-m "$(cat <<'EOF' …)"`
  "git commit -F - <<'EOF'\nfeat(zzz): verificar el teléfono\n\ncuerpo\nEOF",
  'git commit -F - <<EOF\nfeat(leads): Verificar el teléfono\nEOF',
  `git commit -m "$(cat <<'EOF'\n${TITULO_LARGO}\n\ncuerpo\n\nCo-Authored-By: Alguien <a@ejemplo.test>\nEOF\n)"`,
  `git commit -m "$(cat <<'EOF'\nfeat(zzz): verificar el teléfono\nEOF\n)" && git status`,
]

export const PASA_MENSAJE = [
  // un mensaje que commitlint acepta
  "git commit -m 'feat(leads): verificar el teléfono al tipear'",
  'git commit -m "fix(app): corregir el título"',
  "git commit -m 'feat(leads): verificar el teléfono' -m 'Un cuerpo corto.'",
  "git commit -am 'feat(leads): verificar el teléfono'",
  'git commit -F ARCHIVO_BUENO',
  "git commit -F - <<'EOF'\nfeat(leads): verificar el teléfono\n\ncuerpo\nEOF",
  `git commit -m "$(cat <<'EOF'\nfeat(leads): verificar el teléfono\n\ncuerpo\n\nCo-Authored-By: Alguien <a@ejemplo.test>\nEOF\n)"`,
  // lo que no se puede leer sin ejecutar algo
  'git commit',
  'git commit --amend',
  'git commit --amend --no-edit',
  'git commit -a',
  'git commit -m "$MENSAJE"',
  'git commit -m "$(date)"',
  'git commit -m "`date`"',
  'git commit -F "$ARCHIVO"',
  'git commit -F /no/existe/mensaje.txt',
  'git commit -F -',
  'echo hola | git commit -F -',
  'git commit -F /dev/stdin',
  'git commit -C HEAD',
  'git commit --fixup HEAD',
  'git commit -m "feat(zzz): mal" -F ARCHIVO_MALO',
  // un archivo que el mismo comando escribe: el que había antes no es el mensaje
  'echo "feat(leads): bien hecho" > ARCHIVO_MALO && git commit -F ARCHIVO_MALO',
  "cat > ARCHIVO_MALO <<'EOF'\nfeat(leads): bien hecho\nEOF\ngit commit -F ARCHIVO_MALO",
  // no es un commit
  "echo 'feat(zzz): mal' && git status",
  "git log --grep 'feat(zzz): mal'",
  'git commit-tree HEAD',
]
