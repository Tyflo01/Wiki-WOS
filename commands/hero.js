const fs = require('fs');
const path = require('path');
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getUserLanguage } = require('../languageHelper');

/**
 * ID du salon autorisé pour la commande /hero
 */
const ALLOWED_CHANNEL_ID = '1487950878127427755';

/**
 * Charge le fichier heroes.json multilingue
 * Comme hero.js est dans /commands, on remonte d'un niveau.
 */
const heroesPath = path.join(__dirname, '../heroes.json');
const heroes = JSON.parse(fs.readFileSync(heroesPath, 'utf8'));

/**
 * Normalise un texte pour faire des recherches tolérantes
 * Exemple :
 * - Jéronimo -> jeronimo
 * - Ling Xue -> lingxue
 */
function normalizeText(text) {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
}

/**
 * Coupe un texte pour respecter les limites Discord
 */
function truncateText(text, maxLength = 1024) {
  if (!text) return '—';
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 3)}...`;
}

/**
 * Trouve un héros par :
 * - id
 * - nom FR
 * - nom EN
 * - nom DE
 */
function findHeroByName(query) {
  const normalizedQuery = normalizeText(query);

  return heroes.find(hero => {
    if (hero.id === normalizedQuery) return true;

    const frName = hero.translations?.fr?.name || '';
    const enName = hero.translations?.en?.name || '';
    const deName = hero.translations?.de?.name || '';

    return (
      normalizeText(frName) === normalizedQuery ||
      normalizeText(enName) === normalizedQuery ||
      normalizeText(deName) === normalizedQuery
    );
  });
}

/**
 * Retourne la traduction dans la langue demandée
 * avec fallback :
 * 1. langue demandée
 * 2. FR
 * 3. EN
 * 4. DE
 */
function getHeroTranslation(hero, lang) {
  return (
    hero.translations?.[lang] ||
    hero.translations?.fr ||
    hero.translations?.en ||
    hero.translations?.de ||
    null
  );
}

/**
 * Retourne le meilleur nom à afficher selon la langue
 */
function getDisplayName(hero, lang) {
  return (
    hero.translations?.[lang]?.name ||
    hero.translations?.fr?.name ||
    hero.translations?.en?.name ||
    hero.translations?.de?.name ||
    hero.id
  );
}

/**
 * Couleur de l'embed selon la rareté
 */
function getEmbedColor(rarity) {
  const value = (rarity || '').toLowerCase();

  if (
    value.includes('légendaire') ||
    value.includes('legendary') ||
    value.includes('legendär')
  ) {
    return 0xf1c40f;
  }

  if (
    value.includes('épique') ||
    value.includes('epic') ||
    value.includes('episch')
  ) {
    return 0x9b59b6;
  }

  if (value.includes('rare')) {
    return 0x3498db;
  }

  return 0x95a5a6;
}

/**
 * Libellés selon la langue choisie
 */
function labelsForLang(lang) {
  if (lang === 'en') {
    return {
      rarity: 'Rarity',
      role: 'Role',
      generation: 'Generation',
      exploration: 'Skills - Exploration',
      expedition: 'Skills - Expedition',
      notFound: heroName => `Hero "${heroName}" not found.`,
      noTranslation: 'No translation available for this hero.',
      wrongChannel: '❌ This command can only be used in the #heroes channel.'
    };
  }

  if (lang === 'de') {
    return {
      rarity: 'Seltenheit',
      role: 'Rolle',
      generation: 'Generation',
      exploration: 'Fähigkeiten - Erkundung',
      expedition: 'Fähigkeiten - Expedition',
      notFound: heroName => `Held "${heroName}" nicht gefunden.`,
      noTranslation: 'Für diesen Helden ist keine Übersetzung verfügbar.',
      wrongChannel: '❌ Dieser Befehl kann nur im Kanal #heroes verwendet werden.'
    };
  }

  return {
    rarity: 'Rareté',
    role: 'Rôle',
    generation: 'Génération',
    exploration: 'Compétences - Exploration',
    expedition: 'Compétences - Expédition',
    notFound: heroName => `Héros "${heroName}" introuvable.`,
    noTranslation: 'Aucune traduction disponible pour ce héros.',
    wrongChannel: '❌ Cette commande ne peut être utilisée que dans le salon #héros.'
  };
}

/**
 * Formate les compétences pour un champ Discord
 */
function formatSkills(skills) {
  if (!skills || skills.length === 0) return '—';

  return skills
    .map(skill => {
      const name = skill?.name || '—';
      const description = skill?.description || '—';
      return `**${name}**\n${description}`;
    })
    .join('\n\n');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('hero')
    .setDescription('Displays information about a WOS hero')
    .addStringOption(option =>
      option
        .setName('name')
        .setDescription('Hero name')
        .setRequired(true)
        .setAutocomplete(true)
    )
    .addStringOption(option =>
      option
        .setName('lang')
        .setDescription('Response language')
        .setRequired(false)
        .addChoices(
          { name: 'Français', value: 'fr' },
          { name: 'English', value: 'en' },
          { name: 'Deutsch', value: 'de' }
        )
    ),

  /**
   * Autocomplete Discord sur le nom du héros
   */
  async autocomplete(interaction) {
    const focusedValue = interaction.options.getFocused();
    const forcedLang = interaction.options.getString('lang');
    const lang = getUserLanguage(interaction.member, forcedLang);
    const normalizedFocused = normalizeText(focusedValue);

    const suggestions = heroes
      .map(hero => {
        const localizedName = getDisplayName(hero, lang);
        const frName = hero.translations?.fr?.name || '';
        const enName = hero.translations?.en?.name || '';
        const deName = hero.translations?.de?.name || '';

        return {
          hero,
          localizedName,
          searchPool: [
            hero.id,
            frName,
            enName,
            deName
          ]
        };
      })
      .filter(entry =>
        entry.searchPool.some(value =>
          normalizeText(value).includes(normalizedFocused)
        )
      )
      .sort((a, b) => a.localizedName.localeCompare(b.localizedName, lang))
      .slice(0, 25)
      .map(entry => ({
        name: entry.localizedName,
        value: entry.hero.id
      }));

    await interaction.respond(suggestions);
  },

  async execute(interaction) {
    const heroName = interaction.options.getString('name');
    const forcedLang = interaction.options.getString('lang');

    /**
     * Langue finale :
     * - priorité à l'option /hero lang:xx
     * - sinon détection via les rôles Discord
     */
    const lang = getUserLanguage(interaction.member, forcedLang);
    const labels = labelsForLang(lang);

    /**
     * Restriction au salon autorisé uniquement
     */
    if (interaction.channelId !== ALLOWED_CHANNEL_ID) {
      return interaction.reply({
        content: labels.wrongChannel,
        ephemeral: true
      });
    }

    const hero = findHeroByName(heroName);

    if (!hero) {
      return interaction.reply({
        content: labels.notFound(heroName),
        ephemeral: true
      });
    }

    const translation = getHeroTranslation(hero, lang);

    if (!translation) {
      return interaction.reply({
        content: labels.noTranslation,
        ephemeral: true
      });
    }

    const explorationSkills = formatSkills(translation.skills?.exploration || []);
    const expeditionSkills = formatSkills(translation.skills?.expedition || []);

    const embed = new EmbedBuilder()
      .setTitle(translation.name || hero.id)
      .setDescription(truncateText(translation.description || '—', 4096))
      .setColor(getEmbedColor(translation.rarity))
      .addFields(
        {
          name: labels.rarity,
          value: translation.rarity || '—',
          inline: true
        },
        {
          name: labels.role,
          value: translation.role || '—',
          inline: true
        },
        {
          name: labels.generation,
          value: hero.generation || '—',
          inline: true
        },
        {
          name: labels.exploration,
          value: truncateText(explorationSkills, 1024),
          inline: false
        },
        {
          name: labels.expedition,
          value: truncateText(expeditionSkills, 1024),
          inline: false
        }
      );

    if (hero.image) {
      embed.setThumbnail(hero.image);
    }

    await interaction.reply({ embeds: [embed] });
  }
};