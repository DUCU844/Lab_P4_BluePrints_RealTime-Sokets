# Lab P4 — BluePrints en Tiempo Real (Sockets & STOMP)

> **Repositorio:** `DECSIS-ECI/Lab_P4_BluePrints_RealTime-Sokets`  
> **Front:** React + Vite (Canvas, CRUD, y selector de tecnología RT)  
> **Backends guía (elige uno o compáralos):**
> - **Socket.IO (Node.js):** https://github.com/DECSIS-ECI/example-backend-socketio-node-/blob/main/README.md
> - **STOMP (Spring Boot):** https://github.com/DECSIS-ECI/example-backend-stopm/tree/main

## 🎯 Objetivo del laboratorio
Implementar **colaboración en tiempo real** para el caso de BluePrints. El Front consume la API CRUD de la Parte 3 (o equivalente) y habilita tiempo real usando **Socket.IO** o **STOMP**, para que múltiples clientes dibujen el mismo plano de forma simultánea.

Al finalizar, el equipo debe:
1. Integrar el Front con su **API CRUD** (listar/crear/actualizar/eliminar planos, y total de puntos por autor).
2. Conectar el Front a un backend de **tiempo real** (Socket.IO **o** STOMP) siguiendo los repos guía.
3. Demostrar **colaboración en vivo** (dos pestañas navegando el mismo plano).

---

## 🧩 Alcance y criterios funcionales
- **CRUD** (REST):
  - `GET /api/blueprints?author=:author` → lista por autor (incluye total de puntos).
  - `GET /api/blueprints/:author/:name` → puntos del plano.
  - `POST /api/blueprints` → crear.
  - `PUT /api/blueprints/:author/:name` → actualizar.
  - `DELETE /api/blueprints/:author/:name` → eliminar.
- **Tiempo real (RT)** (elige uno):
  - **Socket.IO** (rooms): `join-room`, `draw-event` → broadcast `blueprint-update`.
  - **STOMP** (topics): `@MessageMapping("/draw")` → `convertAndSend(/topic/blueprints.{author}.{name})`.
- **UI**:
  - Canvas con **dibujo por clic** (incremental).
  - Panel del autor: **tabla** de planos y **total de puntos** (`reduce`).
  - Barra de acciones: **Create / Save/Update / Delete** y **selector de tecnología** (None / Socket.IO / STOMP).
- **DX/Calidad**: código limpio, manejo de errores, README de equipo.

---

## 🏗️ Arquitectura (visión rápida)

```
React (Vite)
 ├─ HTTP (REST CRUD + estado inicial) ───────────────> Tu API (P3 / propia)
 └─ Tiempo Real (elige uno):
     ├─ Socket.IO: join-room / draw-event ──────────> Socket.IO Server (Node)
     └─ STOMP: /app/draw -> /topic/blueprints.* ────> Spring WebSocket/STOMP
```

**Convenciones recomendadas**  
- **Plano como canal/sala**: `blueprints.{author}.{name}`  
- **Payload de punto**: `{ x, y }`

---

## 📦 Repos guía (clona/consulta)
- **Socket.IO (Node.js)**: https://github.com/DECSIS-ECI/example-backend-socketio-node-/blob/main/README.md  
  - *Uso típico en el cliente:* `io(VITE_IO_BASE, { transports: ['websocket'] })`, `join-room`, `draw-event`, `blueprint-update`.
- **STOMP (Spring Boot)**: https://github.com/DECSIS-ECI/example-backend-stopm/tree/main  
  - *Uso típico en el cliente:* `@stomp/stompjs` → `client.publish('/app/draw', body)`; suscripción a `/topic/blueprints.{author}.{name}`.

---

## ⚙️ Variables de entorno (Front)
Crea `.env.local` en la raíz del proyecto **Front**:
```bash
# REST (tu backend CRUD)
VITE_API_BASE=http://localhost:8080

# Tiempo real: apunta a uno u otro según el backend que uses
VITE_IO_BASE=http://localhost:3001     # si usas Socket.IO (Node)
VITE_STOMP_BASE=http://localhost:8080  # si usas STOMP (Spring)
```
En la UI, selecciona la tecnología en el **selector RT**.

