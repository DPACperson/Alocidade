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
  // Permite chamadas http em dev (servidor Node no PC, sem HTTPS) e o
  // domínio do Render em produção. O endereço usado pelo app é definido
  // em public/index.html (variável ALO_SERVER).
  server: {
    androidScheme: "http",
    cleartext: true,
    // Dev: o emulador acessa o PC por 10.0.2.2. Produção: *.onrender.com.
    allowNavigation: ["10.0.2.2", "localhost", "192.168.*", "*.onrender.com"],
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#e74c3c",
    },
  },
};

export default config;
