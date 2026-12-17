// ===== Almacenamiento =====
// Estructura guardada en localStorage:
// { ciudades: ["Quito", "Ambato"], matriz: [[0, 130], [130, 0]], conexiones: [{a, b, km}] }
// matriz[fila = ida][columna = llegada] = distancia | null (sin conexión) | 0 (misma ciudad)
const CLAVE = "datosRutas";

const navegacion = performance.getEntriesByType("navigation")[0];
if (navegacion && navegacion.type === "reload") {
  localStorage.removeItem(CLAVE);
}

function cargarDatos() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado) return JSON.parse(guardado);
  } catch (e) { /* si falla, se empieza vacío */ }
  return { ciudades: [], matriz: [], conexiones: [] };
}

function guardarDatos(datos) {
  localStorage.setItem(CLAVE, JSON.stringify(datos));
}

// Normaliza el nombre para comparar: "quito", "Quito " y "QUITO" son la misma ciudad
function normalizar(texto) {
  return texto.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function buscarIndice(datos, nombre) {
  const clave = normalizar(nombre);
  return datos.ciudades.findIndex(c => normalizar(c) === clave);
}

// Agrega la ciudad si no existe y expande la matriz (nueva fila y nueva columna)
function obtenerOCrearCiudad(datos, nombre) {
  let i = buscarIndice(datos, nombre);
  if (i !== -1) return i;

  datos.ciudades.push(nombre.trim());
  const n = datos.ciudades.length;
  datos.matriz.forEach(fila => fila.push(null));        // nueva columna
  datos.matriz.push(new Array(n).fill(null));           // nueva fila
  datos.matriz[n - 1][n - 1] = 0;                       // diagonal: misma ciudad = 0
  return n - 1;
}

// ===== Elementos =====
const inputLlegada = document.getElementById("llegada");
const inputIda = document.getElementById("ida");
const inputDistancia = document.getElementById("distancia");
const mensaje = document.getElementById("mensaje");
const bloqueLista = document.getElementById("bloqueLista");
const listaCiudades = document.getElementById("listaCiudades");

function mostrarMensaje(texto, tipo) {
  mensaje.className = "alert alert-" + tipo;
  mensaje.textContent = texto;
}

function ocultarMensaje() {
  mensaje.className = "alert d-none";
}

// ===== Lista =====
function pintarLista() {
  const datos = cargarDatos();
  listaCiudades.innerHTML = "";
  datos.conexiones.forEach(c => {
    const li = document.createElement("li");
    li.textContent = c.a + " \u2194 " + c.b + ": " + c.km + " km";
    listaCiudades.appendChild(li);
  });
  bloqueLista.classList.toggle("d-none", datos.conexiones.length === 0);
}

// ===== Guardar =====
function guardar() {
  const llegada = inputLlegada.value.trim();
  const ida = inputIda.value.trim();
  const km = parseFloat(inputDistancia.value);

  if (!llegada || !ida || inputDistancia.value === "") {
    mostrarMensaje("Completa la ciudad de llegada, la ciudad de ida y la distancia.", "warning");
    return;
  }
  if (normalizar(llegada) === normalizar(ida)) {
    mostrarMensaje("La ciudad de ida y la de llegada deben ser distintas.", "warning");
    return;
  }
  if (isNaN(km) || km <= 0) {
    mostrarMensaje("La distancia debe ser un número mayor que 0.", "warning");
    return;
  }

  const datos = cargarDatos();
  const filaIda = obtenerOCrearCiudad(datos, ida);
  const colLlegada = obtenerOCrearCiudad(datos, llegada);

  // Conexión en ambos sentidos
  datos.matriz[filaIda][colLlegada] = km;
  datos.matriz[colLlegada][filaIda] = km;

  // Para la lista: si el par ya existía, se actualiza su distancia
  const nombreIda = datos.ciudades[filaIda];
  const nombreLlegada = datos.ciudades[colLlegada];
  const existente = datos.conexiones.find(c =>
    (c.a === nombreIda && c.b === nombreLlegada) ||
    (c.a === nombreLlegada && c.b === nombreIda));
  if (existente) {
    existente.km = km;
  } else {
    datos.conexiones.push({ a: nombreIda, b: nombreLlegada, km: km });
  }

  guardarDatos(datos);
  console.table(datos.matriz); // para ver la matriz en la consola (F12)

  inputLlegada.value = "";
  inputIda.value = "";
  inputDistancia.value = "";
  inputLlegada.focus();

  mostrarMensaje("Guardado: " + nombreIda + " \u2194 " + nombreLlegada + " (" + km + " km).", "success");
  pintarLista();
}

document.getElementById("btnGuardar").addEventListener("click", guardar);
[inputLlegada, inputIda, inputDistancia].forEach(input =>
  input.addEventListener("keydown", e => { if (e.key === "Enter") guardar(); })
);

pintarLista();