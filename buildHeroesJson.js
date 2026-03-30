const fs = require('fs');
const path = require('path');
const heroScraper = require('./scrapers/HeroScraper');

/**
 * Fusionne les héros de plusieurs langues dans un seul tableau
 *
 * Format final :
 * [
 *   {
 *     id: "molly",
 *     image: "...",
 *     generation: "S1",
 *     translations: {
 *       fr: { ... },
 *       en: { ... },
 *       de: { ... }
 *     }
 *   }
 * ]
 */
function mergeHeroes(frHeroes, enHeroes, deHeroes) {
  const mergedMap = new Map();

  /**
   * Ajoute une liste de héros dans la map finale
   * @param {Array} list - liste des héros d'une langue
   * @param {string} lang - code langue ("fr", "en", "de")
   */
  function addHeroes(list, lang) {
    for (const hero of list) {
      // Si le héros n'existe pas encore dans la map, on le crée
      if (!mergedMap.has(hero.id)) {
        mergedMap.set(hero.id, {
          id: hero.id,
          image: hero.image || '',
          generation: hero.generation || '',
          translations: {}
        });
      }

      const existing = mergedMap.get(hero.id);

      // On garde l'image si elle n'existe pas déjà
      if (!existing.image && hero.image) {
        existing.image = hero.image;
      }

      // On garde la génération si elle n'existe pas déjà
      if (!existing.generation && hero.generation) {
        existing.generation = hero.generation;
      }

      // On ajoute / remplace la traduction de la langue en cours
      existing.translations[lang] = {
        name: hero.name || '',
        rarity: hero.rarity || '',
        role: hero.role || '',
        description: hero.description || '',
        skills: hero.skills || {
          exploration: [],
          expedition: []
        }
      };
    }
  }

  // Ajout des 3 langues
  addHeroes(frHeroes, 'fr');
  addHeroes(enHeroes, 'en');
  addHeroes(deHeroes, 'de');

  // Retour trié par id pour garder un fichier propre
  return Array.from(mergedMap.values()).sort((a, b) =>
    a.id.localeCompare(b.id)
  );
}

/**
 * Fonction principale
 * - scrape FR
 * - scrape EN
 * - scrape DE
 * - fusionne le tout
 * - écrit heroes.json
 */
async function main() {
  console.log('🚀 Scraping FR...');
  const frHeroes = await heroScraper.scrapeHeroesList('fr');

  console.log('🚀 Scraping EN...');
  const enHeroes = await heroScraper.scrapeHeroesList('en');

  console.log('🚀 Scraping DE...');
  const deHeroes = await heroScraper.scrapeHeroesList('de');

  console.log('🔀 Fusion des héros...');
  const mergedHeroes = mergeHeroes(frHeroes, enHeroes, deHeroes);

  const outputPath = path.join(__dirname, 'heroes.json');
  fs.writeFileSync(outputPath, JSON.stringify(mergedHeroes, null, 2), 'utf8');

  console.log(`✅ heroes.json généré : ${outputPath}`);
  console.log(`📚 ${mergedHeroes.length} héros fusionnés`);
  console.log(`🇫🇷 FR : ${frHeroes.length}`);
  console.log(`🇬🇧 EN : ${enHeroes.length}`);
  console.log(`🇩🇪 DE : ${deHeroes.length}`);
}

/**
 * Lancement du script
 */
main().catch(error => {
  console.error('❌ Erreur buildHeroesJson:', error);
});