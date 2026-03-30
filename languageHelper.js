function getUserLanguage(member, forcedLang = null) {
  if (forcedLang) return forcedLang;

  const roleNames = member.roles.cache.map(role =>
    role.name.toLowerCase()
  );

  const hasRole = (keyword) =>
    roleNames.some(role => role.includes(keyword));

  // 🇩🇪 Allemand
  if (hasRole('deutsch') || hasRole('german') || hasRole(' de')) {
    return 'de';
  }

  // 🇬🇧 Anglais
  if (hasRole('english') || hasRole('gb') || hasRole('en')) {
    return 'en';
  }

  // 🇫🇷 Français
  if (hasRole('français') || hasRole('francais') || hasRole('fr')) {
    return 'fr';
  }

  return 'fr';
}

module.exports = { getUserLanguage };