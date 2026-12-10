# Registro de actividad comercial · muttto

Página para el móvil donde cada comercial apunta su actividad del día. Los datos se guardan en la hoja de Google **Seguimiento actividad comercial** (pestaña *Registros*). Las pestañas de cada comercial y el resumen del equipo se rellenan solos a partir de ahí.

- Página: https://eargemiporres-pixel.github.io/RegistroTracker-Raport/
- Conector con la hoja: `apps-script/Code.gs` (se pega una vez en la hoja, en Extensiones → Apps Script).
- La dirección del conector va en `config.js`.

## Conectar la página con la hoja (una sola vez)

1. Abre la hoja y ve a **Extensiones → Apps Script**.
2. Borra lo que haya en `Código.gs` y pega el contenido de `apps-script/Code.gs`. Guarda.
3. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**. Pulsa Implementar y acepta los permisos.
4. Copia la URL que termina en `/exec` y ponla en `config.js`, en `API_URL`.

## Cambios en el conector

Si se cambia `Code.gs`, hay que pegarlo de nuevo y hacer **Implementar → Gestionar implementaciones → Editar → Nueva versión**. Así la URL no cambia.

## Comerciales

El desplegable de la página muestra todas las pestañas de la hoja salvo *Resumen equipo*, *Plantilla* y *Registros*. Para añadir un comercial: duplica *Plantilla*, ponle su nombre y escríbelo también en la celda B2.
