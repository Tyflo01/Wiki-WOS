const axios = require('axios');
const cheerio = require('cheerio');

class HeroScraper {
  constructor() {
    // URL racine du wiki
    this.baseUrl = 'https://www.whiteoutsurvival.wiki';

    /**
     * Map locale des générations
     * On l'utilise car le wiki n'expose pas toujours la génération
     * de façon fiable sur chaque page héros.
     */
    this.heroGenerationMap = {
      smith: 'S0',
      eugene: 'S0',
      charlie: 'S0',
      cloris: 'S0',
      sergey: 'S0',
      jessie: 'S0',
      patrick: 'S0',
      lingxue: 'S0',
      bokan: 'S0',
      gina: 'S0',
      bahiti: 'S0',
      seoyoon: 'S0',
      jasser: 'S0',

      jeronimo: 'S1',
      natalia: 'S1',
      molly: 'S1',
      zinman: 'S1',

      flint: 'S2',
      philly: 'S2',
      alonso: 'S2',
      logan: 'S2',

      mia: 'S3',
      greg: 'S3',
      ahmose: 'S3',
      reina: 'S3',

      lynn: 'S4',
      hector: 'S4',
      nora: 'S4',
      gwen: 'S4',

      wuming: 'S5',
      renee: 'S5',
      wayne: 'S5',
      edith: 'S5',

      gordon: 'S6',
      bradley: 'S6',
      gatot: 'S6',
      sonya: 'S6',

      hendrik: 'S7',
      magnus: 'S7',
      fred: 'S7',
      xura: 'S7',

      gregory: 'S8',
      freya: 'S8',
      blanchette: 'S8',
      eleonora: 'S8',

      lloyd: 'S9',
      rufus: 'S9',
      hervor: 'S9',
      karol: 'S9',

      ligeia: 'S10',
      gisele: 'S10',
      flora: 'S10',
      vulcan: 'S10'
    };
  }