---

## 🚀 Puesta en marcha

### 1) Backend RT (elige uno)

**Opción A — Socket.IO (Node.js)**  
Sigue el README del repo guía:  
https://github.com/DECSIS-ECI/example-backend-socketio-node-/blob/main/README.md
```bash
npm i
npm run dev
# expone: http://localhost:3001
# prueba rápida del estado inicial:
curl http://localhost:3001/api/blueprints/juan/plano-1
```

**Opción B — STOMP (Spring Boot)**  
Sigue el repo guía:  
https://github.com/DECSIS-ECI/example-backend-stopm/tree/main
```bash
./mvnw spring-boot:run
# expone: http://localhost:8080
# endpoint WS (ej.): /ws-blueprints
```

### 2) Front (este repo)
```bash
npm i
npm run dev
# http://localhost:5173
```
En la interfaz: selecciona **Socket.IO** o **STOMP**, define `author` y `name`, abre **dos pestañas** y dibuja en el canvas (clics).

---

## 🔌 Protocolos de Tiempo Real (detalle mínimo)

### A) Socket.IO
- **Unirse a sala**
  ```js
  socket.emit('join-room', `blueprints.${author}.${name}`)
  ```
- **Enviar punto**
  ```js
  socket.emit('draw-event', { room, author, name, point: { x, y } })
  ```
- **Recibir actualización**
  ```js
  socket.on('blueprint-update', (upd) => { /* append points y repintar */ })
  ```

### B) STOMP
- **Publicar punto**
  ```js
  client.publish({ destination: '/app/draw', body: JSON.stringify({ author, name, point }) })
  ```
- **Suscribirse a tópico**
  ```js
  client.subscribe(`/topic/blueprints.${author}.${name}`, (msg) => { /* append points y repintar */ })
  ```

---

## 🧪 Casos de prueba mínimos
- **Estado inicial**: al seleccionar plano, el canvas carga puntos (`GET /api/blueprints/:author/:name`).  
- **Dibujo local**: clic en canvas agrega puntos y redibuja.  
- **RT multi-pestaña**: con 2 pestañas, los puntos se **replican** casi en tiempo real.  
- **CRUD**: Create/Save/Delete funcionan y refrescan la lista y el **Total** del autor.

---

## 📊 Entregables del equipo
1. Código del Front integrado con **CRUD** y **RT** (Socket.IO o STOMP).  
2. **Video corto** (≤ 90s) mostrando colaboración en vivo y operaciones CRUD.  
3. **README del equipo**: setup, endpoints usados, decisiones (rooms/tópicos), y (opcional) breve comparativa Socket.IO vs STOMP.

---

## 🧮 Rúbrica sugerida
- **Funcionalidad (40%)**: RT estable (join/broadcast), aislamiento por plano, CRUD operativo.  
- **Calidad técnica (30%)**: estructura limpia, manejo de errores, documentación clara.  
- **Observabilidad/DX (15%)**: logs útiles (conexión, eventos), health checks básicos.  
- **Análisis (15%)**: hallazgos (latencia/reconexión) y, si aplica, pros/cons Socket.IO vs STOMP.

---

## 🩺 Troubleshooting
- **Pantalla en blanco (Front)**: revisa consola; confirma `@vitejs/plugin-react` instalado y que `AppP4.jsx` esté en `src/`.  
- **No hay broadcast**: ambas pestañas deben hacer `join-room` al **mismo** plano (Socket.IO) o suscribirse al **mismo tópico** (STOMP).  
- **CORS**: en dev permite `http://localhost:5173`; en prod, **restringe orígenes**.  
- **Socket.IO no conecta**: fuerza transporte WebSocket `{ transports: ['websocket'] }`.  
- **STOMP no recibe**: verifica `brokerURL`/`webSocketFactory` y los prefijos `/app` y `/topic` en Spring.

