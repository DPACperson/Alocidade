# 📱 Rodar no Android Studio (via NPX + Capacitor)

O **Alô Cidade** é um app web (TypeScript + Express + SQLite). Para rodar como
**app Android nativo** no Android Studio, usamos o **Capacitor**, que empacota a
pasta `public/` dentro de um projeto Android. Tudo é feito por **npx** (sem instalar
o Capacitor globalmente).

> ⚠️ **O backend não roda dentro do celular.** O servidor Node/SQLite fica no PC
> (ou em um host). O app nativo só carrega a interface e fala com a API por HTTP.

---

## ✅ Pré-requisitos

- **Node.js 22.5+** (`node -v`)
- **Android Studio** instalado (com um emulador no Device Manager, ou um celular
  com **depuração USB** ligada)
- **JDK 17** (vem com o Android Studio)

---

## 🚀 Passo a passo

```bash
# 1) Instalar dependências (inclui o Capacitor declarado no package.json)
npm install

# 2) Subir o backend no PC (mantenha este terminal aberto)
npm start
#   → http://localhost:3000

# 3) Em OUTRO terminal: gerar o projeto Android (só na 1ª vez)
npm run android:add        # = npm run build && npx cap add android

# 4) Aplicar as permissões no AndroidManifest (ver seção abaixo) — só na 1ª vez

# 5) Sempre que mudar o código do app, sincronize e abra o Android Studio
npm run android:open       # = build + cap sync + cap open android
```

No Android Studio, clique em **Run ▶** para instalar no emulador/celular.

### Endereço do backend visto pelo app

O arquivo `public/index.html` já detecta o app nativo e aponta a API para
`http://10.0.2.2:3000` (o "localhost do PC" visto pelo **emulador**).

- **Emulador:** funciona direto.
- **Celular físico (mesma Wi-Fi):** abra o app, e no console/JS defina o IP do PC:
  `localStorage.setItem('alo_api_base','http://192.168.0.10:3000')` e reabra.
  (Descubra o IP com `ipconfig` no Windows.)

---

## 🔐 Permissões do celular

O app pede as permissões **em tempo de execução** (ver `requestDevicePermissions()`
em `client/core.ts`). Mas o Android exige que elas estejam **declaradas** no
`AndroidManifest.xml`. Depois do passo 3, edite:

`android/app/src/main/AndroidManifest.xml` — adicione **dentro de `<manifest>`**,
acima da tag `<application>`:

```xml
<!-- Internet: falar com o backend -->
<uses-permission android:name="android.permission.INTERNET" />

<!-- Localização: marcar problemas/denúncias no mapa -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

<!-- Câmera + galeria: fotos das denúncias -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"
    android:maxSdkVersion="32" />

<!-- Notificações (Android 13+): avisos da prefeitura / mensagens -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<!-- A câmera é opcional (não bloqueia quem não tem) -->
<uses-feature android:name="android.hardware.camera" android:required="false" />
```

> Em **HTTP de desenvolvimento** (backend sem HTTPS), o `capacitor.config.ts` já
> habilita `cleartext: true`. Para produção, hospede o backend em **https** e
> remova essa opção.

Depois de editar o manifest, rode `npm run android:sync` e **Run ▶** de novo.

---

## 🧰 Scripts úteis (package.json)

| Script                | O que faz                                                |
|-----------------------|----------------------------------------------------------|
| `npm start`           | Build do front + sobe o servidor (PC)                    |
| `npm run dev`         | Modo desenvolvimento (recarga automática)                |
| `npm run android:add` | Cria a pasta `android/` (1ª vez)                         |
| `npm run android:sync`| Recompila o front e copia para o projeto Android         |
| `npm run android:open`| Sync + abre o Android Studio                             |
| `npm run typecheck`   | Checagem de tipos (server + client)                      |
