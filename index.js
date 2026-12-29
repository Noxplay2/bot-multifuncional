
require('./src/core/env');

const [maj, min] = process.versions.node.split('.').map(Number);

if (maj < 22 || (maj === 22 && min < 13)) {
  console.error(
    `❌ Necesitas Node.js 22.13 o superior (tienes ${process.versions.node}).`
  );
  process.exit(1);
}

const fs = require('fs');
const path = require('path');

const {
  Client,
  GatewayIntentBits,
  Collection,
  Partials
} = require('discord.js');

if (!process.env.DISCORD_TOKEN) {
  console.error('Falta DISCORD_TOKEN en el archivo .env');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

client.commands = new Collection();

// Cargar comandos

const cmdDir = path.join(__dirname, 'src', 'commands');

function loadCommands(dir, category) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      loadCommands(full, entry.name);
      continue;
    }

    if (!entry.isFile() || !entry.name.endsWith('.js')) {
      continue;
    }

    try {
      const exported = require(full);
      const commands = Array.isArray(exported) ? exported : [exported];

      for (const cmd of commands) {
        if (
          !cmd ||
          !cmd.data ||
          typeof cmd.data.name !== 'string' ||
          typeof cmd.execute !== 'function'
        ) {
          console.warn(
            `⚠️ Comando omitido: ${path.relative(__dirname, full)}`
          );
          continue;
        }

        cmd.category = category;
        client.commands.set(cmd.data.name, cmd);
      }
    } catch (error) {
      console.error(
        `❌ Error cargando ${path.relative(__dirname, full)}:`,
        error
      );
    }
  }
}

loadCommands(cmdDir, 'utility');

// Cargar eventos
const evDir = path.join(__dirname, 'src', 'events');

for (const file of fs.readdirSync(evDir).filter(f => f.endsWith('.js'))) {
  const ev = require(path.join(evDir, file));

  const handler = (...args) =>
    Promise.resolve(ev.execute(...args, client)).catch(e =>
      console.error(`Error en evento ${ev.name}:`, e)
    );

  if (ev.once) {
    client.once(ev.name, handler);
  } else {
    client.on(ev.name, handler);
  }
}

// Manejo de errores
process.on('unhandledRejection', e =>
  console.error('unhandledRejection:', e)
);

process.on('uncaughtException', e =>
  console.error('uncaughtException:', e)
);

// Iniciar Dashboard de Luna
try {
  require('./src/core/dashboard').startDashboard(client);
} catch (error) {
  console.error('❌ No se pudo iniciar la Dashboard:', error);
}

// Iniciar sesión de Discord
client.login(process.env.DISCORD_TOKEN).catch(e => {
  const msg = {
    DisallowedIntents:
      'Activa "Server Members Intent" y "Message Content Intent" en el portal (Bot → Privileged Gateway Intents).',
    TokenInvalid:
      'El token es inválido. Revisa DISCORD_TOKEN en .env o en las variables del panel.',
  }[e.code] || e.message;

  console.error('❌ No se pudo iniciar sesión:', msg);
  process.exit(1);
});

// Cierre seguro
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    client.destroy();
    process.exit(0);
  });
}