---

## 🔐 Seguridad (mínimos)
- Validación de payloads (p. ej., zod/joi).  
- Restricción de orígenes en prod.  
- Opcional: **JWT** + autorización por plano/sala.

---

## 📄 Licencia
MIT (o la definida por el curso/equipo).

---

## ✅ Team evidence (what we did and how we tested it)

This section explains, in simple English, the work done on the Front for this lab and how we checked that it works. We wrote this part in easy English (A1-B1 level) so any team member can read it.

### 1. What we added to the Front

- A **CRUD panel**: buttons `Create`, `Save / Update` and `Delete` to manage a blueprint.
- A **table** with the blueprints of the current author. Every row shows the blueprint name and how many points it has.
- A **"Total points"** value under the table. It is computed with `reduce`, like the lab asks.
- A **technology selector** with three options: `None`, `Socket.IO (Node)` and `STOMP (Spring)`.
- A small REST client file: [src/lib/blueprintsApi.js](src/lib/blueprintsApi.js). It has functions to list, get, create, update and delete blueprints.
- Basic **validation**: the app checks that `author` and `name` are not empty, and that a drawn point has valid `x`/`y` numbers, before sending a request.
- Basic **error handling**: if a request fails (for example, the backend is off), the app shows a red message on screen instead of crashing.

The main file with these changes is [src/App.jsx](src/App.jsx).

### 2. How we tested it (local mock backend)

We did not have a real Socket.IO or STOMP backend running in this environment, so we could not clone and start the guide repos here. To still check that the Front code works correctly, we wrote a **small temporary Node.js server** (only for testing, not part of this repository) that follows the **same contract** described in this README:

- REST: `GET /api/blueprints?author=`, `GET /api/blueprints/:author/:name`, `POST`, `PUT`, `DELETE`.
- Socket.IO events: `join-room`, `draw-event` → broadcast `blueprint-update`.

We started this mock server on `http://localhost:3001` and ran the Front with `npm run dev` (`http://localhost:5173`).

### 3. Test results

| Test | Steps | Result |
|---|---|---|
| Load a blueprint | Open the app, technology = Socket.IO, author `juan`, name `plano-1` | Front calls `GET /api/blueprints/juan/plano-1` and draws the points on the canvas. No errors. |
| Create | Click `Create` | Front calls `POST /api/blueprints`. The new blueprint appears in the table. |
| Draw (local) | Click many times on the canvas | Each click adds a point locally and sends a `draw-event`. The line grows on the canvas. |
| Save / Update | Click `Save / Update` after drawing 5 points | Front calls `PUT /api/blueprints/juan/plano-1`. The table now shows `plano-1` with `5` points, and **Total points: 5**. |
| Real-time sync (the important one) | We ran a second, independent Socket.IO client (a small script, outside the browser) that joined the same room `blueprints.juan.plano-1` and sent one `draw-event` with a point the browser never clicked | The open browser tab received the `blueprint-update` event and drew that point too, **without any click from the user**. This proves the live collaboration works: two different clients drawing on the same blueprint. |
| Delete | Click `Delete` | Front calls `DELETE /api/blueprints/juan/plano-1`. The table becomes empty and **Total points: 0**. |
| "None" technology | Switch selector to `None` | CRUD (REST) still works, but no realtime connection is opened. This is the expected behavior for testing the API alone. |
| STOMP without a Spring backend | Switch selector to `STOMP (Spring)` while no Spring server is running | The app shows a clear error message ("Failed to fetch") instead of crashing. This shows our error handling works even when a backend is missing. |

### 4. What is still needed from the team

- Run one of the real guide backends (Socket.IO Node or STOMP Spring) from the links at the top of this file.
- Record the short video (≤ 90s) asked in the "Entregables" section, showing two real browser tabs drawing on the same blueprint.
- If the team also wants to test STOMP end to end, run the Spring Boot guide repo and repeat the same steps described above.
