const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const heroService = require('../services/heroService');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('heroes')
    .setDescription('Affiche la liste des héros WOS.')
    .addStringOption(option =>
      option
        .setName('generation')
        .setDescription('Filtrer par génération (ex: S1)')
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName('role')
        .setDescription('Filtrer par rôle (ex: Infantry, Lancer, Marksman)')
        .setRequired(false)
    ),

  async execute(interaction) {
    const generation = interaction.options.getString('generation');
    const role = interaction.options.getString('role');

    let heroes = heroService.getAllHeroes();

    if (generation) {
      heroes = heroes.filter(
        hero => (hero.generation || '').toLowerCase() === generation.toLowerCase()
      );
    }

    if (role) {
      heroes = heroes.filter(
        hero => (hero.role || '').toLowerCase() === role.toLowerCase()
      );
    }

    if (heroes.length === 0) {
      await interaction.reply({
        content: '❌ Aucun héros trouvé avec ces filtres.',
        ephemeral: true
      });
      return;
    }

    const description = heroes
      .slice(0, 25)
      .map(hero => `• **${hero.name}** — ${hero.role || 'Inconnu'} — ${hero.generation || 'Inconnue'}`)
      .join('\n');

    const embed = new EmbedBuilder()
      .setTitle('Liste des héros WOS')
      .setDescription(description)
      .setFooter({
        text: `${heroes.length} héros trouvé(s)`
      });

    await interaction.reply({ embeds: [embed] });
  }
};