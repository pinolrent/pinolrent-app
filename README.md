## Build

Genera los binarios de produccion desde GitHub Actions
(`.github/workflows/build-release.yml`), con disparo manual:

| Archivo                   | Formato            | Destino                                                     |
| ------------------------- | ------------------ | ----------------------------------------------------------- |
| `pinolrent-<version>.apk` | APK                | instalacion directa / sideload (no va a Play)               |
| `pinolrent-<version>.aab` | Android App Bundle | Play Store Console                                          |
| `pinolrent-<version>.ipa` | iOS sin firmar     | se firma con Sideloadly y una cuenta de Apple, no App Store |

La compilacion de Android corre en el runner (`eas build --local`), asi que no consume minutos de
EAS. El `.ipa` sale de un job en `macos-15` que hace `expo prebuild` + `xcodebuild` en el propio
runner (`scripts/release/build-unsigned-ipa.sh`), sin credenciales de Apple.

El `.apk` y el `.aab` llevan solo `arm64-v8a` y `armeabi-v7a` (`android.buildArchs` en el plugin
`expo-build-properties` de `app.json`), que son las arquitecturas de cualquier telefono real: eso
baja el APK de 93 a unos 52 MB, porque `x86`/`x86_64` son 41 MB que solo usan los emuladores. El
perfil `preview` tambien sale arm-only: para probar en un emulador hay que volver a agregar la ABI
a `buildArchs` o usar `expo run:android` con el nuevo archivo de `prebuild`.

El `.ipa` sale **sin firmar** porque no hay Apple Developer Program: no se instala tal cual, hay que
pasarlo por Sideloadly/AltStore con una cuenta de Apple (una gratis sirve y dura 7 dias). El dia que
haya cuenta, el circuito cambia a `eas credentials -p ios` una vez y
`eas build -p ios --profile production --local`, que firma ad-hoc y ya se instala directo.

**Una sola vez, antes del primer build:**

```sh
npm install -g eas-cli@18   # o usa npx eas-cli@18 en cada comando
eas login                   # cuenta de expo.dev, la del owner "pinolrent"
eas init                    # escribe el projectId real en app.json: commitea ese cambio
eas credentials -p android  # genera el keystore y lo deja guardado en EAS
```

Despues carga el secret `EXPO_TOKEN` en GitHub → Settings → Secrets and variables → Actions
(expo.dev → Account settings → Access tokens), con una cuenta que pertenezca al owner
`pinolrent`. La URL de la API no va como secret de GitHub: el workflow la lee del environment
`production` de EAS (expo.dev → Project → Environment variables) y falla temprano si falta o no
empieza con `https://`.

**Cada release:**

```sh
npm run version:bump patch   # o `npm run version:bump 1.1.0`
git commit -am "build: bump version" && git push
npm run release:tag          # crea y empuja v<version>, que dispara el build
```

El bump actualiza en un solo paso `app.json` (`expo.version`, `android.versionCode`) y
`package.json`. `versionCode` es obligatorio y sube de a uno: con `appVersionSource: local` nadie
mas lo incrementa y Play rechaza un build repetido (mismo numero de version ya subido).

`npm run release:tag` exige el arbol limpio, rama `main`, que la version de `app.json` coincida con
`package.json` y que el tag no exista todavia (local ni en `origin`): empuja `v<version>` y eso
es lo unico que dispara el build. Tambien puedes correr el workflow a mano desde la pestana Actions
(`gh workflow run build-release.yml`), y en ese caso el Release queda en borrador para revisarlo.

Otra automatizacion: un push a `main` **no** compila. Solo un tag `v*` (o el disparo manual) arma el
binario, para que los merges normales no gasten 25 minutos de runner.

Al terminar quedan el `.apk`, el `.aab` y el `.ipa` como artifacts de la corrida, el Release
publicado (`v<version>`) con los tres archivos adjuntos y un resumen con los links de descarga en
la pestana Summary de la corrida. La landing lee ese Release por la API de GitHub para armar su
bloque de descarga, asi que un Release sin los tres archivos deja su pagina a medias.

**Subir a Play:** el `.aab` se sube a mano en Play Console → Produccion → Nuevo release. El `.apk`
es para instalar directo (probarlo en un telefono, compartirlo por link), no se sube a la tienda.

**En tu maquina** (solo si tienes JDK 17 y el SDK de Android):

```sh
EXPO_PUBLIC_API_URL=https://tu-api.com npm run build:apk   # o npm run build:aab
```

El `.ipa` solo se arma en macOS con Xcode y CocoaPods, con el mismo script que usa el workflow:

```sh
EXPO_PUBLIC_API_URL=https://tu-api.com bash scripts/release/build-unsigned-ipa.sh
```

Notas:

- `preview` (en `eas.json`) es el perfil de pruebas internas: APK con `distribution: internal` y
  las mismas variables del environment `production`.
- `EXPO_PUBLIC_API_URL` **se embebe en el bundle** en tiempo de compilacion. No es un secreto
  (cualquiera puede leerla en el APK) y tiene que ser `https`, porque `src/constants/config.ts`
  aborta al arrancar si no lo es.
- `/android` es generado por `expo prebuild`: no se commitea ni se edita a mano.
