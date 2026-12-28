# Mapa de libros

Dónde está cada libro de casa: se busca un título o un autor y el plano ilumina su estantería.
Es una web sin servidor ni APIs: basta con abrir `index.html`.

## Datos

Hay un archivo por casa en `datos/`. Para añadir una casa, copia `datos/la-cana.js`, cambia los datos
y añade su `<script>` en `index.html`. Con dos o más casas aparece un selector.

Cada sala se dibuja con sus esquinas (`puntos`), así que puede tener cualquier forma; `rotulo` es donde
va su nombre. `pasos` son los huecos entre salas, cada uno de un punto a otro.

Las medidas (`puntos`, `x`, `y`, `ancho`, `alto`) comparten una misma cuadrícula, con el origen arriba a la izquierda.

```js
estanterias: [{
  id: 'salon-1',         // único en la casa
  numero: '1',           // lo que se ve en el plano
  sala: 'salon',         // id de la sala
  nombre: 'Junto a la ventana', // opcional
  x: 0.2, y: 0.2, ancho: 4, alto: 0.7,
  giro: -45,             // opcional, en grados
  baldas: [              // de arriba abajo
    [                    // libros de izquierda a derecha; el orden es la posición
      { titulo: '…', autor: '…', tema: '…', dudoso: true }, // solo el título es obligatorio
      { pila: [/* … */] }, // libros tumbados, de arriba abajo
    ],
    { delante: [/* … */], detras: [/* … */] }, // balda con doble fila
  ],
}]
```

`dudoso` marca los lomos que no se leían bien en la foto.