  /**
   * Télécharge une page HTML
   */
  async fetchPage(url) {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WOSWikiBot/1.0)'
      },
      timeout: 20000
    });

    return response.data;
  }

  /**
   * Nettoie les espaces / retours ligne
   */
  normalizeWhitespace(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
  }

  /**
   * Transforme une URL relative en URL absolue
   */
  makeAbsoluteUrl(url) {
    if (!url) return '';
    if (url.startsWith('//')) return `https:${url}`;
    if (url.startsWith('/')) return `${this.baseUrl}${url}`;
    if (url.startsWith('http')) return url;
    return `${this.baseUrl}/${url.replace(/^\/+/, '')}`;
  }

  /**
   * Nettoie le nom brut du héros
   */
  cleanHeroName(name) {
    return this.normalizeWhitespace(name)
      .replace(/^#+\s*/, '')
      .trim();
  }

  /**
   * Convertit un slug en nom lisible
   * ex: molly-3 -> Molly
   */
  slugToName(slug) {
    return slug
      .replace(/-\d+$/, '')
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  /**
   * Crée un ID canonique pour fusionner les héros multi-langues
   * ex:
   * - Jerónimo -> jeronimo
   * - Seo-Yoon -> seoyoon
   */
  toCanonicalId(text) {
    return (text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase();
  }

  /**
   * Retourne l'URL de la page "heroes" pour une langue donnée
   * ex:
   * fr -> https://www.whiteoutsurvival.wiki/fr/heroes/
   * en -> https://www.whiteoutsurvival.wiki/en/heroes/
   * de -> https://www.whiteoutsurvival.wiki/de/heroes/
   */
  getHeroesUrl(lang = 'fr') {
  if (lang === 'en') {
    return `${this.baseUrl}/heroes/`;
  }

  return `${this.baseUrl}/${lang}/heroes/`;
}

isHeroUrl(cleanUrl, lang = 'fr') {
  if (lang === 'en') {
    return cleanUrl.includes('/heroes/');
  }

  return cleanUrl.includes(`/${lang}/heroes/`);
}

  /**
   * Vérifie si une URL correspond à une page héros pour une langue donnée.
   * On garde un fallback '/heroes/' pour être tolérant si le wiki renvoie
   * des liens un peu incohérents selon les pages / redirections.
   */
  isHeroUrl(cleanUrl, lang = 'fr') {
    return (
      cleanUrl.includes(`/${lang}/heroes/`) ||
      cleanUrl.includes('/heroes/')
    );
  }

  /**
   * Retourne la génération depuis la map locale
   */
  getGenerationFromHero(heroName, slug) {
    const byName = this.heroGenerationMap[this.toCanonicalId(heroName)];
    if (byName) return byName;

    const bySlug = this.heroGenerationMap[this.toCanonicalId(slug)];
    if (bySlug) return bySlug;

    return '';
  }

  /**
   * Uniformise le rôle selon la langue de sortie
   */
  normalizeRole(roleText, lang = 'fr') {
    const text = this.normalizeWhitespace(roleText).toLowerCase();

    if (text.includes('lancier') || text.includes('lancer')) {
      return lang === 'fr' ? 'Lancier' : 'Lancer';
    }

    if (text.includes('infantry') || text.includes('infanterie')) {
      return lang === 'fr' ? 'Infanterie' : 'Infantry';
    }

    if (text.includes('marksman') || text.includes('tireur')) {
      return lang === 'fr' ? 'Tireur' : 'Marksman';
    }

    return roleText || '';
  }

  /**
   * Uniformise la rareté selon la langue de sortie
   */
  normalizeRarity(rarityText, lang = 'fr') {
    const text = this.normalizeWhitespace(rarityText).toLowerCase();

    if (
      text.includes('legendary') ||
      text.includes('légendaire') ||
      text.includes('legendaire')
    ) {
      return lang === 'fr' ? 'Légendaire' : 'Legendary';
    }

    if (
      text.includes('epic') ||
      text.includes('épique') ||
      text.includes('epique')
    ) {
      return lang === 'fr' ? 'Épique' : 'Epic';
    }

    if (text.includes('rare')) {
      return 'Rare';
    }

    return rarityText || '';
  }

  /**
   * Récupère l'image proche du lien héros
   */
  parseNearbyImage($, element) {
    const container = $(element).closest('div, article, li, section');
    const img = container.find('img').first();

    if (!img.length) return '';

    const src =
      img.attr('src') ||
      img.attr('data-src') ||
      img.attr('data-lazy-src') ||
      '';

    return this.makeAbsoluteUrl(src);
  }

  /**
   * Essaie de récupérer la rareté dans un petit bloc HTML
   */
  parseRarityFromHtml(htmlSnippet, lang = 'fr') {
    if (!htmlSnippet) return '';

    const lower = htmlSnippet.toLowerCase();

    if (
      lower.includes('legendary') ||
      lower.includes('legendaire') ||
      lower.includes('légendaire')
    ) {
      return lang === 'fr' ? 'Légendaire' : 'Legendary';
    }

    if (
      lower.includes('epique') ||
      lower.includes('épique') ||
      lower.includes('epic')
    ) {
      return lang === 'fr' ? 'Épique' : 'Epic';
    }

    if (lower.includes('rare')) {
      return 'Rare';
    }

    return '';
  }

  /**
   * Essaie de récupérer une génération visible dans un petit container.
   * La vraie source principale reste la map locale.
   */
  parseSeasonFromHtml(htmlSnippet) {
    if (!htmlSnippet) return '';

    const lower = htmlSnippet.toLowerCase();
    const seasonMatch = lower.match(/\bs([1-9]|1[0-5])\b/);

    return seasonMatch ? `S${seasonMatch[1]}` : '';
  }

  /**
   * Scrape la page liste d'une langue donnée.
   * On y récupère :
   * - id canonique
   * - nom
   * - image
   * - rareté
   * - génération
   * - URL source
   */
  extractHeroesFromList(html, lang = 'fr') {
    const $ = cheerio.load(html);
    const heroesMap = new Map();
    const heroesUrl = this.getHeroesUrl(lang);

$('a').each((_, element) => {
  const href = $(element).attr('href');
  const rawText = $(element).text();

  if (!href) return;

  const fullUrl = this.makeAbsoluteUrl(href);
  const cleanUrl = fullUrl.split('#')[0].replace(/\/+$/, '/');

  if (!this.isHeroUrl(cleanUrl, lang)) return;
  if (cleanUrl === heroesUrl) return;

  const parts = cleanUrl.replace(/\/+$/, '').split('/');
  const slug = parts[parts.length - 1];
  if (!slug) return;

  const text = this.cleanHeroName(rawText);
  const name = text || this.slugToName(slug);

  if (!name || name.length < 2) return;

  const containerHtml = $(element).closest('div, article, li, section').html() || '';
  const rarity = this.parseRarityFromHtml(containerHtml, lang);
  const image = this.parseNearbyImage($, element);

  const canonicalId = this.toCanonicalId(name) || this.toCanonicalId(slug);
  const generationFromMap = this.getGenerationFromHero(name, slug);
  const generationFromContainer = this.parseSeasonFromHtml(containerHtml);
  const generation = generationFromMap || generationFromContainer || '';

  if (!heroesMap.has(canonicalId)) {
    heroesMap.set(canonicalId, {
      id: canonicalId,
      name,
      rarity: rarity || '',
      role: '',
      generation,
      description: '',
      skills: {
        exploration: [],
        expedition: []
      },
      image: image || '',
      sourceUrl: cleanUrl
    });
  } else {
    const existing = heroesMap.get(canonicalId);

    if (!existing.rarity && rarity) existing.rarity = rarity;
    if (!existing.image && image) existing.image = image;
    if (!existing.generation && generation) existing.generation = generation;
  }
});

    return Array.from(heroesMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, lang, { sensitivity: 'base' })
    );
  }

  /**
   * Récupère une description depuis les paragraphes de la page héros
   */
  extractDescription($) {
    const paragraphs = $('p')
      .map((_, el) => this.normalizeWhitespace($(el).text()))
      .get()
      .filter(text => text.length > 60);

    let description = paragraphs.slice(0, 2).join('\n\n');

    if (description.length > 700) {
      description = `${description.slice(0, 700)}...`;
    }

    return description || '';
  }

  /**
   * Fallback rôle depuis tout le texte de la page
   */
  extractRoleFromText(pageText, lang = 'fr') {
    const text = this.normalizeWhitespace(pageText).toLowerCase();

    if (text.includes('lancier') || text.includes('lancer')) {
      return lang === 'fr' ? 'Lancier' : 'Lancer';
    }

    if (text.includes('infantry') || text.includes('infanterie')) {
      return lang === 'fr' ? 'Infanterie' : 'Infantry';
    }

    if (text.includes('marksman') || text.includes('tireur')) {
      return lang === 'fr' ? 'Tireur' : 'Marksman';
    }

    return '';
  }

  /**
   * Fallback rareté depuis tout le texte de la page
   */
  extractRarityFromText(pageText, lang = 'fr') {
    const text = this.normalizeWhitespace(pageText);

    const regexes = [
      /(?:Rarity|Rareté|Seltenheit)\s*[:\-]?\s*(Legendary|Epic|Rare|Légendaire|Epique|Épique|Legendär)/i,
      /(?:Rarity|Rareté|Seltenheit)\s+(Legendary|Epic|Rare|Légendaire|Epique|Épique|Legendär)/i
    ];

    for (const regex of regexes) {
      const match = text.match(regex);
      if (match) {
        return this.normalizeRarity(match[1], lang);
      }
    }

    return '';
  }

  /**
   * Ancienne méthode de debug de génération
   * Conservée si besoin de test, mais non utilisée pour hero.generation.
   */
  extractGenerationFromText(pageText) {
    const text = this.normalizeWhitespace(pageText);
    const match = text.match(/\bS([1-9]|1[0-5])\b/i);

    if (match) {
      return `S${match[1]}`;
    }

    return '';
  }

  /**
   * Extrait les compétences depuis des cartes / blocs de contenu.
   * Les 3 premières => exploration
   * Les 3 suivantes => expédition
   */
  extractSkills($) {
    const allCards = [];

    const bannedTitlePatterns = [
      /etoiles?\s*\|\s*niveaux?/i,
      /^home$/i,
      /^fran[cç]ais$/i,
      /^english$/i,
      /^deutsch$/i,
      /^portugu[eê]s$/i,
      /^espa[nñ]ol$/i,
      /^jap/i,
      /^stats?$/i,
      /^histoire$/i,
      /^geschichte$/i,
      /^fragments$/i,
      /^comp[eé]tences$/i,
      /^f[aä]higkeiten$/i,
      /^special$/i,
      /^skills$/i,
      /^exploration$/i,
      /^exp[eé]dition$/i,
      /^expedition$/i,
      /^angriff$/i,
      /^verteidigung$/i,
      /^gesundheit$/i,
      /^attaque$/i,
      /^d[eé]fense$/i,
      /^sant[eé]$/i,
      /^attack$/i,
      /^defense$/i,
      /^health$/i
    ];

    const bannedTextPatterns = [
      /home fran[cç]ais english/i,
      /attack \d+.*defense \d+.*health/i,
      /attaque \d+.*d[eé]fense \d+.*sant[eé]/i,
      /angriff \d+.*verteidigung \d+.*gesundheit/i,
      /fragments/i,
      /histoire/i,
      /geschichte/i,
      /sous-classe/i,
      /combat stats/i
    ];

    $('div, article, li').each((_, el) => {
      const card = $(el);

      const title = this.normalizeWhitespace(
        card.find('h3, h4, h5, strong, b').first().text()
      );

      const text = this.normalizeWhitespace(card.text());

      if (!title || !text) return;
      if (title.length < 3 || title.length > 80) return;
      if (text.length < 25) return;
      if (bannedTitlePatterns.some(regex => regex.test(title))) return;
      if (bannedTextPatterns.some(regex => regex.test(text))) return;

      let description = text;

      if (description.startsWith(title)) {
        description = description.slice(title.length).trim();
      }

      if (!description || description.length < 15) return;

      description = description
        .replace(/^[-–—:\s]+/, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (description.length > 350) return;

      const exists = allCards.some(skill => skill.name === title);
      if (!exists) {
        allCards.push({
          name: title,
          description
        });
      }
    });

    return {
      exploration: allCards.slice(0, 3),
      expedition: allCards.slice(3, 6)
    };
  }

  /**
   * Cherche une valeur à partir d'un ou plusieurs labels possibles
   * ex:
   * FR -> Rareté / Classe
   * EN -> Rarity / Class / Role
   * DE -> Seltenheit / Klasse / Rolle
   */
  extractLabeledValue($, possibleLabels) {
    let value = '';

    $('*').each((_, el) => {
      const text = this.normalizeWhitespace($(el).text());

      if (!possibleLabels.includes(text)) return;

      const container = $(el).closest('div');
      if (!container.length) return;

      const parent = container.parent();
      if (!parent.length) return;

      parent.children('div').each((__, sibling) => {
        const siblingText = this.normalizeWhitespace($(sibling).text());

        if (!siblingText) return;
        if (possibleLabels.includes(siblingText)) return;

        if (!value) {
          value = siblingText;
        }
      });
    });

    return value;
  }

  /**
   * Enrichit un héros avec les données de sa page détail
   * - description
   * - rareté
   * - rôle
   * - compétences
   *
   * IMPORTANT :
   * on ne modifie pas la génération ici
   */
  extractHeroDetails(html, hero, lang = 'fr') {
    if (!html) return hero;

    const $ = cheerio.load(html);
    const pageText = $.text();

    const description = this.extractDescription($);
    const skills = this.extractSkills($);

    const rarityLabels =
      lang === 'fr'
        ? ['Rareté']
        : lang === 'de'
          ? ['Seltenheit']
          : ['Rarity'];

    const roleLabels =
      lang === 'fr'
        ? ['Classe']
        : lang === 'de'
          ? ['Klasse', 'Rolle']
          : ['Class', 'Role'];

    const rarityFromCard = this.extractLabeledValue($, rarityLabels);
    const roleFromCard = this.extractLabeledValue($, roleLabels);

    const rarityFromText = this.extractRarityFromText(pageText, lang);
    const roleFromText = this.extractRoleFromText(pageText, lang);

    if (description) hero.description = description;

    if (rarityFromCard) {
      hero.rarity = this.normalizeRarity(rarityFromCard, lang);
    } else if (rarityFromText) {
      hero.rarity = rarityFromText;
    }

    if (roleFromCard) {
      hero.role = this.normalizeRole(roleFromCard, lang);
    } else if (roleFromText) {
      hero.role = roleFromText;
    }

    if (skills) {
      hero.skills = skills;
    }

    return hero;
  }

  /**
   * Enrichit toute la liste des héros d'une langue
   */
  async enrichHeroes(heroes, lang = 'fr') {
    const enriched = [];

    for (const hero of heroes) {
      console.log(`🔎 [${lang}] Récupération : ${hero.name}`);

      const html = await this.fetchPage(hero.sourceUrl);
      const fullHero = this.extractHeroDetails(html, hero, lang);

      enriched.push(fullHero);

      // Petite pause pour éviter de spammer le wiki
      await new Promise(resolve => setTimeout(resolve, 400));
    }

    return enriched;
  }

  /**
   * Point d'entrée principal pour scraper une langue
   */
  async scrapeHeroesList(lang = 'fr') {
    const heroesUrl = this.getHeroesUrl(lang);
    const html = await this.fetchPage(heroesUrl);

    const heroes = this.extractHeroesFromList(html, lang);

    console.log(`📦 [${lang}] ${heroes.length} héros trouvés, enrichissement...`);

    return await this.enrichHeroes(heroes, lang);
  }
}

module.exports = new HeroScraper();