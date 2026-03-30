const fs = require('fs');
const path = require('path');
const heroScraper = require('../scrapers/heroScraper');

async function syncHeroes() {
  try {
    console.log('🔄 Récupération de la liste des héros depuis le wiki FR...');

    const heroes = await heroScraper.scrapeHeroesList();

    if (!heroes.length) {
      console.log('⚠️ Aucun héros récupéré.');
      return;
    }

    const outputPath = path.join(__dirname, '..', 'data', 'heroes.json');
    fs.writeFileSync(outputPath, JSON.stringify(heroes, null, 2), 'utf-8');

    console.log(`✅ ${heroes.length} héros sauvegardés dans data/heroes.json`);
  } catch (error) {
    console.error('❌ Erreur pendant la synchro des héros :', error.message);
  }
}

syncHeroes();