# Hiztegia errepasoa · Jolasak 🎈

Juegos para repasar el vocabulario (cajas **HIZTEGIA**) del nivel A2 de euskera.
Incluye los niveles **A2.1** y **A2.2** (14 unidades cada uno); el nivel se elige al principio.
Euskera → castellano. Funciona en el móvil, sin backend (solo HTML + CSS + JS).

**Jugar:** https://itziarlanda.github.io/hiztegia-errepasoa/

## Qué incluye
- **A2.1: 911 palabras** (`words.js`) y **A2.2: 1073 palabras** (`words-a22.js`), extraídas de las cajas *Hiztegia* de las unidades 1–14.
- **Maila**: botones A2.1 / A2.2. Cada nivel recuerda sus unidades elegidas.
- Se eligen las unidades tocando los números (o «Denak» / «Garbitu»). El anillo de cada número muestra cuánto se domina esa unidad.
- **Hasi**: minijuegos al azar, uno tras otro, sin fin. Sin vidas, sin puntos y sin límite de tiempo: se juega hasta pulsar ✕.
- **11 minijuegos**, con ilustraciones, animaciones, partículas, sonido y música propios:
  - En **3D** (Three.js): Satorrak (topos), Lasterketa (carrera) y Espazioa (meteoritos).
  - En 2D: Arrantza (pesca), Puxikak (globos), Igela (rana), Lotu (parejas), Memoria, Egia ala gezurra, Opariak (castellano → euskera) y Letrak.
- Al fallar se muestra la respuesta correcta; al salir, la lista de palabras falladas para repasar.
- **Hiztegia**: lista completa con buscador. **Txartelak**: tarjetas para estudiar.
- Las palabras falladas salen más a menudo (se guarda en el propio móvil).
- Botón de sonido siempre visible y botón de música en la portada.

## Archivos
| Archivo | Qué es |
|---|---|
| `index.html` | Página principal |
| `style.css` | Estilos y animaciones |
| `words.js`, `words-a22.js` | Vocabulario A2.1 y A2.2 |
| `art.js` | Ilustraciones SVG e iconos |
| `audio.js` | Efectos de sonido y música (generados en el navegador) |
| `fx.js` | Partículas y confeti |
| `game.js` | Pantallas y lógica general |
| `games.js` | Minijuegos 2D |
| `games3d.js` | Minijuegos 3D (Three.js se carga solo cuando hace falta; si el dispositivo no puede, esos juegos se saltan) |

## Editar palabras
Abre `words.js` (A2.1) o `words-a22.js` (A2.2): cada unidad tiene una lista `["euskera", "castellano"]`.
