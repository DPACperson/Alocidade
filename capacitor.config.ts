import type { CapacitorConfig } from "@capacitor/cli";

// ============================================================
//  Configuração do Capacitor — empacota o app web (pasta public/)
//  dentro de um projeto Android nativo que abre no Android Studio.
//  Rode os scripts do package.json (android:add / android:open).
// ============================================================
const config: CapacitorConfig = {
  appId: "br.gov.alocidade",
  appName: "Alô Cidade",
  webDir: "public",
  // Permite chamadas http em dev (servidor Node no PC, sem HTTPS).
  // Em produção, hospede o backend em https e remova allowNavigation.
  server: {
    androidScheme: "http",
    cleartext: true,
    // Em desenvolvimento, o emulador acessa o PC por 10.0.2.2.
    allowNavigation: ["10.0.2.2", "localhost", "192.168.*"],
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#e74c3c",
    },
  },
};

export default config;
