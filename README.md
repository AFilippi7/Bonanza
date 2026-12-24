# Bonanza Cup

Web para organizar un torneo de básquet entre amigos: equipos con planilla de plantel, fixture todos contra todos, partido en vivo con reloj, tabla de posiciones, goleadores y triples.

> Proyecto personal. Los datos se guardan en el navegador (`localStorage`), sin base de datos.

## Cómo ejecutarlo

```bash
npm install
npm run dev
```

Se abre en http://localhost:5173. Otros comandos:

| Comando | Funcionalidad |
|---|---|
| `npm run build` | Genera la versión final en `dist/` |
| `npm test` | Corre las pruebas automáticas |

## Estado por etapas

| Etapa | Contenido | Estado |
|---|---|---|
| 1 | Esqueleto, reglas, estilos, almacenamiento y respaldo | Hecha |
| 2 | Equipos y planilla de plantel (federados, capitán, camisetas) | Hecha |
| 3 | Fixture (cruces cargados a mano), resultados y tabla de posiciones | Hecha |
| 4 | Partido en vivo: reloj, quinteto, puntos, faltas, revisión | Hecha |
| 5 | Estadísticas: goleadores y triples | Hecha |
| 6 | Diseño visual y publicación en GitHub Pages | Pendiente |

Quedan fuera por decisión: el play-in y el registro de pagos.

## Reglas del torneo

Todas están en `src/config/reglas.js`. No hay números de reglas escritos en otros archivos.

| Regla | Valor |
|---|---|
| Equipos | 7 (con lugar para un 8°), todos contra todos a una rueda |
| Plantel | de 5 a 15 jugadores, máx. 3 federados, 1 capitán |
| En cancha | 5 jugadores, máx. 2 federados |
| Partido | 4 cuartos de 10 min, reloj corrido con pausa, tiempo extra de 5 min |
| Edición | Puntos y faltas se pueden cargar o corregir hasta finalizar el partido |
| Faltas | Eliminado con 5 (FIBA); aviso en la 4ª |
| Tabla | 2 pts victoria, 1 derrota, 0 no presentación (20-0) |

## Estructura

```
src/
├── components/      Componentes reutilizables
│   ├── layout/      Encabezado y navegación
│   ├── equipos/     Escudo, formulario de equipo y planilla de plantel
│   ├── partido/     Cruces y resultados del fixture, y consola del partido en vivo
│   └── tablas/      TablaPosiciones y RankingJugadores
├── config/          reglas.js: todas las reglas del torneo
├── context/         TorneoContext: equipos y jugadores (se amplía en cada etapa)
├── data/            Datos de ejemplo
├── games/           Motores puros: reloj, partido en vivo, posiciones y estadísticas
├── pages/           Una pantalla por archivo
├── services/        equipos.js, partidos.js y envivo.js (funciones puras)
├── storage/         Único módulo que usa localStorage (con respaldo JSON)
├── styles/          tokens.css (colores y tipografía) y global.css
├── utils/           Formato, identificadores y reducción de logos
└── __tests__/       Pruebas automáticas
```

## Equipos y plantel (etapa 2)

- Alta, edición y baja de equipos, con logo (se reduce a 128 px antes de guardarlo) y color. Máximo 8 equipos.
- Planilla de plantel por equipo: camiseta, nombre, casilla de **federado** y selector de **capitán**.
- Validaciones (en `src/services/equipos.js`): máx. 3 federados y 12 jugadores por equipo, camiseta de 0 a 99 sin repetir dentro del equipo, un solo capitán, nombres de equipo únicos.
- Un plantel necesita 5 jugadores para poder jugar; la planilla avisa cuántos faltan.
- Quedan pendientes para etapas siguientes: impedir borrar equipos con partidos jugados (etapa 3) y controlar los 2 federados en cancha (etapa 4).

## Fixture y posiciones (etapa 3)

