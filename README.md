# Bot de comunidad para Discord

Bienvenidas, despedidas, niveles, tickets, moderación, minijuegos, identidad por servidor (nombre/foto/banner) y herramientas para Minecraft, comunidades y studios. **No incluye nada de raideo.**

## Instalación
1. Instala Node.js **22.13 o superior** (la base de datos usa el SQLite integrado de Node; no se compila nada).
2. En el [Portal de Desarrolladores](https://discord.com/developers/applications) crea la aplicación → Bot → copia el token.
3. En *Bot → Privileged Gateway Intents* activa **Server Members Intent** y **Message Content Intent**.
4. Invita al bot con los scopes `bot` y `applications.commands` y estos permisos: Administrar roles, Administrar canales, Expulsar, Banear, Moderar miembros, Administrar apodos, Administrar webhooks, Enviar mensajes, Insertar enlaces, Adjuntar archivos, Añadir reacciones, Administrar mensajes, Leer historial.
5. Copia `.env.example` a `.env` y pon el token (y `GUILD_ID` para que los comandos aparezcan al instante).
6. `npm install` y luego `npm start`.

### En un host de bots (panel tipo Pterodactyl)
Archivo de inicio: `index.js`. Elige la imagen Node 22 o superior, sube todo el contenido descomprimido, crea `.env` y reinicia.

Importante: el rol del bot debe estar **por encima** de los roles que gestione (autorol, recompensas de nivel, moderación).

## Primeros pasos en tu servidor
```
/config bienvenida canal:#bienvenidas mensaje:¡Hola {user}, bienvenido a {server}!
/config despedida canal:#despedidas
/config logs canal:#logs
/config staff rol:@Staff
/config tickets categoria:Soporte transcripts:#logs-tickets
/ticket panel
/config minecraft ip:play.tuserver.com canal_voz:🔊contador
/config nivelrol nivel:5 rol:@Activo
/identidad editar nombre:MiServer avatar:(imagen) banner:(imagen)
/webhook configurar nombre:MiServer avatar:(imagen)
```

## Identidad por servidor: dos mecanismos
- `/identidad`: cambia el **perfil del propio bot solo en ese servidor** (apodo, avatar, banner, bio) con la función de perfil por servidor de Discord.
- `/webhook`: los mensajes de bienvenida, despedida, anuncios y `/webhook enviar` salen con el nombre y la foto que definas, vía webhook. Funciona aunque `/identidad` no esté disponible.

## Variables en mensajes de bienvenida/despedida
`{user}` `{username}` `{server}` `{count}`

## Seguridad: anti-raid, AutoMod e IA
- `/seguridad estado|automod|antiraid|ia|cuentas|bloqueo` y `/riesgo usuario`.
- **AutoMod (reglas, gratis):** invitaciones, phishing/estafas, menciones masivas, spam, repetidos y mayúsculas. Cada infracción borra el mensaje y suma un strike; con 3 en 24 h aísla 30 min.
- **Anti-raid:** si entran N cuentas en X segundos, activa 5 min de bloqueo y actúa contra los nuevos (expulsar, banear o aislar).
- **Cuentas de riesgo:** puntúa cada entrada (antigüedad, sin foto, nombre sospechoso, suplantación de staff, marca de spammer de Discord) y avisa en el canal de logs.
- **IA (opcional):** define `OPENROUTER_API_KEY` en `.env` o en las variables del host y activa `/seguridad ia`. Analiza mensajes (máx. 30 por minuto) y detecta estafas, toxicidad, amenazas y contenido explícito. Si detecta señales de autolesión no sanciona: avisa al staff para que escriba con empatía. Usa modelos gratuitos de OpenRouter con fallback automático.
- Configura antes `/config logs` y da al bot permisos de Gestionar mensajes, Expulsar, Banear y Moderar miembros.

## Luna: chatbot con IA y auto-respuestas
- Responde cuando la **etiquetan** (@bot) o alguien escribe su nombre (`luna` o `@luna`). El nombre se cambia con `/chatbot nombre:`.
- `/chatbot activar nombre canal todos personalidad`.
- Usa **OpenRouter** (`OPENROUTER_API_KEY`) con fallback automático de modelos gratuitos: si un modelo falla o está saturado, prueba el siguiente. Opcional: `OPENROUTER_MODEL`, `OPENROUTER_FALLBACKS`, `OPENROUTER_SITE_URL`, `OPENROUTER_APP_NAME`.
- **Memoria por usuario** persistente: recuerda los últimos intercambios de cada persona en cada servidor (se guardan 30 días como máximo). Cada quien borra la suya con `/olvidar`.
- **Límites configurables** con `/chatbot`: `limite_diario` (mensajes por usuario y día, 0 = sin límite), `cooldown` (segundos entre respuestas), `por_minuto` (tope del servidor) y `largo_maximo` (caracteres por mensaje). Staff y dueño no tienen cuota.
- **Modos de IA** con `/chatbot modo:` — `rapido` (respuestas cortas), `normal`, `lento` (respuestas elaboradas), `solo-menciones` (ignora el nombre suelto) y `silencio` (pausa sin desactivar).
- `/autorespuesta agregar|eliminar|lista`: respuestas fijas por palabra o frase, sin IA y sin coste. Tienen prioridad sobre el chatbot.
- Sus respuestas nunca mencionan a nadie ni a @everyone.

## Novedades 2.3
- `/config niveles activar canal:#canal` elige dónde se envían los avisos de subida de nivel (`mismo_canal:true` para avisar donde escribe el usuario).
- `/chatbot canal:#canal` define un **canal de conversación**: el bot responde a todos los mensajes que se escriban ahí. En el resto de canales sigue respondiendo solo al ser etiquetado o nombrado.

## Versión 3.0: prefijo y 71 comandos por categorías
- Todos los comandos funcionan con `/` **y con prefijo**: `!ayuda`, `.ban @user spam`, `%balance`, `?dado 20`, `-rank`. Elige el prefijo con `/prefix cambiar valor:.` (también `! % ? - $ & + ~ ; : , * # = ^ >`, de 1 a 3 símbolos). Si lo olvidas, etiqueta al bot y escribe `prefix`.
- Con prefijo, los textos con espacios van entre comillas cuando no son el último argumento: `!anuncio "Título" texto largo`. El último argumento de texto acepta espacios sin comillas.
- Los comandos con prefijo respetan los mismos permisos que con `/`. Las respuestas "efímeras" se envían públicas y se borran a los 20 s.
- `/ayuda` (o `!ayuda`) muestra las categorías; `!ayuda juegos` detalla una. Alias útiles: `help`, `mute`, `purge`, `say`, `bal`, `pay`, `work`, `joke`, `hug`, `invite`, `profile`…
- Categorías: Administración, Moderación, Seguridad, Niveles y perfil, Economía, Juegos, Diversión, Minecraft, Utilidad y Comunidad.
- Nuevos: `tempban`, `nick`, `rol`, economía (`balance daily trabajar pagar apostar slots riqueza`), `perfil`, `sorteo`, `recordatorio`, `calc`, `hora`, `avatar`, `banner`, `botinfo`, `ping`, `roleinfo`, `channelinfo`, `invitar`, `decir`, `reporte`, diversión (`chiste dato ship rate elegir reverso abrazo`) y Minecraft (`mcuuid`, `mcnether`).
- Discord limita a 100 comandos slash; si añades más, los sobrantes funcionarán solo con prefijo.

## Dueño del bot (bypass total de permisos)
Pon tu nombre de usuario de Discord (el handle, el de abajo del todo en tu perfil, sin el @) en `OWNER_USERNAME` dentro de `.env`. En cada servidor donde esté el bot:
- Al arrancar, al unirse a un servidor nuevo, o en cuanto esa cuenta entra a un servidor donde ya estaba el bot, se te busca por ese nombre de usuario.
- Si te encuentra, crea (una sola vez por servidor) el rol **👑 Dueño del bot** con permiso de Administrador y te lo asigna, aunque no tengas el rol de staff.
- Con Administrador, los comandos de moderación y administración quedan disponibles para ti sin más configuración, y la comprobación de jerarquía de roles se te desactiva.
- La primera vez que te detecta, guarda tu ID de Discord de forma permanente (`/dueño info` lo muestra), así que aunque cambies de nombre de usuario después seguirás siendo reconocido.
- `/dueño sincronizar` vuelve a crear o asignar el rol en el servidor actual; `/dueño sincronizar-todo`, en todos. Solo tú puedes usar `/dueño`.

**Límite real de Discord:** el rol solo puede quedar tan alto como el rol del propio bot lo permita (justo debajo de él); ningún bot puede colocar un rol por encima de su propio rol más alto. Para que quede arriba de todos los demás, sube el rol del bot cerca de la cima en cada servidor. El bot necesita el permiso **Gestionar roles**.

Si quitas manualmente el rol o lo bajas de posición, tus comandos seguirán aceptándose, pero las acciones reales (banear, mover roles, etc.) las bloqueará el propio Discord si de verdad no tienes el permiso ahí, porque eso no lo decide el bot sino la API de Discord.

## Versión 3.2
- **Roles de dueño duplicados: corregido.** Ahora hay un bloqueo que evita crear el rol dos veces si dos eventos llegan casi al mismo tiempo (por ejemplo al reiniciar), y además, cada vez que se sincroniza, el bot detecta y borra solo los roles de dueño sobrantes, dejando uno solo. Si llegaste a tener el bot corriendo en dos procesos a la vez (por ejemplo lo iniciaste dos veces en el panel), eso también puede duplicar roles: asegúrate de tener solo una instancia activa.
- **`/dueño crear`** (crea o reasigna el rol en este servidor), **`/dueño crear-todo`** (en todos) y **`/dueño eliminar`** (lo quita de este servidor).
- **Acciones de anime con imagen:** `/abrazo`, `/beso`, `/caricia`, `/mimos`, `/bofetada`, `/toque`, `/cosquillas`, `/mano`, `/choca`, `/mordisco`, `/saludo`, `/guiño`, `/bailar`, `/llorar`, `/sonrojo`, `/sonrisa`. Usan la API gratuita y sin clave nekos.best; el host necesita acceso a internet (no se configura nada más).
- **Niveles con mejor estilo:** niveles ahora tienen rango (🌱 Novato → 🥉 → 🥈 → 🥇 → 💎 → 👑 Leyenda) con color y barra a juego. `/rank` genera una **tarjeta PNG** con avatar, nivel, posición, barra de XP, XP total y mensajes (botón **Actualizar rango**), `/top` muestra el rango de cada quien, y el aviso de subida de nivel llega con el mismo estilo. La tarjeta usa `@napi-rs/canvas` (binarios precompilados, no requiere compilar).

## Sistema de tickets
Listo para usar desde el primer momento: si no configuras nada, trae 4 categorías predeterminadas (Soporte, Compras, Alianzas y Reportes).

- **Dos estilos de panel**, editables: `/ticket panel modo:Botones` o `/ticket panel modo:Menú`. También se cambia desde `/tickets-config` → *Ajustes del panel*.
- **Categorías editables** con `/tickets-config`: nombre, emoji, descripción, texto del botón, categoría de Discord y rol de staff. Se pueden crear, editar, eliminar o restaurar las predeterminadas.
- **Publicar y previsualizar** desde `/tickets-config` (*Publicar aquí* y *Vista previa*) o con `/ticket panel canal:#tickets`.
- Cada ticket abre un canal privado numerado con una tarjeta (Components V2) que incluye:
  - **Tomar ticket** (solo staff; avisa al solicitante).
  - **Renombrar** el canal (modal).
  - **Cerrar** con motivo opcional (modal).
  - Selector para **añadir o quitar miembros** del ticket.
  - Selector de **prioridad** (Baja, Media, Alta).
- Límite de tickets abiertos por persona (`/panel editar max_por_usuario:`), aviso opcional al rol de staff (`/panel editar avisar_staff:`) y mensaje de bienvenida dentro de cada ticket (`/panel editar bienvenida:`).
- Al cerrar se genera una **transcripción en HTML** y se envía al canal de logs configurado (`/config tickets transcripts:#canal`); el canal se borra a los 5 segundos.
- `/panel editar titulo descripcion color pie bienvenida modo` cambia todos los textos del panel; `/panel ver` muestra una vista previa.

## Música y redes sociales
- **`/musica`** (categoría Música): `reproducir`, `pausar`, `reanudar`, `saltar`, `detener`, `cola`. Reproduce desde YouTube en el canal de voz donde estés; necesita los permisos **Conectar** y **Hablar**. Si la extracción de YouTube falla, ejecuta `npm update @iamtraction/play-dl`.
- **`/social`**: avisa cuando un canal de YouTube o una cuenta de TikTok sube contenido nuevo, con enlace y reacción. YouTube usa su RSS oficial; TikTok lee la página pública del perfil, así que puede fallar si TikTok cambia su sitio. El bot nunca da "me gusta" por ti.

## Organizaci�n de comandos
- `src/commands/` est� dividido por categor�as: `admin`, `ai`, `anime`, `community`, `economy`, `fun`, `games`, `levels`, `minecraft`, `moderation`, `music`, `owner`, `social` y `utility`.
- La categor�a de cada comando sale del nombre de su carpeta, as� que `/ayuda` se genera autom�ticamente (sin listas manuales).
- Para a�adir un comando, crea el archivo en la carpeta de su categor�a; se carga solo al iniciar.
- El `.env` tiene prioridad sobre una variable vieja del sistema cuando trae un valor no vac�o (�til si el host conserva una clave anterior).
