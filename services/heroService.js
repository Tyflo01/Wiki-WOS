const fs = require('fs');
const path = require('path');
const { normalizeText } = require('../utils/normalize');

class HeroService {
  constructor() {
    this.heroesFilePath = path.join(__dirname, '..', 'data', 'heroes.json');
  }

  getAllHeroes() {
    try {
      if (!fs.existsSync(this.heroesFilePath)) {
        return [];
      }

      const rawData = fs.readFileSync(this.heroesFilePath, 'utf-8');
      return JSON.parse(rawData);
    } catch (error) {
      console.error('❌ Erreur lors du chargement des héros :', error);
      return [];
    }
  }

  getHeroByExactName(name) {
    const heroes = this.getAllHeroes();
    const search = normalizeText(name);

    return heroes.find(hero =>
      normalizeText(hero.name) === search ||
      normalizeText(hero.id) === search
    );
  }

  searchHeroes(name) {
    const heroes = this.getAllHeroes();
    const search = normalizeText(name);

    return heroes.filter(hero =>
      normalizeText(hero.name).includes(search) ||
      normalizeText(hero.id).includes(search)
    );
  }

  findHero(name) {
    const exactMatch = this.getHeroByExactName(name);

    if (exactMatch) {
      return { type: 'exact', hero: exactMatch };
    }

    const partialMatches = this.searchHeroes(name);

    if (partialMatches.length === 1) {
      return { type: 'exact', hero: partialMatches[0] };
    }

    if (partialMatches.length > 1) {
      return { type: 'multiple', heroes: partialMatches };
    }

    return { type: 'none', heroes: [] };
  }
}

module.exports = new HeroService();