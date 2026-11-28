// Nastavení napojení. Tyto hodnoty nejsou tajné (jsou to veřejná ID aplikace).
// Vyplní se po registraci aplikace u Microsoftu a Googlu (viz NAVOD.md).
window.APP_CONFIG = {
  // Microsoft Entra (Azure) – "Application (client) ID"
  msClientId: "",
  // Google Cloud – OAuth 2.0 Client ID (typ Web application)
  googleClientId: "",
  // Cesta k datovému souboru od kořene OneDrivu
  dataPath: "Dokumenty/OVB/Aplikace/kontakty-data.json",
  // Název seznamu v Google Tasks
  tasksListName: "OVB kontakty"
};
