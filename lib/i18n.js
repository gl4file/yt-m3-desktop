'use strict';

// Localization of the mod's own UI (Drawer + settings.html), not YouTube's UI.
const LANGUAGES = Object.freeze([
  { id: 'ru', label: 'Русский' },
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
  { id: 'de', label: 'Deutsch' },
  { id: 'es', label: 'Español' },
  { id: 'fr', label: 'Français' },
  { id: 'pt', label: 'Português' },
  { id: 'ja', label: '日本語' },
  { id: 'ko', label: '한국어' },
  { id: 'uk', label: 'Українська' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'it', label: 'Italiano' }
]);

const FONT_STYLES = Object.freeze([
  { id: 'sans', label: 'Sans', stack: 'system-ui, "Segoe UI", Roboto, Arial, sans-serif' },
  { id: 'rounded', label: 'Rounded', stack: '"Nunito", "Quicksand", "Segoe UI Variable", "Trebuchet MS", system-ui, sans-serif' },
  { id: 'serif', label: 'Serif', stack: 'Georgia, "Times New Roman", serif' }
]);

const STRINGS = {
  ru: {
    theme: 'Тема', mode: 'Режим', palette: 'Палитра Material You',
    cornerRadius: 'Скругление углов', avatarShape: 'Форма аватара',
    amoled: 'AMOLED (чистый чёрный)', hideAds: 'Скрывать рекламу',
    reduceMotion: 'Без анимаций', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord Client ID', language: 'Язык мода', fontStyle: 'Шрифт мода',
    plugins: 'Плагины', noPlugins: 'Локальных плагинов пока нет. Положите .js или .css файл в папку plugins.',
    pluginsWarning: 'Внимание: node:vm — не граница безопасности. Плагины выполняются в процессе мода и имеют доступ к странице YouTube. Включайте только плагины, исходник которых вы проверили.',
    openProjectDir: 'Папка проекта', openUserDir: 'Мои плагины', refresh: 'Обновить',
    pluginHint: 'Укажите Client ID приложения из Discord Developer Portal, чтобы включить Rich Presence.',
    modShort: "Мод",
    modSettings: "Настройки мода",
    pluginHintDiscord: "Укажите Client ID приложения из Discord Developer Portal, чтобы включить Rich Presence."
  },
  en: {
    theme: 'Theme', mode: 'Mode', palette: 'Material You palette',
    cornerRadius: 'Corner rounding', avatarShape: 'Avatar shape',
    amoled: 'AMOLED (pure black)', hideAds: 'Block ads',
    reduceMotion: 'Reduce motion', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord Client ID', language: 'Mod language', fontStyle: 'Mod font',
    plugins: 'Plugins', noPlugins: 'No local plugins yet. Put a .js or .css file into the plugins folder.',
    pluginsWarning: 'Warning: node:vm is not a security boundary. Plugins run inside the mod process with access to the YouTube page. Only enable plugins whose source you have reviewed.',
    openProjectDir: 'Project folder', openUserDir: 'My plugins', refresh: 'Refresh',
    pluginHint: 'Enter your application Client ID from the Discord Developer Portal to enable Rich Presence.',
    modShort: "Mod",
    modSettings: "Mod settings",
    pluginHintDiscord: "Enter your application Client ID from the Discord Developer Portal to enable Rich Presence."
  },
  zh: {
    theme: '主题', mode: '模式', palette: 'Material You 配色',
    cornerRadius: '圆角大小', avatarShape: '头像形状',
    amoled: 'AMOLED（纯黑）', hideAds: '屏蔽广告',
    reduceMotion: '减少动画', discordRpc: 'Discord 状态显示',
    discordClientId: 'Discord 客户端 ID', language: '模组语言', fontStyle: '模组字体',
    plugins: '插件', noPlugins: '暂无本地插件。请将 .js 或 .css 文件放入 plugins 文件夹。',
    pluginsWarning: '警告：node:vm 不是安全边界。插件在模组进程中运行并可访问 YouTube 页面。请只启用已自行审阅源码的插件。',
    openProjectDir: '项目目录', openUserDir: '我的插件', refresh: '刷新',
    pluginHint: '请填写 Discord 开发者门户中的应用 Client ID 以启用 Rich Presence。',
    modShort: "模组",
    modSettings: "模组设置",
    pluginHintDiscord: "请填写 Discord 开发者门户中的应用 Client ID 以启用 Rich Presence。"
  },
  de: {
    theme: 'Design', mode: 'Modus', palette: 'Material You-Palette',
    cornerRadius: 'Eckenradius', avatarShape: 'Avatarform',
    amoled: 'AMOLED (reines Schwarz)', hideAds: 'Werbung ausblenden',
    reduceMotion: 'Animationen reduzieren', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord Client ID', language: 'Mod-Sprache', fontStyle: 'Mod-Schriftart',
    plugins: 'Plugins', noPlugins: 'Noch keine lokalen Plugins. Lege eine .js- oder .css-Datei in den Ordner plugins.',
    pluginsWarning: 'Warnung: node:vm ist keine Sicherheitsgrenze. Plugins laufen im Mod-Prozess mit Zugriff auf die YouTube-Seite. Aktiviere nur Plugins, deren Quellcode du geprüft hast.',
    openProjectDir: 'Projektordner', openUserDir: 'Meine Plugins', refresh: 'Aktualisieren',
    pluginHint: 'Gib die Client ID deiner Discord-App aus dem Developer Portal ein.',
    modShort: "Mod",
    modSettings: "Mod-Einstellungen",
    pluginHintDiscord: "Gib die Client ID deiner App aus dem Discord Developer Portal ein, um Rich Presence zu aktivieren."
  },
  es: {
    theme: 'Tema', mode: 'Modo', palette: 'Paleta Material You',
    cornerRadius: 'Redondeo de esquinas', avatarShape: 'Forma del avatar',
    amoled: 'AMOLED (negro puro)', hideAds: 'Ocultar anuncios',
    reduceMotion: 'Reducir animaciones', discordRpc: 'Discord Rich Presence',
    discordClientId: 'ID de cliente de Discord', language: 'Idioma del mod', fontStyle: 'Fuente del mod',
    plugins: 'Plugins', noPlugins: 'Aún no hay plugins locales. Coloca un archivo .js o .css en la carpeta plugins.',
    pluginsWarning: 'Aviso: node:vm no es una barrera de seguridad. Los plugins se ejecutan en el proceso del mod con acceso a la página de YouTube. Activa solo plugins cuyo código hayas revisado.',
    openProjectDir: 'Carpeta del proyecto', openUserDir: 'Mis plugins', refresh: 'Actualizar',
    pluginHint: 'Introduce el Client ID de tu aplicación en el Portal de Desarrolladores de Discord.',
    modShort: "Mod",
    modSettings: "Ajustes del mod",
    pluginHintDiscord: "Introduce el Client ID de tu aplicación del Portal de Desarrolladores de Discord para activar Rich Presence."
  },
  fr: {
    theme: 'Thème', mode: 'Mode', palette: 'Palette Material You',
    cornerRadius: 'Arrondi des coins', avatarShape: 'Forme de l’avatar',
    amoled: 'AMOLED (noir pur)', hideAds: 'Masquer les publicités',
    reduceMotion: 'Réduire les animations', discordRpc: 'Discord Rich Presence',
    discordClientId: 'ID client Discord', language: 'Langue du mod', fontStyle: 'Police du mod',
    plugins: 'Plugins', noPlugins: 'Aucun plugin local. Placez un fichier .js ou .css dans le dossier plugins.',
    pluginsWarning: 'Attention : node:vm n’est pas une frontière de sécurité. Les plugins s’exécutent dans le processus du mod avec accès à la page YouTube. N’activez que des plugins dont vous avez vérifié le code.',
    openProjectDir: 'Dossier du projet', openUserDir: 'Mes plugins', refresh: 'Actualiser',
    pluginHint: 'Saisissez l’ID client de votre application depuis le portail développeur Discord.',
    modShort: "Mod",
    modSettings: "Paramètres du mod",
    pluginHintDiscord: "Saisissez l’ID client de votre application depuis le portail développeur Discord pour activer Rich Presence."
  },
  pt: {
    theme: 'Tema', mode: 'Modo', palette: 'Paleta Material You',
    cornerRadius: 'Arredondamento', avatarShape: 'Forma do avatar',
    amoled: 'AMOLED (preto puro)', hideAds: 'Ocultar anúncios',
    reduceMotion: 'Reduzir animações', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Client ID do Discord', language: 'Idioma do mod', fontStyle: 'Fonte do mod',
    plugins: 'Plugins', noPlugins: 'Ainda não há plugins locais. Coloque um arquivo .js ou .css na pasta plugins.',
    pluginsWarning: 'Aviso: node:vm não é uma barreira de segurança. Os plugins executam no processo do mod com acesso à página do YouTube. Ative apenas plugins cujo código você revisou.',
    openProjectDir: 'Pasta do projeto', openUserDir: 'Meus plugins', refresh: 'Atualizar',
    pluginHint: 'Informe o Client ID do seu aplicativo no Portal de Desenvolvedores do Discord.',
    modShort: "Mod",
    modSettings: "Configurações do mod",
    pluginHintDiscord: "Informe o Client ID do seu aplicativo no Portal de Desenvolvedores do Discord para ativar o Rich Presence."
  },
  ja: {
    theme: 'テーマ', mode: 'モード', palette: 'Material You パレット',
    cornerRadius: '角の丸み', avatarShape: 'アバターの形',
    amoled: 'AMOLED（純黒）', hideAds: '広告を非表示',
    reduceMotion: 'アニメーションを減らす', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord クライアント ID', language: 'Mod の言語', fontStyle: 'Mod のフォント',
    plugins: 'プラグイン', noPlugins: 'ローカルプラグインはまだありません。plugins フォルダに .js または .css を置いてください。',
    pluginsWarning: '警告: node:vm はセキュリティ境界ではありません。プラグインは Mod プロセス内で実行され YouTube ページにアクセスできます。ソースを確認したプラグインのみ有効にしてください。',
    openProjectDir: 'プロジェクトフォルダ', openUserDir: 'マイプラグイン', refresh: '更新',
    pluginHint: 'Discord Developer Portal のアプリケーション Client ID を入力してください。',
    modShort: "Mod",
    modSettings: "Mod 設定",
    pluginHintDiscord: "Discord Developer Portal のアプリケーション Client ID を入力すると Rich Presence が有効になります。"
  },
  ko: {
    theme: '테마', mode: '모드', palette: 'Material You 팔레트',
    cornerRadius: '모서리 둥글기', avatarShape: '아바타 모양',
    amoled: 'AMOLED (순수 검정)', hideAds: '광고 차단',
    reduceMotion: '애니메이션 줄이기', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord 클라이언트 ID', language: 'Mod 언어', fontStyle: 'Mod 글꼴',
    plugins: '플러그인', noPlugins: '로컬 플러그인이 없습니다. plugins 폴더에 .js 또는 .css 파일을 넣으세요.',
    pluginsWarning: '경고: node:vm은 보안 경계가 아닙니다. 플러그인은 Mod 프로세스에서 실행되며 YouTube 페이지에 접근할 수 있습니다. 직접 확인한 소스의 플러그인만 활성화하세요.',
    openProjectDir: '프로젝트 폴더', openUserDir: '내 플러그인', refresh: '새로고침',
    pluginHint: 'Discord 개발자 포털의 앱 Client ID를 입력하세요.',
    modShort: "Mod",
    modSettings: "Mod 설정",
    pluginHintDiscord: "Discord 개발자 포털의 앱 Client ID를 입력하면 Rich Presence가 활성화됩니다."
  },
  uk: {
    theme: 'Тема', mode: 'Режим', palette: 'Палитра Material You',
    cornerRadius: 'Скруглення кутів', avatarShape: 'Форма аватара',
    amoled: 'AMOLED (чистий чорний)', hideAds: 'Приховувати рекламу',
    reduceMotion: 'Без анімацій', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord Client ID', language: 'Мова моду', fontStyle: 'Шрифт моду',
    plugins: 'Плагіни', noPlugins: 'Локальних плагінів поки немає. Покладіть .js або .css у теку plugins.',
    pluginsWarning: 'Увага: node:vm не є межею безпеки. Плагіни виконуються в процесі моду з доступом до сторінки YouTube. Увімкніть лише плагіни, вихідний код яких ви перевірили.',
    openProjectDir: 'Тека проєкту', openUserDir: 'Мої плагіни', refresh: 'Оновити',
    pluginHint: 'Вкажіть Client ID застосунку з Discord Developer Portal.',
    modShort: "Мод",
    modSettings: "Налаштування моду",
    pluginHintDiscord: "Вкажіть Client ID застосунку з Discord Developer Portal, щоб увімкнути Rich Presence."
  },
  tr: {
    theme: 'Tema', mode: 'Mod', palette: 'Material You paleti',
    cornerRadius: 'Köşe yuvarlama', avatarShape: 'Avatar şekli',
    amoled: 'AMOLED (saf siyah)', hideAds: 'Reklamları gizle',
    reduceMotion: 'Animasyonları azalt', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Discord Client ID', language: 'Mod dili', fontStyle: 'Mod yazı tipi',
    plugins: 'Eklentiler', noPlugins: 'Yerel eklenti yok. plugins klasörüne .js veya .css dosyası ekleyin.',
    pluginsWarning: 'Uyarı: node:vm bir güvenlik sınırı değildir. Eklentiler mod sürecinde çalışır ve YouTube sayfasına erişebilir. Yalnızca kaynak kodunu incelediğiniz eklentileri etkinleştirin.',
    openProjectDir: 'Proje klasörü', openUserDir: 'Eklentilerim', refresh: 'Yenile',
    pluginHint: 'Rich Presence için Discord Developer Portal uygulama Client ID değerini girin.',
    modShort: "Mod",
    modSettings: "Mod ayarları",
    pluginHintDiscord: "Rich Presence için Discord Developer Portal uygulama Client ID değerini girin."
  },
  it: {
    theme: 'Tema', mode: 'Modalità', palette: 'Palette Material You',
    cornerRadius: 'Arrotondamento angoli', avatarShape: 'Forma avatar',
    amoled: 'AMOLED (nero puro)', hideAds: 'Nascondi annunci',
    reduceMotion: 'Riduci animazioni', discordRpc: 'Discord Rich Presence',
    discordClientId: 'Client ID Discord', language: 'Lingua del mod', fontStyle: 'Carattere del mod',
    plugins: 'Plugin', noPlugins: 'Nessun plugin locale. Inserisci un file .js o .css nella cartella plugins.',
    pluginsWarning: 'Attenzione: node:vm non è una barriera di sicurezza. I plugin girano nel processo del mod con accesso alla pagina YouTube. Abilita solo plugin di cui hai verificato il codice.',
    openProjectDir: 'Cartella progetto', openUserDir: 'I miei plugin', refresh: 'Aggiorna',
    pluginHint: 'Inserisci il Client ID della tua app dal Discord Developer Portal.',
    modShort: "Mod",
    modSettings: "Impostazioni mod",
    pluginHintDiscord: "Inserisci il Client ID della tua app dal Discord Developer Portal per attivare Rich Presence."
  }
};

function getValidLanguageId(id) {
  return LANGUAGES.some((l) => l.id === id) ? id : 'ru';
}

function getValidFontStyleId(id) {
  return FONT_STYLES.some((f) => f.id === id) ? id : 'sans';
}

function getFontStack(id) {
  return (FONT_STYLES.find((f) => f.id === getValidFontStyleId(id)) || FONT_STYLES[0]).stack;
}

function t(lang, key) {
  const dict = STRINGS[getValidLanguageId(lang)] || STRINGS.ru;
  return dict[key] || STRINGS.ru[key] || key;
}

module.exports = {
  LANGUAGES,
  FONT_STYLES,
  STRINGS,
  getValidLanguageId,
  getValidFontStyleId,
  getFontStack,
  t
};
