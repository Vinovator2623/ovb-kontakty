// Nastavení napojení na Google. Client ID není tajné (je to veřejné ID aplikace).
// Vyplní se po registraci aplikace v Google Cloud (viz NAVOD).
window.APP_CONFIG = {
  // Google Cloud – OAuth 2.0 Client ID (typ Web application)
  googleClientId: "",
  // Složka a soubor s daty na Google Disku (aplikace je vytvoří sama)
  folderName: "OVB kontakty (aplikace)",
  dataFileName: "kontakty-data.json",
  // Název seznamu v Google Tasks
  tasksListName: "OVB kontakty"
};
