/**
 * Conector entre la página de registro diario (GitHub) y la hoja de Google · muttto
 * Guarda cada día de cada comercial en la pestaña "Registros" de la hoja
 * "Seguimiento actividad comercial". Las pestañas de cada comercial leen de ahí.
 */

// ── Ajustes ──────────────────────────────────────────────────────────────
const SHEET_ID = '1dWKel_kY21x9w8lWsRyAdZZ-pwy5miQy39RnXzFat7I';
const HOJA_REGISTROS = 'Registros';
const PESTANAS_QUE_NO_SON_COMERCIALES = ['Resumen equipo', 'Plantilla', 'Registros'];

// Orden de las columnas C:T de "Registros" (no cambiar sin cambiar la hoja)
const CAMPOS = ['v_c', 'v_nc', 'va_c', 'va_nc', 'ra_c', 'ra_nc', 'rr_c', 'rr_nc', 'pa', 'pr',
                'pp', 'ap', 'cp', 'cv', 'ca', 'pt', 'imp', 'dv'];

// ── API para la página de GitHub ─────────────────────────────────────────
// GET  ?action=iniciar
// GET  ?action=leerDia&comercial=Jose&fecha=2026-12-10
// POST {"action":"guardarDia","comercial":"Jose","fecha":"2026-12-10","valores":{...}}
function doGet(e) {
  return responder_(() => {
    const p = (e && e.parameter) || {};
    if (p.action === 'iniciar') return iniciar();
    if (p.action === 'leerDia') return leerDia(p.comercial, p.fecha);
    return { estado: 'Conector de actividad comercial funcionando' };
  });
}

function doPost(e) {
  return responder_(() => {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.action === 'guardarDia') return guardarDia(b.comercial, b.fecha, b.valores);
    throw new Error('Acción no válida.');
  });
}

function responder_(fn) {
  let salida;
  try { salida = { ok: true, data: fn() }; }
  catch (err) { salida = { ok: false, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(salida))
    .setMimeType(ContentService.MimeType.JSON);
}

function iniciar() {
  return { comerciales: comerciales_() };
}

function leerDia(comercial, fecha) {
  comprobarComercial_(comercial);
  comprobarFecha_(fecha);
  const hoja = hojaRegistros_();
  const fila = buscarFila_(hoja, comercial, fecha);
  let valores = null, actualizado = null;
  if (fila) {
    const datos = hoja.getRange(fila, 3, 1, CAMPOS.length + 1).getValues()[0];
    valores = {};
    CAMPOS.forEach((c, i) => valores[c] = Number(datos[i]) || 0);
    const t = datos[CAMPOS.length];
    if (t instanceof Date) actualizado = Utilities.formatDate(t, zona_(), "dd/MM 'a las' HH:mm");
  }
  return { valores: valores, actualizado: actualizado, mes: resumenMes_(hoja, comercial, fecha) };
}

function guardarDia(comercial, fecha, valores) {
  comprobarComercial_(comercial);
  comprobarFecha_(fecha);
  const numeros = CAMPOS.map(c => {
    const n = Number(String(valores && valores[c] != null ? valores[c] : 0).replace(',', '.'));
    if (!isFinite(n) || n < 0) throw new Error('Revisa los números: no pueden ser negativos.');
    return c === 'imp' ? Math.round(n * 100) / 100 : Math.round(n);
  });
  const dia = Utilities.parseDate(fecha, zona_(), 'yyyy-MM-dd');
  const fila = [dia, comercial].concat(numeros, [new Date()]);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const hoja = hojaRegistros_();
    const existente = buscarFila_(hoja, comercial, fecha);
    if (existente) {
      hoja.getRange(existente, 1, 1, fila.length).setValues([fila]);
    } else {
      hoja.appendRow(fila);
    }
    SpreadsheetApp.flush();
    return { ok: true, nuevo: !existente, mes: resumenMes_(hoja, comercial, fecha) };
  } finally {
    lock.releaseLock();
  }
}

// ── Utilidades ───────────────────────────────────────────────────────────
let libroCache_ = null;
function libro_() { return libroCache_ || (libroCache_ = SpreadsheetApp.openById(SHEET_ID)); }
function zona_() { return libro_().getSpreadsheetTimeZone(); }

function hojaRegistros_() {
  const h = libro_().getSheetByName(HOJA_REGISTROS);
  if (!h) throw new Error('No encuentro la pestaña "' + HOJA_REGISTROS + '" en la hoja.');
  return h;
}

function comerciales_() {
  return libro_().getSheets().map(s => s.getName())
    .filter(n => PESTANAS_QUE_NO_SON_COMERCIALES.indexOf(n) < 0);
}

function comprobarComercial_(c) {
  if (comerciales_().indexOf(c) < 0) throw new Error('Ese comercial no está en la hoja.');
}
function comprobarFecha_(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(f))) throw new Error('Fecha no válida.');
}

function textoFecha_(v) {
  return v instanceof Date ? Utilities.formatDate(v, zona_(), 'yyyy-MM-dd') : String(v);
}

function buscarFila_(hoja, comercial, fecha) {
  const ultima = hoja.getLastRow();
  if (ultima < 2) return null;
  const datos = hoja.getRange(2, 1, ultima - 1, 2).getValues();
  for (let i = 0; i < datos.length; i++) {
    if (datos[i][1] === comercial && textoFecha_(datos[i][0]) === fecha) return i + 2;
  }
  return null;
}

function resumenMes_(hoja, comercial, fecha) {
  const mes = fecha.slice(0, 7);
  const ultima = hoja.getLastRow();
  const r = { dias: 0, visitas: 0, atendidas: 0, agendadas: 0, realizadas: 0, pedidos: 0, importe: 0 };
  if (ultima < 2) return r;
  const datos = hoja.getRange(2, 1, ultima - 1, 2 + CAMPOS.length).getValues();
  datos.forEach(f => {
    if (f[1] !== comercial || textoFecha_(f[0]).slice(0, 7) !== mes) return;
    const v = {};
    CAMPOS.forEach((c, i) => v[c] = Number(f[i + 2]) || 0);
    r.dias++;
    r.visitas += v.v_c + v.v_nc;
    r.atendidas += v.va_c + v.va_nc;
    r.agendadas += v.ra_c + v.ra_nc;
    r.realizadas += v.rr_c + v.rr_nc;
    r.pedidos += v.pp;
    r.importe += v.imp;
  });
  return r;
}
