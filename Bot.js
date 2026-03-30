require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection } = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.existsSync(commandsPath)
  ? fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'))
  : [];

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);

  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command);
    console.log(`✅ Commande chargée : ${command.data.name}`);
  } else {
    console.log(`⚠️ Structure invalide pour ${file}`);
  }
}

client.once('ready', () => {
  console.log(`🤖 Connecté en tant que ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  // =========================
  // AUTOCOMPLETE
  // =========================
  if (interaction.isAutocomplete()) {
    try {
      const command = client.commands.get(interaction.commandName);
      if (!command || !command.autocomplete) return;

      await command.autocomplete(interaction);
    } catch (error) {
      console.error('Erreur autocomplete :', error);
    }

    return;
  }

  // =========================
  // COMMANDES SLASH
  // =========================
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error('Erreur commande :', error);

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: 'Une erreur est survenue.',
        ephemeral: true
      });
    } else {
      await interaction.reply({
        content: 'Une erreur est survenue.',
        ephemeral: true
      });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);