# Guías con capturas (estilo Scribe)

Una página por rol (Tiendas, Principal, Despacho, Supervisión, Administración): cada paso con su captura y un recuadro naranja donde tocar.

Rehacerlas después de cambiar pantallas:

1. Para que el inventario de las tiendas salga abierto (no en modo lectura), cambiá **temporalmente** en `src/app/(app)/captura/page.tsx`:
   `cerradoInicial={cierreRes.data?.estado === "cerrado"}` →
   `cerradoInicial={process.env.GUIA_CAPTURAS === "1" ? false : cierreRes.data?.estado === "cerrado"}`
   (no subirlo; deshacerlo con `git checkout` al terminar).
2. `GUIA_CAPTURAS=1 npx next dev -p 3456`
3. Copiá `capturas.mjs` a `e2e/` (para que encuentre `playwright`) y corrélo con las contraseñas de las cuentas de prueba (están en `credenciales-demo.txt`, que no se sube):
   `GUIA_CLAVE_TIENDA=… GUIA_CLAVE_PRINCIPAL=… GUIA_CLAVE_DESPACHO=… GUIA_CLAVE_SUPERVISOR=… GUIA_CLAVE_ADMIN=… D=.guias node e2e/capturas.mjs`
   (`SOLO=tiendas,principal` para rehacer solo algunas; `GUIA_CORREO_<ROL>` cambia la cuenta).
   El script **solo mira**: no escribe en ninguna casilla ni confirma nada (la base es la de producción).
4. Mové las `paso-XX.jpg` de cada guía a `.guias/<guia>/img/` y corré `node scripts/guias/armar.mjs .guias`.
5. Publicá cada `.guias/<guia>/guia.html` como Artifact (root = `.guias/<guia>`, files = `img/*.jpg`) en su misma URL.

`.guias/` está en `.git/info/exclude` (las imágenes no van al repo).
