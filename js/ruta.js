const CLAVE = "datosRutas";

// ===== Datos =====
function cargarMatriz() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado) return JSON.parse(guardado);
  } catch (e) { /* sin datos */ }
  return { ciudades: [], matriz: [] };
}

function normalizar(texto) {
  return texto.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function buscarIndice(datos, nombre) {
  const clave = normalizar(nombre);
  return datos.ciudades.findIndex(c => normalizar(c) === clave);
}

// ===== Ruta directa =====
// Consulta la intersección fila (ida) / columna (llegada) de la matriz
function buscarRutaDirecta(datos, origen, destino) {
  const km = datos.matriz[origen][destino];
  return (km !== null && km > 0) ? km : null;
}

// Recorre la matriz desde "origen" sin repetir ciudades dentro de un mismo camino
function encontrarTodasLasRutas(datos, origen, destino) {
  const rutas = [];
  const visitadas = new Array(datos.ciudades.length).fill(false);

  function explorar(actual, camino, distancia) {
    if (actual === destino) {
      rutas.push({ ruta: camino.slice(), distancia: distancia });
      return;
    }
    visitadas[actual] = true;
    for (let siguiente = 0; siguiente < datos.ciudades.length; siguiente++) {
      const km = datos.matriz[actual][siguiente];
      if (siguiente !== actual && km !== null && !visitadas[siguiente]) {
        camino.push(siguiente);
        explorar(siguiente, camino, distancia + km);
        camino.pop();
      }
    }
    visitadas[actual] = false;
  }

  explorar(origen, [origen], 0);
  return rutas;
}

// ===== Radix Sort (LSD, base 10, estable) =====
// Ordena las rutas de menor a mayor distancia total.
// Las distancias se pasan a centésimas (x100) para poder usar enteros.
function radixSort(rutas) {
  if (rutas.length < 2) return rutas;

  const clave = r => Math.round(r.distancia * 100);
  const maximo = Math.max(...rutas.map(clave));
  let resultado = rutas.slice();

  for (let exp = 1; Math.floor(maximo / exp) > 0; exp *= 10) {
    // Counting sort por el dígito actual
    const cubetas = Array.from({ length: 10 }, () => []);
    resultado.forEach(r => {
      const digito = Math.floor(clave(r) / exp) % 10;
      cubetas[digito].push(r);
    });
    resultado = [].concat(...cubetas);
  }
  return resultado;
}

// ===== Pantalla =====
const inputLlegada = document.getElementById("llegada");
const inputIda = document.getElementById("ida");
const mensaje = document.getElementById("mensaje");
const resultados = document.getElementById("resultados");
const mejorRutaEl = document.getElementById("mejorRuta");
const rutaDirectaEl = document.getElementById("rutaDirecta");

function mostrarMensaje(texto, tipo) {
  mensaje.className = "alert alert-" + tipo;
  mensaje.textContent = texto;
}

function formatearRuta(datos, r) {
  const nombres = r.ruta.map(i => datos.ciudades[i]).join(" \u2192 ");
  const total = Math.round(r.distancia * 100) / 100; // evita 130.20000000000002
  return nombres + " (" + total + " km)";
}

// Volver: en el centro antes de buscar, en la esquina (junto a Ruta directa) al mostrar resultados
function moverVolver(enEsquina) {
  document.getElementById("volverCentro").classList.toggle("d-none", enEsquina);
  document.getElementById("volverEsquina").classList.toggle("d-none", !enEsquina);
}

function buscar() {
  mensaje.className = "alert d-none";
  resultados.classList.add("d-none");
  moverVolver(false);

  const datos = cargarMatriz();
  const ida = inputIda.value.trim();
  const llegada = inputLlegada.value.trim();

  if (!ida || !llegada) {
    mostrarMensaje("Ingresa la ciudad de ida y la ciudad de llegada.", "warning");
    return;
  }
  if (datos.ciudades.length === 0) {
    mostrarMensaje("Aún no hay ciudades guardadas. Vuelve e ingresa algunas conexiones.", "warning");
    return;
  }

  const origen = buscarIndice(datos, ida);
  const destino = buscarIndice(datos, llegada);

  if (origen === -1 || destino === -1) {
    const faltantes = [];
    if (origen === -1) faltantes.push(ida);
    if (destino === -1) faltantes.push(llegada);
    mostrarMensaje("No se encontró en los datos guardados: " + faltantes.join(", ") + ".", "danger");
    return;
  }
  if (origen === destino) {
    mostrarMensaje("La ciudad de ida y la de llegada deben ser distintas.", "warning");
    return;
  }

  // Ruta directa
  const km = buscarRutaDirecta(datos, origen, destino);
  rutaDirectaEl.textContent = (km !== null)
    ? datos.ciudades[origen] + " \u2192 " + datos.ciudades[destino] + " (" + km + " km)"
    : "No existe ruta directa.";

  // Mejor ruta: todas las rutas -> Radix Sort -> la primera
  const todas = encontrarTodasLasRutas(datos, origen, destino);
  const ordenadas = radixSort(todas);
  mejorRutaEl.textContent = (ordenadas.length > 0)
    ? formatearRuta(datos, ordenadas[0])
    : "No existe ninguna ruta entre estas ciudades.";

  resultados.classList.remove("d-none");
  moverVolver(true);
}

document.getElementById("btnBuscar").addEventListener("click", buscar);
[inputLlegada, inputIda].forEach(input =>
  input.addEventListener("keydown", e => { if (e.key === "Enter") buscar(); })
);