- **Nombre en pantalla:** la sección del calendario (`/fixture`) se muestra como **Jornada**.
- **Sección Fecha** (`/fecha`): una fecha son los cruces en los que cada equipo juega una sola vez (4 con 8 equipos). Se arman en orden de calendario, así que una fecha puede mezclar jornadas: la fecha 1 son los 3 partidos de la jornada 1 más el primero de la jornada 2. Se cuentan los partidos cargados, terminados o no. La pantalla muestra los partidos de cada fecha con su resultado, y debajo, para cada equipo, en qué fecha y jornada jugó, contra quién y si ganó o perdió.
- **Los cruces se cargan a mano**: los define la organización del torneo. Cada partido tiene jornada, local, visita, fecha y hora (las dos últimas opcionales). La pantalla muestra cuántos cruces faltan (con 8 equipos son 28, en 7 jornadas de 4 partidos) y, si la cantidad de equipos es impar, qué equipo descansa en cada jornada.
- Validaciones: local y visita distintos, un cruce no se repite (ida sola) y un equipo no juega dos veces en la misma jornada.
- **Resultados finales a mano**: sirve para los partidos ya jugados antes de empezar a usar la web. Se puede corregir o anular. No se aceptan empates; la no presentación se carga como 20-0 y suma 0 puntos.
- Un equipo con partidos en el fixture no se puede eliminar.
- **Tabla de posiciones** calculada siempre a partir de los partidos. Desempate: puntos, diferencia de puntos, resultado entre los empatados, puntos a favor y, si sigue igual, orden alfabético. El resultado directo se calcula solo con los partidos entre los equipos que siguen empatados en puntos y diferencia.
- Un partido guarda su marcador final. En la etapa 4, los partidos jugados en vivo van a calcular ese marcador a partir de los eventos (puntos por jugador).
- **Playoffs** (pestaña visible solo para la Mesa): muestra los cruces que salen de la tabla del momento, a un solo partido y con llaves fijas: 1.º-8.º, 4.º-5.º, 2.º-7.º y 3.º-6.º (`PLAYOFFS` en `reglas.js`). Es solo lectura: todavía no se cargan resultados de playoffs ni se modifica ningún dato.
- **Portada**: debajo del afiche muestra el partido en vivo con su marcador, los últimos resultados a la izquierda y la próxima fecha a la derecha. Sale sola de los partidos cargados.

## Puntos por jugador y estadísticas

- Cada partido terminado puede tener su **planilla de puntos por jugador** (botón *Puntos por jugador* en el Fixture): puntos, triples y faltas de cada jugador. Sirve tanto para partidos ya jugados como, más adelante, para los que se jueguen en vivo.
- **El resultado final sale de la suma** de los puntos de cada equipo. Si antes se había cargado solo el resultado, la planilla lo reemplaza.
- Validaciones: cada triple vale 3 (no puede haber más triples que los que permiten los puntos), máximo 5 faltas por jugador, sin empates, solo jugadores de los dos equipos.
- Un jugador con puntos cargados no se puede quitar del plantel.
- **Estadísticas**: *Goleadores* (puntos totales, desempata por triples) y *Triples* (desempata por puntos). Cada tabla muestra **solo los 8 mejores** (`ESTADISTICAS.maxEnRanking` en `reglas.js`). Los jugadores con el mismo valor comparten posición; si hay empatados con el 8° que quedan afuera, la pantalla lo avisa. La pantalla avisa cuántos partidos jugados todavía no tienen planilla, porque el ranking solo cuenta los que sí.

## Partido en vivo (etapa 4)

Desde la sección Jornada (botón *Partido en vivo*) o desde la sección *Partido en vivo*:

1. **Quinteto inicial:** se eligen 5 jugadores por equipo (máx. 2 federados en cancha).
2. **En juego:** el marcador y el reloj quedan **fijos arriba** mientras se baja por los jugadores (con el botón de pausar/iniciar al lado), para no cargar puntos sin ver el tiempo y el resultado. Reloj corrido con *Pausar* / *Iniciar* y ajuste manual (mm:ss). Por jugador en cancha: +1, +2, +3 y Falta (personal, técnica, antideportiva o descalificante). Cambios de jugadores con control de federados. Faltas de equipo por cuarto con aviso de bonus (desde la 5ª). Con 5 faltas el jugador queda eliminado; también queda expulsado con 2 técnicas, 2 antideportivas o 1 técnica + 1 antideportiva.
3. **Tiempo muerto:** al pedirlo se abre la selección de quinteto con los 5 actuales marcados, para registrar cambios que no se avisaron. El reloj no se puede iniciar hasta confirmarlo.
3. **Terminar cuarto:** pasa al siguiente. Si el 4° termina empatado se juega tiempo extra de 5 minutos; si no, el partido pasa a revisión. En tiempo extra siguen sumando las faltas de equipo del 4° cuarto (criterio FIBA).
4. **Revisión:** aunque el reloj haya terminado o se haya desincronizado, se pueden cargar puntos y faltas a cualquier jugador del plantel (eligiendo el cuarto) y borrar los cargados por error.
5. **Finalizar:** el resultado, los puntos por jugador, los triples y las faltas se cargan solos en el fixture, la tabla de posiciones y las estadísticas.

- Todo lo que pasa se guarda como una lista de eventos (quién anotó, qué tipo de punto, cuarto y minuto); el marcador y las planillas se calculan de ahí.
- El reloj guarda desde cuándo corre, así que sigue bien si se recarga la página.
- Un partido finalizado en vivo se puede *reabrir para corregir*. Si en cambio se corrige a mano desde la sección Jornada (*Corregir puntos por jugador*), se descarta el detalle de eventos y queda solo la planilla.
- Mientras un partido está en juego o en revisión no se puede cargar resultado a mano, ni cambiar el cruce, ni quitarlo.

## Nombre y logo

- Nombre del torneo: `TORNEO.nombre` en `src/config/reglas.js` (se usa en el encabezado, el Inicio y la pestaña).
- Logo: `src/assets/logo.svg` (encabezado e Inicio) y `public/favicon.svg` (ícono de la pestaña). Para usar el logo oficial, reemplazar esos dos archivos por el definitivo manteniendo los nombres (puede ser SVG o PNG si se ajustan las rutas).

## Decisiones técnicas

- **Separación en capas:** motores y servicios son funciones puras sin React, así se prueban solos.
- **Un partido es una lista de eventos** (quién anotó, qué tipo de punto, cuarto y minuto). El marcador, la tabla, los goleadores y los triples se calculan a partir de esos eventos y nunca se guardan aparte.
- **Almacenamiento aislado:** todo acceso a `localStorage` pasa por `src/storage/almacenamiento.js`. Para pasar a un backend se reemplaza ese módulo.
- **Respaldo:** desde Inicio se descarga y restaura un JSON con todos los datos. Descargalo después de cada jornada.
- **Rutas con hash** (`#/equipos`) para que funcione en GitHub Pages sin configuración extra.
- **Diseño:** paleta y tipografía centralizadas en `tokens.css` (negro, naranja y blanco).

## Publicar en GitHub Pages

Después de `npm run build`, publicar el contenido de `dist/` (por ejemplo con la rama `gh-pages`). Como los datos viven en el navegador de cada persona, cada visitante ve su propia copia vacía: la web la usa quien carga los partidos.

## Antes de difundir la página

- Privacidad (`#/privacidad`) y términos (`#/terminos`) están en `src/pages/Legal.jsx`: actualizar el texto y la fecha si cambia qué datos se guardan.
- El aviso de cookies y el pie están en `PiePagina.jsx`; no aparecen en el partido en vivo.
- `public/404.html`, `robots.txt` y `sitemap.xml` se publican tal cual. HTTPS lo fuerza Firebase Hosting.
