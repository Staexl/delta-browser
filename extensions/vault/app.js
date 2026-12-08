// Delta Vault: a local, encrypted password manager.
// Storage format (.svault v2) and crypto parameters are unchanged from the original app.

// =====================================================
// ICON SYSTEM & SVG PATHS
// =====================================================
const ICONS = {
  'lock': `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>`,
  'shield': `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>`,
  'database': `<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path>`,
  'unlock': `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>`,
  'eye': `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>`,
  'eye-slash': `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`,
  'circle-exclamation': `<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>`,
  'triangle-exclamation': `<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>`,
  'shield-halved': `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>`,
  'shield-check': `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M9 11l2 2 4-4"></path>`,
  'circle-info': `<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>`,
  'chart-pie': `<path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path><path d="M22 12A10 10 0 0 0 12 2v10z"></path>`,
  'vault': `<rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="12" cy="12" r="4"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line>`,
  'star': `<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>`,
  'dice': `<rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><circle cx="15.5" cy="15.5" r="1.5"></circle><circle cx="15.5" cy="8.5" r="1.5"></circle><circle cx="8.5" cy="15.5" r="1.5"></circle><circle cx="12" cy="12" r="1.5"></circle>`,
  'gear': `<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>`,
  'magnifying-glass': `<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>`,
  'plus': `<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>`,
  'key': `<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"></path>`,
  'tags': `<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line>`,
  'arrow-right': `<line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>`,
  'th': `<rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect>`,
  'heart': `<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>`,
  'briefcase': `<rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>`,
  'envelope': `<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline>`,
  'landmark': `<line x1="3" y1="22" x2="21" y2="22"></line><line x1="6" y1="18" x2="6" y2="11"></line><line x1="10" y1="18" x2="10" y2="11"></line><line x1="14" y1="18" x2="14" y2="11"></line><line x1="18" y1="18" x2="18" y2="11"></line><polygon points="12 2 2 7 22 7 12 2"></polygon>`,
  'bag-shopping': `<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path>`,
  'gamepad': `<rect x="2" y="6" width="20" height="12" rx="2"></rect><line x1="6" y1="12" x2="10" y2="12"></line><line x1="8" y1="10" x2="8" y2="14"></line><circle cx="15.5" cy="12" r="1"></circle><circle cx="18" cy="12" r="1"></circle>`,
  'circle-dot': `<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="1"></circle>`,
  'rotate': `<polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>`,
  'copy': `<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>`,
  'lightbulb': `<path d="M9 21h6"></path><path d="M9 18h6"></path><path d="M10 15c-2.23 0-4-1.77-4-4a4 4 0 0 1 8 0c0 2.23-1.77 4-4 4z"></path><path d="M12 2v1"></path><path d="M12 12v1"></path><path d="M5.64 5.64l.7.7"></path><path d="M18.36 18.36l-.7-.7"></path><path d="M1 12h1"></path><path d="M22 12h-1"></path><path d="M18.36 5.64l-.7.7"></path><path d="M5.64 18.36l.7-.7"></path>`,
  'download': `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>`,
  'upload': `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line>`,
  'trash': `<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>`,
  'xmark': `<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>`,
  'globe': `<circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>`,
  'user': `<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>`,
  'link': `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>`,
  'floppy-disk': `<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline>`,
  'pen': `<path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path>`,
  'circle-check': `<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>`,
  'file-import': `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="11"></line><polyline points="9 14 12 11 15 14"></polyline>`,
  'arrow-right-to-bracket': `<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line>`,
  'arrows-rotate': `<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>`,
  'link-slash': `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path><line x1="3" y1="3" x2="21" y2="21"></line>`
};

function getIcon(name, isSolid = false) {
  let cleanName = name.replace(/^fa-(solid|regular|brand)?\s*/, '').replace(/^fa-/, '');
  const path = ICONS[cleanName] || ICONS['circle-dot'];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="icon icon-${cleanName} ${isSolid ? 'icon-solid' : ''}">${path}</svg>`;
}

function replaceStaticIcons() {
  document.querySelectorAll('i[class*="fa-"]').forEach(el => {
    let iconName = '';
    el.classList.forEach(cls => {
      if (cls.startsWith('fa-') && cls !== 'fa-solid' && cls !== 'fa-regular' && cls !== 'fa-brands') {
        iconName = cls.substring(3);
      }
    });
    if (iconName) {
      el.innerHTML = getIcon(iconName, false);
      el.classList.remove('fa-solid', 'fa-regular', 'fa-brands');
      el.classList.add('icon-container');
    }
  });
}

// =====================================================
// PASSPHRASE WORDLIST (512 Words)
// =====================================================
const WORDLIST = [
  "about", "above", "across", "act", "active", "actor", "add", "address", "adopt", "adult",
  "advice", "advise", "affect", "after", "again", "against", "age", "agency", "agent", "agree",
  "ahead", "aim", "air", "alarm", "album", "alcohol", "alert", "alike", "alive", "all",
  "allow", "almost", "alone", "along", "already", "also", "alter", "always", "among", "amount",
  "ancient", "anger", "angle", "angry", "animal", "ankle", "announce", "annual", "another", "answer",
  "antenna", "antique", "anxiety", "any", "apart", "apology", "appear", "apple", "apron", "arch",
  "arctic", "area", "argue", "arm", "armed", "armor", "army", "around", "arrange", "arrest",
  "arrow", "art", "article", "artist", "ash", "aside", "ask", "aspect", "assault", "asset",
  "assist", "assume", "asthma", "athlete", "atom", "attack", "attic", "attitude", "attract", "audio",
  "audit", "author", "auto", "autumn", "average", "avoid", "awake", "award", "aware", "away",
  "awesome", "awful", "awkward", "axis", "baby", "bachelor", "back", "bacon", "badge", "bag",
  "balance", "balcony", "ball", "bamboo", "banana", "band", "banner", "bar", "bare", "bark",
  "barrel", "barrier", "base", "basic", "basket", "battle", "beach", "beam", "bean", "bear",
  "beast", "beat", "beauty", "because", "become", "beef", "beer", "before", "begin", "behave",
  "behind", "behold", "belief", "bell", "belly", "belong", "below", "belt", "bench", "benefit",
  "best", "bet", "better", "between", "beyond", "bicycle", "bid", "bike", "bind", "biology",
  "bird", "birth", "bit", "bite", "black", "blade", "blame", "blanket", "blast", "bleach",
  "bless", "blind", "blink", "block", "blonde", "blood", "blossom", "blue", "blur", "blush",
  "board", "boat", "body", "boil", "bold", "bolt", "bomb", "bond", "bone", "bonus",
  "book", "boom", "boost", "boot", "border", "boring", "borrow", "boss", "both", "bother",
  "bottle", "bottom", "bounce", "box", "boy", "bracket", "brain", "brand", "brass", "brave",
  "bread", "breeze", "brick", "bridge", "brief", "bright", "bring", "brisk", "broad", "bronze",
  "brother", "brown", "brush", "bubble", "bucket", "budget", "buffalo", "build", "bulb", "bullet",
  "bundle", "bunker", "burden", "burger", "burst", "bus", "bush", "business", "busy", "butter",
  "buyer", "buzz", "cabin", "cable", "cactus", "cage", "cake", "call", "calm", "camera",
  "camp", "can", "canal", "cancel", "candy", "cannon", "canoe", "canvas", "canyon", "capable",
  "capital", "captain", "car", "carbon", "card", "cargo", "carpet", "carry", "cart", "carve",
  "case", "cash", "casino", "castle", "cat", "cathedral", "cattle", "cause", "cave", "ceiling",
  "celery", "cell", "cement", "census", "century", "cereal", "certain", "chain", "chair", "chalk",
  "champion", "chance", "change", "channel", "chaos", "chapter", "charge", "chase", "chat", "cheap",
  "check", "cheese", "chef", "cherry", "chest", "chicken", "chief", "child", "chimney", "chin",
  "chip", "choice", "choir", "choke", "choose", "chronic", "chunk", "churn", "cider", "cigar",
  "cinema", "circle", "citizen", "city", "civil", "claim", "clam", "clan", "clarity", "clash",
  "class", "claw", "clay", "clean", "clear", "clerk", "clever", "click", "client", "cliff",
  "climb", "clinic", "clip", "clock", "clog", "close", "cloth", "cloud", "clover", "club",
  "clump", "cluster", "clutch", "coach", "coal", "coast", "coconut", "code", "coffee", "coil",
  "coin", "cold", "collar", "collect", "colony", "color", "column", "combat", "combine", "come",
  "comfort", "comic", "common", "company", "concert", "conduct", "confirm", "congress", "connect", "consider",
  "control", "convince", "cook", "cool", "copper", "copy", "coral", "core", "corn", "corner",
  "corona", "correct", "cost", "cotton", "couch", "cougar", "cough", "could", "count", "country",
  "couple", "courage", "cousin", "cover", "coyote", "crab", "cradle", "craft", "cram", "crane",
  "crash", "crater", "crawl", "crazy", "cream", "credit", "creek", "crew", "cricket", "crime",
  "crisp", "critic", "crop", "cross", "crowd", "crucial", "cruel", "cruise", "crumble", "crust",
  "cry", "crystal", "cube", "culture", "cup", "cupboard", "curious", "current", "curtain", "curve",
  "cushion", "custom", "cute", "cycle", "cynic", "dad", "damage", "damp", "dance", "danger",
  "daring", "dark", "darling", "date", "daughter", "dawn", "day", "deal", "debate", "debris",
  "decade", "december", "decide", "decline", "decorate", "decrease", "deer", "defense", "define", "defy",
  "degree", "delay", "deliver", "demand", "demise", "denial", "dentist", "deny", "depart", "depend",
  "deposit", "depth", "deputy", "derive", "desert", "design", "desk", "despair", "destroy", "detail",
  "detect", "device", "devote", "diagram", "dial", "diamond", "diary", "dice", "diesel", "diet",
  "differ", "difficult", "digest", "digital", "dignity", "dilemma", "dinner", "dinosaur", "direct", "dirt",
  "disaster", "discover", "disease", "dish", "dismiss", "disorder", "display", "distance", "divert", "divide",
  "divorce", "dizzy", "doctor", "document", "dog", "doll", "dolphin", "domain", "donor", "door", "dose",
  "double", "dove", "draft", "dragon", "drain", "drama", "drastic", "draw", "dream", "dress",
  "drift", "drill", "drink", "drip", "drive", "drop", "drum", "dry", "duck", "duct",
  "due", "duel", "duet", "duke", "dull", "dumb", "dune", "during", "dust", "dutch",
  "duty", "dwarf", "dynamic", "eager", "eagle", "early", "earn", "earth", "ease", "east",
  "easy", "echo", "ecology", "economy", "edge", "edit", "educate"
];

// =====================================================
// CRYPTO MANAGER
// =====================================================
const Crypto = {
  async deriveKey(password, salt) {
    const enc = new TextEncoder();
    const raw = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
      raw,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  },
  async encrypt(data, key) {
    const enc = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)));
    return { iv: Array.from(iv), data: Array.from(new Uint8Array(encrypted)) };
  },
  async decrypt(encObj, key) {
    const dec = new TextDecoder();
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(encObj.iv) },
      key,
      new Uint8Array(encObj.data)
    );
    return JSON.parse(dec.decode(decrypted));
  },
  async generateVaultKey() {
    return crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
  },
  async wrapVaultKey(vaultKey, wrapperKey) {
    const rawKey = await crypto.subtle.exportKey('raw', vaultKey);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      wrapperKey,
      rawKey
    );
    return { iv: Array.from(iv), data: Array.from(new Uint8Array(encrypted)) };
  },
  async unwrapVaultKey(encObj, wrapperKey) {
    const decryptedRaw = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(encObj.iv) },
      wrapperKey,
      new Uint8Array(encObj.data)
    );
    return crypto.subtle.importKey(
      'raw',
      decryptedRaw,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
  }
};

// =====================================================
// STATE
// =====================================================
let state = {
  key: null, // Decrypted vaultKey (CryptoKey)
  pwSalt: null,
  encVaultKeyByPw: null,
  recoverySalt: null,
  encVaultKeyByRecovery: null,
  vault: { entries: [] },
  autoLockMinutes: 5,
  lockTimer: null,
  lockCountdown: null,
  currentView: 'dashboard',
  currentCat: 'all',
  searchQuery: '',
  generatedPassword: '',
  tempRecoveryPhrase: '', // Holds recovery phrase temporarily to display to the user
  fileHandle: null,       // FileSystemFileHandle for syncing
  hasUnsavedChanges: false, // Flag for fallback warn/prompt
  isSyncing: false        // Sync execution flag
};

// =====================================================
// STORAGE & FILE SYNC
// =====================================================
const STORE_KEY = 'deltavault_data';
const BACKUP_KEY = 'deltavault_last_backup';
const DB_NAME = 'DeltaVaultFS';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'file_handle';
const isFileSystemAccessSupported = typeof window.showSaveFilePicker === 'function';

function getSavedFileHandle() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = (e) => {
        e.target.result.createObjectStore(STORE_NAME);
      };
      request.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(HANDLE_KEY);
        getReq.onsuccess = () => resolve(getReq.result || null);
        getReq.onerror = () => resolve(null);
      };
      request.onerror = () => resolve(null);
    } catch (err) {
      console.error('IndexedDB open error:', err);
      resolve(null);
    }
  });
}

function saveFileHandle(handle) {
  return new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = (e) => {
        e.target.result.createObjectStore(STORE_NAME);
      };
      request.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const putReq = store.put(handle, HANDLE_KEY);
        putReq.onsuccess = () => resolve();
        putReq.onerror = (err) => reject(err);
      };
      request.onerror = (err) => reject(err);
    } catch (err) {
      reject(err);
    }
  });
}

function removeFileHandle() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const delReq = store.delete(HANDLE_KEY);
        delReq.onsuccess = () => resolve();
        delReq.onerror = () => resolve();
      };
      request.onerror = () => resolve();
    } catch (err) {
      resolve();
    }
  });
}

async function verifyFileHandlePermission(fileHandle, readWrite) {
  if (!fileHandle) return false;
  const options = {};
  if (readWrite) options.mode = 'readwrite';
  try {
    if ((await fileHandle.queryPermission(options)) === 'granted') {
      return true;
    }
    if ((await fileHandle.requestPermission(options)) === 'granted') {
      return true;
    }
  } catch (err) {
    console.error('Error verifying file permission:', err);
  }
  return false;
}

async function writeToLinkedFile(text) {
  if (!state.fileHandle) return false;
  try {
    const isPermitted = await verifyFileHandlePermission(state.fileHandle, true);
    if (!isPermitted) return false;
    const writable = await state.fileHandle.createWritable();
    await writable.write(text);
    await writable.close();
    return true;
  } catch (err) {
    console.error('Failed to write to linked file:', err);
    return false;
  }
}

async function linkFile() {
  if (!isFileSystemAccessSupported) {
    toast('Linking a file is not supported in this browser.', 'error');
    return;
  }
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: `delta-vault-backup-${new Date().toISOString().slice(0,10)}.svault`,
      types: [{
        description: 'Delta Vault Backup',
        accept: { 'application/json': ['.svault'] }
      }]
    });
    state.fileHandle = handle;
    await saveFileHandle(handle);
    toast('File linked successfully!', 'success');
    if (state.key) {
      await saveVault();
    }
    renderSyncUI();
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.error(err);
      toast('Failed to link file: ' + err.message, 'error');
    }
  }
}

async function unlinkFile() {
  state.fileHandle = null;
  await removeFileHandle();
  toast('File unlinked.', 'info');
  renderSyncUI();
}

function renderSyncUI() {
  const sidebar = document.getElementById('sidebar-sync-container');
  const settingsActions = document.getElementById('settings-sync-actions');
  const settingsSub = document.getElementById('settings-sync-sub');

  if (!sidebar || !settingsActions) return;

  // Only show sidebar sync info when logged into the app
  if (!state.key) {
    sidebar.classList.add('hidden');
    return;
  }
  sidebar.classList.remove('hidden');

  if (!state.fileHandle) {
    // UNLINKED STATE
    if (isFileSystemAccessSupported) {
      sidebar.innerHTML = `
        <div class="sync-status-row">
          <span>File sync</span>
          <span class="sync-badge unlinked">Unlinked</span>
        </div>
        <button type="button" class="sync-action-link" data-action="linkFile"><i class="fa-solid fa-link"></i> Link local file</button>
      `;
      settingsActions.innerHTML = `
        <button class="btn btn-ghost btn-sm" data-action="linkFile"><i class="fa-solid fa-link"></i> Link Local File</button>
      `;
      if (settingsSub) settingsSub.textContent = 'Auto-saves changes directly to your local file once linked.';
    } else {
      sidebar.innerHTML = `
        <div class="sync-status-row">
          <span>File sync</span>
          <span class="sync-badge unlinked">Unsupported</span>
        </div>
        <div class="sync-note">This browser cannot write to a linked file. Export manual backups regularly.</div>
      `;
      settingsActions.innerHTML = `
        <span class="sync-note"><i class="fa-solid fa-circle-info"></i> Unsupported in this browser</span>
      `;
      if (settingsSub) settingsSub.textContent = 'Direct file writing is unsupported in this browser. Use manual Export instead.';
    }
  } else {
    // LINKED STATE
    const fileName = state.fileHandle.name || 'vault.svault';

    if (state.isSyncing) {
      sidebar.innerHTML = `
        <div class="sync-status-row">
          <span>File sync</span>
          <span class="sync-badge synced">Syncing...</span>
        </div>
        <div class="sync-note">Writing to ${escHtml(fileName)}</div>
      `;
      settingsActions.innerHTML = `
        <span class="sync-badge synced">Syncing...</span>
      `;
    } else if (state.hasUnsavedChanges) {
      sidebar.innerHTML = `
        <div class="sync-status-row">
          <span>File sync</span>
          <span class="sync-badge warning">Unsaved</span>
        </div>
        <div class="sync-links">
          <button type="button" class="sync-action-link" data-action="saveVault"><i class="fa-solid fa-arrows-rotate"></i> Authorize / Sync</button>
          <button type="button" class="sync-action-link danger" data-action="unlinkFile">Unlink</button>
        </div>
      `;
      settingsActions.innerHTML = `
        <span class="sync-badge warning"><i class="fa-solid fa-triangle-exclamation"></i> Unsaved / Needs Auth</span>
        <button class="btn btn-primary btn-sm" data-action="saveVault"><i class="fa-solid fa-arrows-rotate"></i> Authorize &amp; Sync</button>
        <button class="btn btn-ghost btn-sm" data-action="unlinkFile"><i class="fa-solid fa-link-slash"></i> Unlink</button>
      `;
      if (settingsSub) settingsSub.textContent = `Linked to ${fileName}. Click Authorize to resume auto-saves.`;
    } else {
      sidebar.innerHTML = `
        <div class="sync-status-row">
          <span>File sync</span>
          <span class="sync-badge synced"><i class="fa-solid fa-circle-check"></i> Synced</span>
        </div>
        <div class="sync-links">
          <span class="sync-file" title="${escAttr(fileName)}">${escHtml(fileName)}</span>
          <button type="button" class="sync-action-link danger" data-action="unlinkFile">Unlink</button>
        </div>
      `;
      settingsActions.innerHTML = `
        <span class="sync-badge synced"><i class="fa-solid fa-circle-check"></i> Connected: ${escHtml(fileName)}</span>
        <button class="btn btn-ghost btn-sm" data-action="unlinkFile"><i class="fa-solid fa-link-slash"></i> Unlink</button>
      `;
      if (settingsSub) settingsSub.textContent = `Successfully connected to ${fileName}. All changes will automatically write to this file.`;
    }
  }
  replaceStaticIcons();
}

async function saveVault() {
  if (!state.key) return;
  try {
    const encrypted = await Crypto.encrypt(state.vault, state.key);
    const dataString = JSON.stringify({
      version: 2,
      encVault: encrypted,
      pwSalt: state.pwSalt ? Array.from(state.pwSalt) : null,
      encVaultKeyByPw: state.encVaultKeyByPw,
      recoverySalt: state.recoverySalt ? Array.from(state.recoverySalt) : null,
      encVaultKeyByRecovery: state.encVaultKeyByRecovery
    });
    
    // Always save to localStorage as a hot cache
    localStorage.setItem(STORE_KEY, dataString);
    
    // Try to write to linked file if available
    if (state.fileHandle) {
      state.isSyncing = true;
      renderSyncUI();
      const success = await writeToLinkedFile(dataString);
      state.isSyncing = false;
      if (success) {
        state.hasUnsavedChanges = false;
        toast('Vault synced with file successfully.', 'success');
      } else {
        state.hasUnsavedChanges = true;
        toast('Sync failed. Please grant permission to update the linked file.', 'error');
      }
    } else {
      // In Safari/fallback or unlinked mode
      state.hasUnsavedChanges = false;
    }
    renderSyncUI();
  } catch (err) {
    console.error(err);
    toast('Error saving vault data: ' + err.message, 'error');
  }
}

function getStoredData() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error('Failed to read localStorage:', err);
    return null;
  }
}

// =====================================================
// COMMON-PASSWORD CHECK
// =====================================================
// Guessing tools try common words, keyboard runs, sequences and years first,
// also in look-alike spellings such as P@ssw0rd. This check runs on this device
// only: it marks those parts of a password and counts the characters left over.
// Fewer than 6 means a common password with small changes, like "Password123!".
const COMMON_WORDS = (
  'password passwort passwd pass letmein welcome admin administrator login master secret ' +
  'security secure access default changeme guest user test qwerty azerty iloveyou loveyou ' +
  'love lover monkey dragon shadow sunshine princess football baseball soccer hockey ' +
  'basketball superman batman spiderman starwars pokemon freedom whatever trustno hello ' +
  'hunter ranger killer charlie michael jordan jennifer thomas robert daniel andrew joshua ' +
  'jessica ashley amanda george harley tigger pepper ginger buster summer winter spring ' +
  'autumn flower cookie cheese chocolate banana orange purple silver golden diamond ' +
  'computer internet google facebook instagram gmail yahoo hotmail outlook microsoft ' +
  'windows apple iphone samsung android netflix youtube twitter tiktok whatsapp snapchat ' +
  'amazon paypal bitcoin money family friend baby angel heaven forever lucky happy smile ' +
  'beautiful mother father sister brother liverpool chelsea arsenal barcelona madrid ' +
  'juventus ronaldo messi mustang ferrari mercedes porsche matrix ninja zombie gamer ' +
  'player minecraft fortnite delta vault'
).split(' ');
const KEYBOARD_RUNS = ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
  '1qaz2wsx3edc4rfv5tgb', 'qazwsxedcrfvtgbyhn', '!@#$%^&*()'];
const LOOK_ALIKES = { '0': 'o', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g',
  '@': 'a', '$': 's', '!': 'i', '+': 't' };

function unLeet(s, one) {
  let out = '';
  for (const ch of s) out += ch === '1' ? one : (LOOK_ALIKES[ch] || ch);
  return out;
}

function isCommonPassword(pw) {
  if (!pw) return false;
  const lower = pw.toLowerCase();
  if (/^(.+?)\1+$/.test(lower)) return true;                 // abcabcabc, PassPass
  const n = lower.length;
  const covered = new Array(n).fill(false);
  const mark = (at, len) => { for (let k = at; k < at + len && k < n; k++) covered[k] = true; };
  for (const v of [lower, unLeet(lower, 'i'), unLeet(lower, 'l')]) {
    for (const word of COMMON_WORDS) {
      for (let at = v.indexOf(word); at !== -1; at = v.indexOf(word, at + 1)) mark(at, word.length);
    }
    for (const run of KEYBOARD_RUNS) {
      for (const row of [run, [...run].reverse().join('')]) {
        for (let i = 0; i + 4 <= n; i++) {
          let len = 0;
          while (i + len < n && row.includes(v.slice(i, i + len + 1))) len++;
          if (len >= 4) mark(i, len);
        }
      }
    }
  }
  const alnum = c => /[a-z0-9]/.test(c);
  for (let i = 0; i < n; i++) {                                // abc, 4321, aaa, !!!
    for (const step of [1, -1, 0]) {
      let j = i;
      while (j + 1 < n && lower.charCodeAt(j + 1) - lower.charCodeAt(j) === step &&
             (step === 0 || (alnum(lower[j]) && alnum(lower[j + 1])))) j++;
      if (j - i >= 2) mark(i, j - i + 1);
    }
  }
  for (const m of lower.matchAll(/(?:19|20)\d\d/g)) mark(m.index, 4);   // years
  return covered.filter(c => !c).length < 6;
}

// =====================================================
// MASTER PASSWORD POLICY
// =====================================================
// New master passwords (setup, reset, change) need at least 12 characters, must
// not be a common password (isCommonPassword) and need a passwordStrength()
// score of 3 or more. Existing vaults with older, shorter
// passwords still unlock: unlockVault() does not apply this check.
const MIN_MASTER_LENGTH = 12;

function validateNewMasterPassword(pw) {
  if (pw.length < MIN_MASTER_LENGTH) {
    return `Use at least ${MIN_MASTER_LENGTH} characters. "Suggest a passphrase" creates a strong one for you.`;
  }
  if (isCommonPassword(pw)) {
    return 'That is a common password with small changes (like "Password123!"), which guessing tools try first. Add more of your own, or use "Suggest a passphrase".';
  }
  if (passwordStrength(pw).score < 3) {
    return 'That password is too easy to guess. Reach a strength of Good or better, or use "Suggest a passphrase".';
  }
  return '';
}

// Fills a password + confirm field with a random 6-word passphrase from the generator.
function suggestPassphrase(arg) {
  const [pwId, pw2Id, barId, labelId] = String(arg).split(',');
  const phrase = generatePassphrase(6);
  for (const id of [pwId, pw2Id]) {
    const el = document.getElementById(id);
    if (el) { el.value = phrase; el.type = 'text'; }
  }
  updateStrengthBar(phrase, barId, labelId);
  toast('Passphrase filled in. Write it down before you continue.', 'info');
}

function updateChangePwStrength() {
  updateStrengthBar(document.getElementById('cp-new').value, 'cp-strength-bar', 'cp-strength-label');
}

function renderPhrase(box, phrase) {
  box.replaceChildren();
  const grid = document.createElement('div');
  grid.className = 'phrase-grid';
  phrase.split(' ').forEach((word, idx) => {
    const cell = document.createElement('div');
    const n = document.createElement('span');
    n.className = 'phrase-n';
    n.textContent = `${idx + 1}.`;
    const w = document.createElement('strong');
    w.textContent = word;
    cell.append(n, w);
    grid.append(cell);
  });
  box.append(grid);
}

function downloadRecoveryPhraseFile(phrase) {
  const content = `DELTA VAULT RECOVERY PHRASE\r\n` +
                  `Keep this file safe and offline. Do not share it with anyone.\r\n\r\n` +
                  `Recovery Phrase:\r\n${phrase}\r\n`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'delta-vault-recovery-phrase.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Recovery Phrase downloaded!', 'success');
}

// =====================================================
// SETUP
// =====================================================
function generateRecoveryPhrase() {
  const arr = new Uint32Array(16);
  crypto.getRandomValues(arr);
  const words = Array.from(arr).map(val => WORDLIST[val % WORDLIST.length]);
  return words.join(' ');
}

async function setupVaultPassword() {
  try {
    const pw  = document.getElementById('setup-pw').value;
    const pw2 = document.getElementById('setup-pw2').value;
    hideEl('setup-error');
    const policyError = validateNewMasterPassword(pw);
    if (policyError)   return showSetupError(policyError);
    if (pw !== pw2)    return showSetupError('Passwords do not match.');

    if (!window.crypto || !window.crypto.subtle) {
      return showSetupError('Web Cryptography is unavailable in this browser context.');
    }

    // Generate Salts & Keys
    const pwSalt = crypto.getRandomValues(new Uint8Array(16));
    const recoverySalt = crypto.getRandomValues(new Uint8Array(16));
    const phrase = generateRecoveryPhrase();
    const vaultKey = await Crypto.generateVaultKey();
    const pwKey = await Crypto.deriveKey(pw, pwSalt);

    // Save to state
    state.pwSalt = pwSalt;
    state.recoverySalt = recoverySalt;
    state.key = vaultKey;
    state.tempRecoveryPhrase = phrase;
    state.encVaultKeyByPw = await Crypto.wrapVaultKey(vaultKey, pwKey);

    // Render Phrase
    renderPhrase(document.getElementById('setup-recovery-box'), phrase);

    // Switch Phase UI
    document.getElementById('setup-title').textContent = 'Save Recovery Phrase';
    document.getElementById('setup-subtitle').textContent = 'Write down or download these 16 words. They are required to recover your vault if you forget your password.';
    hideEl('setup-phase-password');
    showEl('setup-phase-recovery');
  } catch (err) {
    console.error(err);
    showSetupError('Failed to initialize vault: ' + err.message);
  }
}

function copySetupRecoveryPhrase() {
  if (!state.tempRecoveryPhrase) return;
  copyToClipboard(state.tempRecoveryPhrase, 'Recovery Phrase');
}

function downloadSetupRecoveryPhrase() {
  if (!state.tempRecoveryPhrase) return;
  downloadRecoveryPhraseFile(state.tempRecoveryPhrase);
}

function onSetupConfirmCheck(checked) {
  const btn = document.getElementById('setup-enter-btn');
  if (btn) {
    btn.disabled = !checked;
  }
}

async function finalizeSetup() {
  try {
    if (!state.tempRecoveryPhrase) return;
    const recoveryKey = await Crypto.deriveKey(state.tempRecoveryPhrase.trim().toLowerCase(), state.recoverySalt);
    state.encVaultKeyByRecovery = await Crypto.wrapVaultKey(state.key, recoveryKey);
    state.vault = { entries: [] };
    await saveVault();
    state.tempRecoveryPhrase = '';
    enterApp();
  } catch (err) {
    console.error(err);
    showSetupError('Failed to finalize vault setup: ' + err.message);
  }
}

function showSetupError(msg) {
  document.getElementById('setup-error-msg').textContent = msg;
  showEl('setup-error');
}

// =====================================================
// LOGIN
// =====================================================
let migrationPhrase = '';
function copyMigrationPhrase() {
  if (!migrationPhrase) return;
  copyToClipboard(migrationPhrase, 'Recovery Phrase');
}

function downloadMigrationPhrase() {
  if (!migrationPhrase) return;
  downloadRecoveryPhraseFile(migrationPhrase);
}

function closeMigrationModal() {
  closeModal('migration-modal');
  migrationPhrase = '';
  enterApp();
}

async function unlockVault() {
  try {
    const pw = document.getElementById('login-pw').value;
    hideEl('login-error');
    if (!window.crypto || !window.crypto.subtle) {
      document.getElementById('login-error-msg').textContent = 'Web Cryptography is restricted in this context.';
      showEl('login-error');
      return;
    }
    const stored = getStoredData();
    if (!stored) return;
    
    const version = stored.version || 1;
    if (version === 2) {
      try {
        const pwSalt = new Uint8Array(stored.pwSalt);
        const pwKey = await Crypto.deriveKey(pw, pwSalt);
        const vaultKey = await Crypto.unwrapVaultKey(stored.encVaultKeyByPw, pwKey);
        const vault = await Crypto.decrypt(stored.encVault, vaultKey);
        
        state.key = vaultKey;
        state.pwSalt = pwSalt;
        state.recoverySalt = new Uint8Array(stored.recoverySalt);
        state.encVaultKeyByPw = stored.encVaultKeyByPw;
        state.encVaultKeyByRecovery = stored.encVaultKeyByRecovery;
        state.vault = vault;
        
        document.getElementById('login-pw').value = '';
        enterApp();
      } catch (err) {
        console.error(err);
        document.getElementById('login-error-msg').textContent = 'Wrong master password. Please try again.';
        showEl('login-error');
      }
    } else {
      // Version 1 Migration on Login
      try {
        const salt = new Uint8Array(stored.salt);
        const oldKey = await Crypto.deriveKey(pw, salt);
        const vault = await Crypto.decrypt(stored.enc, oldKey);
        
        // Decrypted successfully! Now migrate to version 2
        const pwSalt = crypto.getRandomValues(new Uint8Array(16));
        const recoverySalt = crypto.getRandomValues(new Uint8Array(16));
        const phrase = generateRecoveryPhrase();
        const vaultKey = await Crypto.generateVaultKey();
        
        const pwKey = await Crypto.deriveKey(pw, pwSalt);
        const recoveryKey = await Crypto.deriveKey(phrase, recoverySalt);
        
        const encVaultKeyByPw = await Crypto.wrapVaultKey(vaultKey, pwKey);
        const encVaultKeyByRecovery = await Crypto.wrapVaultKey(vaultKey, recoveryKey);
        
        state.key = vaultKey;
        state.pwSalt = pwSalt;
        state.recoverySalt = recoverySalt;
        state.encVaultKeyByPw = encVaultKeyByPw;
        state.encVaultKeyByRecovery = encVaultKeyByRecovery;
        state.vault = vault;
        
        // Save the new v2 schema
        await saveVault();
        
        document.getElementById('login-pw').value = '';
        
        // Show Migration Modal
        migrationPhrase = phrase;
        renderPhrase(document.getElementById('migration-recovery-box'), phrase);
        
        showEl('migration-modal');
      } catch (err) {
        console.error(err);
        document.getElementById('login-error-msg').textContent = 'Wrong master password. Please try again.';
        showEl('login-error');
      }
    }
  } catch (err) {
    console.error(err);
    document.getElementById('login-error-msg').textContent = 'Failed to unlock vault: ' + err.message;
    showEl('login-error');
  }
}

function showRecoveryScreen() {
  hideEl('screen-login');
  showEl('screen-recovery');
  document.getElementById('recovery-phrase-input').value = '';
  hideEl('recovery-error');
}

function cancelRecovery() {
  hideEl('screen-recovery');
  showEl('screen-login');
}

function showRecoveryError(msg) {
  document.getElementById('recovery-error-msg').textContent = msg;
  showEl('recovery-error');
}

async function recoverVault() {
  try {
    hideEl('recovery-error');
    const phrase = document.getElementById('recovery-phrase-input').value.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!phrase) { showRecoveryError('Please enter your recovery phrase.'); return; }
    
    const words = phrase.split(' ');
    if (words.length !== 16) {
      showRecoveryError(`Please enter exactly 16 words. You entered ${words.length} words.`);
      return;
    }
    
    const invalidWords = words.filter(w => !WORDLIST.includes(w));
    if (invalidWords.length > 0) {
      showRecoveryError('The following words are invalid dictionary words: ' + invalidWords.join(', '));
      return;
    }

    const stored = getStoredData();
    if (!stored) { showRecoveryError('No vault database found on this device.'); return; }
    if (stored.version !== 2) {
      showRecoveryError('This vault database is version 1 and does not support Recovery Phrase recovery.');
      return;
    }

    try {
      const recoverySalt = new Uint8Array(stored.recoverySalt);
      const recoveryKey = await Crypto.deriveKey(phrase, recoverySalt);
      const vaultKey = await Crypto.unwrapVaultKey(stored.encVaultKeyByRecovery, recoveryKey);
      const vault = await Crypto.decrypt(stored.encVault, vaultKey);
      
      // Successfully recovered! Save to state.
      state.key = vaultKey;
      state.pwSalt = new Uint8Array(stored.pwSalt);
      state.recoverySalt = recoverySalt;
      state.encVaultKeyByPw = stored.encVaultKeyByPw;
      state.encVaultKeyByRecovery = stored.encVaultKeyByRecovery;
      state.vault = vault;
      
      // Clean inputs
      document.getElementById('recovery-phrase-input').value = '';
      
      // Go to reset password screen
      hideEl('screen-recovery');
      showEl('screen-reset-password');
      document.getElementById('reset-pw').value = '';
      document.getElementById('reset-pw2').value = '';
      updateStrengthBar('', 'reset-strength-bar', 'reset-strength-label');
      setTimeout(() => document.getElementById('reset-pw').focus(), 100);
      
      toast('Vault decrypted successfully! Please set a new Master Password.', 'success');
    } catch (err) {
      console.error(err);
      showRecoveryError('Wrong recovery phrase. Please double check the words and their order.');
    }
  } catch (err) {
    console.error(err);
    showRecoveryError('An error occurred during recovery: ' + err.message);
  }
}

async function saveResetPassword() {
  try {
    const pw = document.getElementById('reset-pw').value;
    const pw2 = document.getElementById('reset-pw2').value;
    hideEl('reset-error');
    const policyError = validateNewMasterPassword(pw);
    if (policyError) { showResetError(policyError); return; }
    if (pw !== pw2) { showResetError('Passwords do not match.'); return; }

    const newSalt = crypto.getRandomValues(new Uint8Array(16));
    const newPwKey = await Crypto.deriveKey(pw, newSalt);
    const encVaultKeyByPw = await Crypto.wrapVaultKey(state.key, newPwKey);

    state.pwSalt = newSalt;
    state.encVaultKeyByPw = encVaultKeyByPw;

    await saveVault();

    // Clear fields
    document.getElementById('reset-pw').value = '';
    document.getElementById('reset-pw2').value = '';

    hideEl('screen-reset-password');
    enterApp();
    toast('Master password reset successfully! Vault opened.', 'success');
  } catch (err) {
    console.error(err);
    showResetError('Failed to reset master password: ' + err.message);
  }
}

function showResetError(msg) {
  document.getElementById('reset-error-msg').textContent = msg;
  showEl('reset-error');
}

function lockVault() {
  state.key = null;
  state.pwSalt = null;
  state.recoverySalt = null;
  state.encVaultKeyByPw = null;
  state.encVaultKeyByRecovery = null;
  state.tempRecoveryPhrase = '';
  state.vault = { entries: [] };
  state.generatedPassword = '';
  state.searchQuery = '';
  migrationPhrase = '';
  detailPwVisible = false;
  clearAutoLock();
  // Close every dialog and wipe what was rendered from the vault, so nothing
  // readable stays in the page behind the lock screen.
  document.querySelectorAll('.modal-overlay, .detail-overlay').forEach(el => el.classList.add('hidden'));
  ['detail-content', 'recent-entries', 'vault-entries', 'fav-entries', 'gen-output', 'setup-recovery-box', 'migration-recovery-box'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.replaceChildren();
  });
  ['entry-id', 'entry-name', 'entry-username', 'entry-password', 'entry-url', 'entry-notes', 'search-input',
   'cp-current', 'cp-new', 'cp-confirm', 'prompt-master-pw', 'recovery-phrase-input', 'reset-pw', 'reset-pw2',
   'setup-pw', 'setup-pw2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; if (el.type === 'text' && /pw|password/.test(id)) el.type = 'password'; }
  });
  document.getElementById('toast-container')?.replaceChildren();
  hideEl('screen-app');
  hideEl('screen-recovery');
  hideEl('screen-reset-password');
  showEl('screen-login');
  document.getElementById('login-pw').value = '';
  document.getElementById('login-pw').focus();
}

// =====================================================
// ENTRY POINT
// =====================================================
function checkCryptoSupport() {
  const isCryptoSupported = window.crypto && window.crypto.subtle;
  if (!isCryptoSupported) {
    showEl('setup-crypto-warning');
    showEl('login-crypto-warning');
    
    // Disable the main submit buttons to prevent silent clicks on non-functional state
    const setupBtn = document.getElementById('setup-btn');
    if (setupBtn) setupBtn.disabled = true;
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) loginBtn.disabled = true;
  }
}

async function init() {
  replaceStaticIcons();
  checkCryptoSupport();
  
  if (isFileSystemAccessSupported) {
    try {
      const savedHandle = await getSavedFileHandle();
      if (savedHandle) {
        state.fileHandle = savedHandle;
        state.hasUnsavedChanges = true; // prompt authorization gesture
      }
    } catch (err) {
      console.error('Failed to load saved file handle:', err);
    }
  }

  const stored = getStoredData();
  if (!stored) {
    showEl('screen-setup');
  } else {
    showEl('screen-login');
    setTimeout(() => document.getElementById('login-pw').focus(), 100);
  }
}

function enterApp() {
  hideEl('screen-setup');
  hideEl('screen-login');
  hideEl('screen-recovery');
  hideEl('screen-reset-password');
  showEl('screen-app');
  updateNavBadge();
  switchView('dashboard');
  startAutoLock();
  renderDashboard();
  generatePassword();
  renderSyncUI();
}

// =====================================================
// AUTO LOCK
// =====================================================
let lastActivityTime = Date.now();

function startAutoLock() {
  clearAutoLock();
  if (state.autoLockMinutes === 0) {
    document.getElementById('lock-timer-label').textContent = 'Auto-lock: Off';
    return;
  }
  lastActivityTime = Date.now();
  let totalSecs = state.autoLockMinutes * 60;
  updateLockLabel(totalSecs);
  state.lockCountdown = setInterval(() => {
    let elapsedSecs = Math.floor((Date.now() - lastActivityTime) / 1000);
    let remaining = totalSecs - elapsedSecs;
    if (remaining <= 0) {
      lockVault();
      toast('Vault locked automatically.', 'info');
    } else {
      updateLockLabel(remaining);
    }
  }, 1000);
  document.addEventListener('mousemove', resetAutoLock, { passive: true });
  document.addEventListener('keydown', resetAutoLock, { passive: true });
  document.addEventListener('pointerdown', resetAutoLock, { passive: true });
  document.addEventListener('click', resetAutoLock, { passive: true });
}

function resetAutoLock() {
  lastActivityTime = Date.now();
}

function clearAutoLock() {
  if (state.lockCountdown) { clearInterval(state.lockCountdown); state.lockCountdown = null; }
  document.removeEventListener('mousemove', resetAutoLock);
  document.removeEventListener('keydown', resetAutoLock);
  document.removeEventListener('pointerdown', resetAutoLock);
  document.removeEventListener('click', resetAutoLock);
}

function updateLockLabel(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2,'0');
  const s = String(secs % 60).padStart(2,'0');
  document.getElementById('lock-timer-label').textContent = `Auto-lock in ${m}:${s}`;
}

function setAutoLock(val) {
  state.autoLockMinutes = parseInt(val);
  startAutoLock();
}

// =====================================================
// CLIPBOARD TIMEOUT
// =====================================================
let clipboardClearTimer = null;

function copyToClipboard(text, label) {
  navigator.clipboard.writeText(text).then(() => {
    toast(`${label} copied!`, 'success');
    scheduleClipboardClear();
  }).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy');
    document.body.removeChild(ta);
    toast(`${label} copied!`, 'success');
    scheduleClipboardClear();
  });
}

function scheduleClipboardClear() {
  if (clipboardClearTimer) {
    clearTimeout(clipboardClearTimer);
    clipboardClearTimer = null;
  }
  clipboardClearTimer = setTimeout(() => {
    navigator.clipboard.writeText('').then(() => {
      toast('Clipboard cleared for security.', 'info');
    }).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = ''; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta);
      toast('Clipboard cleared for security.', 'info');
    });
    clipboardClearTimer = null;
  }, 30000);
}

// =====================================================
// VIEWS
// =====================================================
const viewMeta = {
  dashboard: { title: 'Dashboard', sub: 'Overview of your vault' },
  vault:     { title: 'All Passwords', sub: 'All your saved credentials' },
  favorites: { title: 'Favorites', sub: 'Your starred passwords' },
  generator: { title: 'Password Generator', sub: 'Create strong secure passwords' },
  settings:  { title: 'Settings', sub: 'Configure Delta Vault' },
};

function switchView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const viewEl = document.getElementById(`view-${name}`);
  if (viewEl) viewEl.classList.remove('hidden');
  document.querySelector(`[data-view="${name}"]`)?.classList.add('active');
  const meta = viewMeta[name] || { title: name, sub: '' };
  document.getElementById('topbar-title').textContent = meta.title;
  document.getElementById('topbar-subtitle').textContent = meta.sub;
  state.currentView = name;
  if (name === 'dashboard') renderDashboard();
  if (name === 'vault')     renderVault();
  if (name === 'favorites') renderFavorites();
  if (name === 'settings')  renderSettingsBackupStatus();
}

// =====================================================
// RENDER
// =====================================================
const CAT_CONFIG = {
  social:   { color: '#e9a3c0', bg: 'rgba(233,163,192,0.14)', border: 'rgba(233,163,192,0.30)', icon: 'heart', label: 'Social' },
  work:     { color: '#bcd8ff', bg: 'rgba(188,216,255,0.14)', border: 'rgba(188,216,255,0.30)', icon: 'briefcase', label: 'Work' },
  email:    { color: '#8fdcb8', bg: 'rgba(143,220,184,0.14)', border: 'rgba(143,220,184,0.30)', icon: 'envelope', label: 'Email' },
  banking:  { color: '#ecd3a4', bg: 'rgba(236,211,164,0.14)', border: 'rgba(236,211,164,0.30)', icon: 'landmark', label: 'Banking' },
  shopping: { color: '#f0b793', bg: 'rgba(240,183,147,0.14)', border: 'rgba(240,183,147,0.30)', icon: 'bag-shopping', label: 'Shopping' },
  gaming:   { color: '#b9acf2', bg: 'rgba(185,172,242,0.14)', border: 'rgba(185,172,242,0.30)', icon: 'gamepad', label: 'Gaming' },
  other:    { color: '#a0b4ce', bg: 'rgba(160,180,206,0.14)', border: 'rgba(160,180,206,0.30)', icon: 'circle-dot', label: 'Other' },
};

function getCat(cat) { return Object.prototype.hasOwnProperty.call(CAT_CONFIG, cat) ? CAT_CONFIG[cat] : CAT_CONFIG.other; }

// Only http(s) links are ever rendered as links; anything else stays plain text.
function safeHttpUrl(u) {
  try {
    const x = new URL(String(u));
    return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : '';
  } catch { return ''; }
}

function buildEntryCard(e) {
  const cat = getCat(e.category);
  const favClass = e.favorite ? 'active' : '';
  const id = escHtml(e.id);
  return `
    <div class="entry-card" style="--cat-color:${cat.color};--cat-bg:${cat.bg};--cat-border:${cat.border}" data-action="openDetail" data-id="${id}" role="button" tabindex="0">
      <button class="fav-btn ${favClass}" data-action="toggleFav" data-id="${id}" title="Favorite" aria-label="Toggle favorite">
        ${getIcon('star', !!e.favorite)}
      </button>
      <div class="entry-header">
        <div class="entry-favicon">${getIcon(cat.icon)}</div>
        <div class="entry-info">
          <div class="entry-name">${escHtml(e.name)}</div>
          <div class="entry-username">${escHtml(e.username)}</div>
        </div>
        <span class="entry-cat-badge">${cat.label}</span>
      </div>
      ${e.url ? `<div class="entry-url"><span class="entry-url-icon">${getIcon('link')}</span>${escHtml(e.url)}</div>` : ''}
      <div class="entry-actions">
        <button class="btn-icon" data-action="copyField" data-id="${id}" data-field="password" data-label="Password" title="Copy password" aria-label="Copy password">${getIcon('key')}</button>
        <button class="btn-icon" data-action="copyField" data-id="${id}" data-field="username" data-label="Username" title="Copy username" aria-label="Copy username">${getIcon('user')}</button>
        <button class="btn-icon" data-action="openEditModal" data-id="${id}" title="Edit" aria-label="Edit">${getIcon('pen')}</button>
      </div>
    </div>`;
}

function getEntry(id) { return state.vault.entries.find(e => e.id === id); }

function getFilteredEntries() {
  let entries = [...state.vault.entries];
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    entries = entries.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.username.toLowerCase().includes(q) ||
      (e.url||'').toLowerCase().includes(q)
    );
  }
  if (state.currentCat !== 'all') entries = entries.filter(e => e.category === state.currentCat);
  return entries.sort((a,b) => b.updatedAt - a.updatedAt);
}

function renderDashboard() {
  const entries = state.vault.entries;
  document.getElementById('stat-total').textContent = entries.length;
  document.getElementById('stat-strong').textContent = entries.filter(e => passwordStrength(e.password).score >= 3).length;
  document.getElementById('stat-favs').textContent = entries.filter(e => e.favorite).length;
  const cats = new Set(entries.map(e => e.category));
  document.getElementById('stat-cats').textContent = cats.size;

  // Render backup reminder banner
  renderBackupBanner();

  const recent = [...entries].sort((a,b) => b.updatedAt - a.updatedAt).slice(0, 8);
  const container = document.getElementById('recent-entries');
  if (recent.length === 0) {
    container.innerHTML = emptyState('key', 'No passwords yet', 'Add your first password using the "+ Add Password" button above.');
  } else {
    container.innerHTML = recent.map(buildEntryCard).join('');
    staggerEntryCards(container);
  }
}

function renderVault() {
  const entries = getFilteredEntries();
  const container = document.getElementById('vault-entries');
  if (entries.length === 0) {
    container.innerHTML = emptyState('magnifying-glass', 'No results', 'No passwords match your search or filter.');
  } else {
    container.innerHTML = entries.map(buildEntryCard).join('');
    staggerEntryCards(container);
  }
}

function renderFavorites() {
  const favs = state.vault.entries.filter(e => e.favorite).sort((a,b) => b.updatedAt - a.updatedAt);
  const container = document.getElementById('fav-entries');
  if (favs.length === 0) {
    container.innerHTML = emptyState('star', 'No favorites', 'Star passwords to add them here for quick access.');
  } else {
    container.innerHTML = favs.map(buildEntryCard).join('');
    staggerEntryCards(container);
  }
}

function emptyState(iconName, title, desc) {
  return `<div class="empty-state">
    <div class="empty-icon">${getIcon(iconName)}</div>
    <h3>${escHtml(title)}</h3>
    <p>${escHtml(desc)}</p>
  </div>`;
}

function staggerEntryCards(container) {
  const cards = container.querySelectorAll('.entry-card');
  cards.forEach((card, i) => {
    card.style.animationDelay = `${i * 0.04}s`;
    card.classList.add('stagger-in');
  });
}

function updateNavBadge() {
  document.getElementById('nav-count').textContent = state.vault.entries.length;
}

// =====================================================
// SEARCH & FILTER
// =====================================================
function handleSearch() {
  state.searchQuery = document.getElementById('search-input').value;
  if (state.currentView === 'vault') renderVault();
  else if (state.currentView === 'dashboard') renderDashboard();
}

function filterCat(cat) {
  state.currentCat = cat;
  document.querySelectorAll('.cat-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.cat === cat);
  });
  renderVault();
}

// =====================================================
// DETAIL PANEL
// =====================================================
function openDetail(id) {
  const e = getEntry(id);
  if (!e) return;
  const cat = getCat(e.category);
  const eid = escHtml(e.id);
  const pwDots = '•'.repeat(Math.min(e.password.length, 20));
  const link = e.url ? safeHttpUrl(e.url) : '';
  detailPwVisible = false;
  document.getElementById('detail-content').innerHTML = `
    <div class="detail-favicon" style="--cat-color:${cat.color};--cat-bg:${cat.bg};--cat-border:${cat.border}">${getIcon(cat.icon)}</div>
    <div class="detail-name">${escHtml(e.name)}</div>
    <span class="entry-cat-badge" style="--cat-color:${cat.color};--cat-bg:${cat.bg};--cat-border:${cat.border}">${cat.label}</span>
    <div class="divider"></div>
    <div class="detail-field">
      <div class="detail-field-label">Username / Email</div>
      <div class="detail-field-value">
        <span>${escHtml(e.username)}</span>
        <button class="btn-icon" data-action="copyField" data-id="${eid}" data-field="username" data-label="Username" aria-label="Copy username">${getIcon('copy')}</button>
      </div>
    </div>
    <div class="detail-field">
      <div class="detail-field-label">Password</div>
      <div class="detail-field-value password-field" id="detail-pw-val">
        <span id="detail-pw-text">${pwDots}</span>
        <div class="detail-pw-actions">
          <button class="btn-icon" id="detail-pw-toggle" data-action="toggleDetailPw" data-id="${eid}" title="Show" aria-label="Show password">${getIcon('eye')}</button>
          <button class="btn-icon" data-action="copyField" data-id="${eid}" data-field="password" data-label="Password" aria-label="Copy password">${getIcon('copy')}</button>
        </div>
      </div>
    </div>
    ${e.url ? `<div class="detail-field">
      <div class="detail-field-label">Website</div>
      <div class="detail-field-value">
        ${link ? `<a href="${escHtml(link)}" target="_blank" rel="noopener noreferrer" class="detail-link">${escHtml(e.url)}</a>` : `<span>${escHtml(e.url)}</span>`}
        <button class="btn-icon" data-action="copyField" data-id="${eid}" data-field="url" data-label="URL" aria-label="Copy URL">${getIcon('copy')}</button>
      </div>
    </div>` : ''}
    ${e.notes ? `<div class="detail-field">
      <div class="detail-field-label">Notes</div>
      <div class="detail-field-value detail-notes">${escHtml(e.notes)}</div>
    </div>` : ''}
    <div class="detail-field">
      <div class="detail-field-label">Last Updated</div>
      <div class="detail-field-value detail-meta">${escHtml(new Date(e.updatedAt).toLocaleString())}</div>
    </div>
    <div class="detail-actions">
      <button class="btn btn-ghost btn-sm grow" data-action="openEditModal" data-id="${eid}">${getIcon('pen')} Edit</button>
      <button class="btn btn-danger btn-sm grow" data-action="confirmDeleteEntry" data-id="${eid}">${getIcon('trash')} Delete</button>
    </div>`;
  showEl('detail-overlay');
}

let detailPwVisible = false;
function toggleDetailPw(id) {
  detailPwVisible = !detailPwVisible;
  const pw = getEntry(id).password;
  const el = document.getElementById('detail-pw-text');
  const btn = document.getElementById('detail-pw-toggle');
  if (el) el.textContent = detailPwVisible ? pw : '•'.repeat(Math.min(pw.length, 20));
  if (btn) { btn.innerHTML = getIcon(detailPwVisible ? 'eye-slash' : 'eye'); btn.title = detailPwVisible ? 'Hide' : 'Show'; btn.setAttribute('aria-label', detailPwVisible ? 'Hide password' : 'Show password'); }
}

function closeDetail(e) {
  if (e.target === document.getElementById('detail-overlay')) closeModal('detail-overlay');
}

// =====================================================
// ADD / EDIT MODAL
// =====================================================
function openAddModal() {
  document.getElementById('modal-title').textContent = 'Add Password';
  document.getElementById('entry-id').value = '';
  document.getElementById('entry-name').value = '';
  document.getElementById('entry-username').value = '';
  document.getElementById('entry-password').value = '';
  document.getElementById('entry-category').value = 'other';
  document.getElementById('entry-url').value = '';
  document.getElementById('entry-notes').value = '';
  document.getElementById('modal-strength-bar').style.width = '0%';
  document.getElementById('modal-strength-label').textContent = '—';
  showEl('entry-modal');
  setTimeout(() => document.getElementById('entry-name').focus(), 50);
}

function openEditModal(id) {
  const e = getEntry(id);
  if (!e) return;
  document.getElementById('modal-title').textContent = 'Edit Password';
  document.getElementById('entry-id').value = e.id;
  document.getElementById('entry-name').value = e.name;
  document.getElementById('entry-username').value = e.username;
  document.getElementById('entry-password').value = e.password;
  document.getElementById('entry-category').value = e.category || 'other';
  document.getElementById('entry-url').value = e.url || '';
  document.getElementById('entry-notes').value = e.notes || '';
  updateModalStrength();
  closeModal('detail-overlay');
  showEl('entry-modal');
}

async function saveEntry() {
  const name     = document.getElementById('entry-name').value.trim();
  const username = document.getElementById('entry-username').value.trim();
  const password = document.getElementById('entry-password').value;
  const category = document.getElementById('entry-category').value;
  const url      = document.getElementById('entry-url').value.trim();
  const notes    = document.getElementById('entry-notes').value.trim();
  const id       = document.getElementById('entry-id').value;

  if (!name || !username || !password) { toast('Please fill in Name, Username, and Password.', 'error'); return; }

  if (id) {
    const idx = state.vault.entries.findIndex(e => e.id === id);
    if (idx > -1) {
      state.vault.entries[idx] = { ...state.vault.entries[idx], name, username, password, category, url, notes, updatedAt: Date.now() };
    }
  } else {
    state.vault.entries.push({ id: uid(), name, username, password, category, url, notes, favorite: false, createdAt: Date.now(), updatedAt: Date.now() });
  }

  await saveVault();
  closeModal('entry-modal');
  updateNavBadge();
  renderDashboard();
  if (state.currentView === 'vault') renderVault();
  if (state.currentView === 'favorites') renderFavorites();
  toast(`Password "${name}" saved!`, 'success');
}

// =====================================================
// DELETE
// =====================================================
function confirmDeleteEntry(id) {
  const e = getEntry(id);
  if (!e) return;
  showConfirm(`Delete "${e.name}"?`, 'This action cannot be undone.', async () => {
    state.vault.entries = state.vault.entries.filter(en => en.id !== id);
    await saveVault();
    closeModal('detail-overlay');
    updateNavBadge();
    renderDashboard();
    if (state.currentView === 'vault') renderVault();
    if (state.currentView === 'favorites') renderFavorites();
    toast(`"${e.name}" deleted.`, 'success');
  });
}

// =====================================================
// FAVORITE
// =====================================================
async function toggleFav(id) {
  const e = getEntry(id);
  if (!e) return;
  e.favorite = !e.favorite;
  e.updatedAt = Date.now();
  await saveVault();
  renderDashboard();
  if (state.currentView === 'vault') renderVault();
  if (state.currentView === 'favorites') renderFavorites();
}

// =====================================================
// PASSWORD GENERATOR (with Passphrase mode)
// =====================================================
let generatorMode = 'password';

function toggleGenMode(mode) {
  generatorMode = mode;
  const lengthInput = document.getElementById('gen-length');
  const rangeVal = document.getElementById('gen-range-val');
  const lenLabel = document.getElementById('gen-len-label');
  const optPanel = document.querySelector('.gen-options');
  
  if (mode === 'passphrase') {
    lengthInput.min = "3";
    lengthInput.max = "12";
    lengthInput.value = "6";
    rangeVal.textContent = "6";
    lenLabel.textContent = "6 words";
    optPanel.classList.add('hidden');
  } else {
    lengthInput.min = "8";
    lengthInput.max = "64";
    lengthInput.value = "16";
    rangeVal.textContent = "16";
    lenLabel.textContent = "16 characters";
    optPanel.classList.remove('hidden');
  }
  generatePassword();
}

function passwordStrength(pw) {
  if (!pw) return { score: 0, label: '—', cls: '' };
  if (isCommonPassword(pw)) return { score: 1, label: 'Too common', cls: 'strength-1' };
  
  if (pw.includes(' ')) {
    // Passphrase: count distinct words of 3+ letters. A word list holds only a few
    // hundred words, so a short phrase is rated Good and 5+ words Very Strong.
    const words = pw.trim().split(/\s+/).filter(w => w.length >= 3).map(w => w.toLowerCase());
    const wordCount = new Set(words).size;
    if (wordCount >= 5) {
      return { score: 4, label: 'Very Strong', cls: 'strength-4' };
    } else if (wordCount === 4) {
      return { score: 3, label: 'Good', cls: 'strength-3' };
    } else if (wordCount === 3) {
      return { score: 2, label: 'Fair', cls: 'strength-2' };
    }
  }

  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 16) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  score = Math.min(score, 4);
  const labels = ['Weak', 'Weak', 'Fair', 'Good', 'Very Strong'];
  return { score, label: labels[score], cls: `strength-${score}` };
}

function onLengthChange(v) {
  document.getElementById('gen-len-label').textContent = generatorMode === 'passphrase' ? `${v} words` : `${v} characters`;
  document.getElementById('gen-range-val').textContent = v;
  generatePassword();
}

function generatePassphrase(wordCount) {
  const arr = new Uint32Array(wordCount);
  crypto.getRandomValues(arr);
  const words = Array.from(arr).map(val => WORDLIST[val % WORDLIST.length]);
  return words.join(' ');
}

function generatePassword() {
  const len = parseInt(document.getElementById('gen-length').value);
  if (generatorMode === 'passphrase') {
    state.generatedPassword = generatePassphrase(len);
  } else {
    const upper  = document.getElementById('opt-upper').checked;
    const lower  = document.getElementById('opt-lower').checked;
    const nums   = document.getElementById('opt-nums').checked;
    const syms   = document.getElementById('opt-syms').checked;
    let chars = '';
    if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (lower) chars += 'abcdefghijklmnopqrstuvwxyz';
    if (nums)  chars += '0123456789';
    if (syms)  chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
    if (!chars) { toast('Select at least one character type.', 'error'); return; }
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    state.generatedPassword = Array.from(arr).map(v => chars[v % chars.length]).join('');
  }
  const genEl = document.getElementById('gen-output');
  genEl.textContent = state.generatedPassword;
  genEl.classList.remove('shimmer');
  void genEl.offsetWidth;
  genEl.classList.add('shimmer');
  updateStrengthBar(state.generatedPassword, 'gen-strength-bar', 'gen-strength-label');
}

function copyGenPassword() {
  if (!state.generatedPassword) return;
  copyToClipboard(state.generatedPassword, 'Password');
}

function fillGeneratedPassword() {
  if (!state.generatedPassword) {
    generatePassword();
  }
  const pw = state.generatedPassword;
  if (!pw) return;
  document.getElementById('entry-password').value = pw;
  updateModalStrength();
  toast('Generated password filled!', 'success');
}

function updateModalStrength() {
  updateStrengthBar(document.getElementById('entry-password').value, 'modal-strength-bar', 'modal-strength-label');
}

function updateStrengthBar(pw, barId, labelId) {
  const s = passwordStrength(pw);
  const bar = document.getElementById(barId);
  const lbl = document.getElementById(labelId);
  if (bar) { bar.style.width = (s.score / 4 * 100) + '%'; bar.className = `strength-bar-fill ${s.cls}`; }
  if (lbl) { lbl.textContent = pw ? `Strength: ${s.label}` : '—'; lbl.style.color = pw ? (s.score >= 3 ? 'var(--green)' : s.score >= 2 ? 'var(--yellow)' : 'var(--red)') : ''; }
}

// =====================================================
// EXPORT / IMPORT
// =====================================================
async function verifyMasterPassword(pw) {
  const stored = getStoredData();
  if (!stored) return false;
  try {
    const pwSalt = new Uint8Array(stored.pwSalt);
    const pwKey = await Crypto.deriveKey(pw, pwSalt);
    const vaultKey = await Crypto.unwrapVaultKey(stored.encVaultKeyByPw, pwKey);
    return vaultKey;
  } catch {
    return false;
  }
}

function promptDecryptedExport() {
  document.getElementById('prompt-master-pw').value = '';
  showEl('password-prompt-modal');
  const confirmBtn = document.getElementById('prompt-confirm-btn');
  confirmBtn.onclick = async () => {
    const pw = document.getElementById('prompt-master-pw').value;
    if (!pw) {
      toast('Please enter your password.', 'error');
      return;
    }
    const verifiedKey = await verifyMasterPassword(pw);
    if (verifiedKey) {
      closeModal('password-prompt-modal');
      exportDecryptedCsv();
    } else {
      toast('Incorrect master password.', 'error');
    }
  };
}

function escapeCsvCell(val) {
  if (val === null || val === undefined) return '';
  let str = String(val);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function exportDecryptedCsv() {
  const entries = state.vault.entries;
  if (!entries || entries.length === 0) {
    toast('No entries to export.', 'error');
    return;
  }
  
  const headers = ['name', 'username', 'password', 'url', 'notes', 'category', 'favorite'];
  let csvContent = headers.join(',') + '\r\n';
  
  entries.forEach(e => {
    const row = [
      escapeCsvCell(e.name),
      escapeCsvCell(e.username),
      escapeCsvCell(e.password),
      escapeCsvCell(e.url || ''),
      escapeCsvCell(e.notes || ''),
      escapeCsvCell(e.category || 'other'),
      escapeCsvCell(e.favorite ? 'true' : 'false')
    ];
    csvContent += row.join(',') + '\r\n';
  });
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `delta-vault-decrypted-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Decrypted CSV exported successfully!', 'success');
}

function parseCsv(text) {
  const lines = [];
  let row = [""];
  let inQuotes = false;
  
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i+1];
    
    if (inQuotes) {
      if (c === '"') {
        if (next === '"') {
          row[row.length - 1] += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        row[row.length - 1] += c;
      }
    } else {
      if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push("");
      } else if (c === '\r' || c === '\n') {
        lines.push(row);
        row = [""];
        if (c === '\r' && next === '\n') {
          i++;
        }
      } else {
        row[row.length - 1] += c;
      }
    }
  }
  if (row.length > 1 || row[0] !== "") {
    lines.push(row);
  }
  return lines;
}

async function importCsv(input) {
  const file = input.files[0];
  if (!file) return;
  
  try {
    const text = await file.text();
    const rows = parseCsv(text);
    if (rows.length < 2) {
      toast('Empty or invalid CSV file.', 'error');
      input.value = '';
      return;
    }
    
    const headers = rows[0].map(h => h.toLowerCase().trim());
    
    let nameIdx = headers.findIndex(h => h === 'name' || h === 'title');
    let userIdx = headers.findIndex(h => h === 'username' || h === 'login_username' || h === 'email' || h === 'login_email');
    let passIdx = headers.findIndex(h => h === 'password' || h === 'login_password');
    let urlIdx  = headers.findIndex(h => h === 'url' || h === 'website' || h === 'login_uri' || h === 'link');
    let noteIdx = headers.findIndex(h => h === 'notes' || h === 'note' || h === 'description');
    
    if (nameIdx === -1) nameIdx = headers.findIndex(h => h.includes('name') || h.includes('title'));
    if (userIdx === -1) userIdx = headers.findIndex(h => h.includes('user') || h.includes('email') || h.includes('login_username'));
    if (passIdx === -1) passIdx = headers.findIndex(h => h.includes('pass') || h.includes('login_password'));
    
    if (nameIdx === -1 || userIdx === -1 || passIdx === -1) {
      toast('Could not find required columns (Name, Username, Password) in CSV.', 'error');
      input.value = '';
      return;
    }
    
    let count = 0;
    const newEntries = [];
    
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (row.length <= Math.max(nameIdx, userIdx, passIdx)) continue;
      
      const name = row[nameIdx]?.trim();
      const username = row[userIdx]?.trim();
      const password = row[passIdx];
      
      if (!name || !username || !password) continue;
      
      const url = urlIdx !== -1 ? row[urlIdx]?.trim() || '' : '';
      const notes = noteIdx !== -1 ? row[noteIdx]?.trim() || '' : '';
      
      newEntries.push({
        id: uid(),
        name,
        username,
        password,
        category: 'other',
        url,
        notes,
        favorite: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      count++;
    }
    
    if (count === 0) {
      toast('No valid password entries found in CSV.', 'error');
      input.value = '';
      return;
    }
    
    showConfirm(`Import ${count} Passwords?`, `This will add ${count} passwords from the CSV file into your current vault.`, async () => {
      state.vault.entries.push(...newEntries);
      await saveVault();
      updateNavBadge();
      renderDashboard();
      if (state.currentView === 'vault') renderVault();
      toast(`Successfully imported ${count} entries!`, 'success');
    });
  } catch (err) {
    console.error(err);
    toast('Error reading CSV file.', 'error');
  }
  input.value = '';
}

async function exportVault() {
  const stored = getStoredData();
  if (!stored) return toast('No vault data to export.', 'error');
  const blob = new Blob([JSON.stringify(stored, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `delta-vault-backup-${new Date().toISOString().slice(0,10)}.svault`;
  a.click();
  URL.revokeObjectURL(url);
  // Track last backup timestamp
  localStorage.setItem(BACKUP_KEY, Date.now().toString());
  state.hasUnsavedChanges = false;
  toast('Backup exported successfully!', 'success');
  // Refresh backup indicators
  renderBackupBanner();
  renderSettingsBackupStatus();
  renderSyncUI();
}

async function processImportText(text, handle) {
  let imported;
  try { imported = JSON.parse(text); } catch { toast('Invalid backup file.', 'error'); return; }
  
  const isV2 = imported.version === 2 && imported.encVault && imported.pwSalt;
  const isV1 = imported.salt && imported.enc;
  
  if (!isV2 && !isV1) {
    toast('Invalid backup format.', 'error');
    return;
  }
  
  const stored = getStoredData();
  if (!stored) {
    localStorage.setItem(STORE_KEY, text);
    if (handle) {
      state.fileHandle = handle;
      await saveFileHandle(handle);
    }
    toast('Vault file loaded! Please log in.', 'success');
    setTimeout(() => location.reload(), 1500);
  } else {
    showConfirm('Import Backup?', 'This will replace your current vault data. Make sure you remember the master password that was used for this backup.', async () => {
      localStorage.setItem(STORE_KEY, text);
      if (handle) {
        state.fileHandle = handle;
        await saveFileHandle(handle);
      }
      toast('Backup imported! Please log in.', 'success');
      setTimeout(() => location.reload(), 1500);
    });
  }
}

async function importVaultFile() {
  if (isFileSystemAccessSupported) {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{
          description: 'Delta Vault Backup',
          accept: { 'application/json': ['.svault'] }
        }]
      });
      const file = await handle.getFile();
      const text = await file.text();
      await processImportText(text, handle);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error(err);
        toast('Failed to load vault file: ' + err.message, 'error');
      }
    }
  } else {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.svault';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      const text = await file.text();
      await processImportText(text, null);
    };
    input.click();
  }
}

async function importVault(input) {
  const file = input.files[0];
  if (!file) return;
  const text = await file.text();
  await processImportText(text, null);
  input.value = '';
}

// =====================================================
// CHANGE MASTER PASSWORD
// =====================================================
function openChangePwModal() { showEl('changepw-modal'); }

async function changeMasterPassword() {
  const cur     = document.getElementById('cp-current').value;
  const newPw   = document.getElementById('cp-new').value;
  const confirmPw = document.getElementById('cp-confirm').value;
  if (!cur || !newPw || !confirmPw) { toast('Fill in all fields.', 'error'); return; }
  if (newPw !== confirmPw) { toast('New passwords do not match.', 'error'); return; }
  const policyError = validateNewMasterPassword(newPw);
  if (policyError) { toast(policyError, 'error'); return; }
  try {
    const currentPwKey = await Crypto.deriveKey(cur, state.pwSalt);
    // Unwrap to verify the current password is correct (will throw on wrong password)
    await Crypto.unwrapVaultKey(state.encVaultKeyByPw, currentPwKey);
    
    const newSalt = crypto.getRandomValues(new Uint8Array(16));
    const newPwKey = await Crypto.deriveKey(newPw, newSalt);
    const newEncVaultKeyByPw = await Crypto.wrapVaultKey(state.key, newPwKey);
    
    state.pwSalt = newSalt;
    state.encVaultKeyByPw = newEncVaultKeyByPw;
    
    await saveVault();
    
    closeModal('changepw-modal');
    toast('Master password changed successfully!', 'success');
    document.getElementById('cp-current').value = '';
    document.getElementById('cp-new').value = '';
    document.getElementById('cp-confirm').value = '';
    updateStrengthBar('', 'cp-strength-bar', 'cp-strength-label');
  } catch (err) {
    console.error(err);
    toast('Current password is incorrect.', 'error');
  }
}

// =====================================================
// RESET VAULT
// =====================================================
function confirmResetVault() {
  showConfirm('Reset Vault?', 'This will permanently delete ALL your passwords on this device and cannot be undone.', () => {
    localStorage.removeItem(STORE_KEY);
    location.reload();
  });
}

// =====================================================
// CONFIRM DIALOG
// =====================================================
function showConfirm(title, msg, onOk) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-msg').textContent   = msg;
  const btn = document.getElementById('confirm-ok-btn');
  btn.onclick = () => { closeModal('confirm-modal'); onOk(); };
  showEl('confirm-modal');
}

// =====================================================
// HELPERS
// =====================================================
function showEl(id) { document.getElementById(id)?.classList.remove('hidden'); }
function hideEl(id) { document.getElementById(id)?.classList.add('hidden'); }

function closeModal(id) { document.getElementById(id)?.classList.add('hidden'); }

function toggleVis(inputId, btn) {
  const el = document.getElementById(inputId);
  const pw = el.type === 'password';
  el.type = pw ? 'text' : 'password';
  btn.innerHTML = getIcon(pw ? 'eye-slash' : 'eye');
}

function clickEl(id) { document.getElementById(id)?.click(); }

function uid() {
  return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
    (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Same escaping, used for attribute values.
function escAttr(str) { return escHtml(str); }

// =====================================================
// BACKUP REMINDER SYSTEM
// =====================================================
function getLastBackupTime() {
  try {
    const ts = localStorage.getItem(BACKUP_KEY);
    return ts ? parseInt(ts) : null;
  } catch { return null; }
}

function formatTimeSince(ms) {
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins !== 1 ? 's' : ''} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days !== 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months !== 1 ? 's' : ''} ago`;
}

function renderBackupBanner() {
  const container = document.getElementById('backup-banner-container');
  if (!container) return;

  const lastBackup = getLastBackupTime();
  const now = Date.now();
  const DAY = 86400000;

  let html = '';

  if (!lastBackup) {
    // Never backed up
    html = `<div class="backup-banner">
      <div class="backup-banner-icon">${getIcon('database')}</div>
      <div class="backup-banner-content">
        <div class="backup-banner-title">No Backup Found</div>
        <div class="backup-banner-sub">Your vault has never been backed up. If you clear browser data, all passwords will be lost permanently.</div>
      </div>
      <button class="btn btn-ghost btn-sm" data-action="switchView" data-arg="settings">Backup Now</button>
    </div>`;
  } else {
    const elapsed = now - lastBackup;
    if (elapsed > 30 * DAY) {
      // Critical: >30 days
      html = `<div class="backup-banner">
        <div class="backup-banner-icon">${getIcon('triangle-exclamation')}</div>
        <div class="backup-banner-content">
          <div class="backup-banner-title">Backup Overdue</div>
          <div class="backup-banner-sub">Last backup was ${formatTimeSince(elapsed)}. Back up your vault to prevent data loss.</div>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="switchView" data-arg="settings">Backup Now</button>
      </div>`;
    } else if (elapsed > 7 * DAY) {
      // Warning: >7 days
      html = `<div class="backup-banner warning">
        <div class="backup-banner-icon">${getIcon('shield')}</div>
        <div class="backup-banner-content">
          <div class="backup-banner-title">Backup Reminder</div>
          <div class="backup-banner-sub">Last backup was ${formatTimeSince(elapsed)}. Consider exporting a fresh backup.</div>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="switchView" data-arg="settings">Backup</button>
      </div>`;
    }
    // If recent (<7 days), show nothing — don't clutter the dashboard
  }

  container.innerHTML = html;
}

function renderSettingsBackupStatus() {
  const container = document.getElementById('settings-backup-status');
  if (!container) return;

  const lastBackup = getLastBackupTime();
  const now = Date.now();
  const DAY = 86400000;

  let dotClass, statusText;

  if (!lastBackup) {
    dotClass = 'danger';
    statusText = '<strong>Never backed up.</strong> Export an encrypted backup to protect your passwords.';
  } else {
    const elapsed = now - lastBackup;
    const dateStr = new Date(lastBackup).toLocaleString();
    if (elapsed > 30 * DAY) {
      dotClass = 'danger';
      statusText = `<strong>Last backup:</strong> ${escHtml(dateStr)} (${formatTimeSince(elapsed)}) — <span class="text-danger">overdue</span>`;
    } else if (elapsed > 7 * DAY) {
      dotClass = 'warn';
      statusText = `<strong>Last backup:</strong> ${escHtml(dateStr)} (${formatTimeSince(elapsed)})`;
    } else {
      dotClass = 'good';
      statusText = `<strong>Last backup:</strong> ${escHtml(dateStr)} (${formatTimeSince(elapsed)})`;
    }
  }

  container.innerHTML = `<div class="backup-status">
    <div class="backup-status-dot ${dotClass}"></div>
    <div class="backup-status-text">${statusText}</div>
  </div>`;
}

// =====================================================
// TOAST
// =====================================================
function toast(msg, type = 'info') {
  const icons = { success: 'circle-check', error: 'circle-exclamation', info: 'circle-info' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `${getIcon(icons[type] || 'circle-info')}${escHtml(msg)}`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => { el.style.opacity='0'; el.style.transform='translateY(8px)'; el.style.transition='all 0.3s'; setTimeout(()=>el.remove(),300); }, 3000);
}

// =====================================================
// EVENT DELEGATION (no inline handlers: Manifest V3 forbids them)
// =====================================================
function copyField(el) {
  const entry = getEntry(el.dataset.id);
  if (!entry) return;
  const value = entry[el.dataset.field];
  if (value == null || value === '') return;
  copyToClipboard(String(value), el.dataset.label || 'Value');
}

const CLICK_ACTIONS = {
  unlinkFile: () => unlinkFile(),
  linkFile: () => linkFile(),
  saveVault: () => saveVault(),
  switchView: (el) => switchView(el.dataset.arg),
  importVaultFile: () => importVaultFile(),
  confirmResetVault: () => confirmResetVault(),
  closeModal: (el) => closeModal(el.dataset.arg),
  unlockVault: () => unlockVault(),
  toggleVis: (el) => toggleVis(el.dataset.arg, el),
  toggleDetailPw: (el) => toggleDetailPw(el.dataset.id),
  showRecoveryScreen: () => showRecoveryScreen(),
  setupVaultPassword: () => setupVaultPassword(),
  saveResetPassword: () => saveResetPassword(),
  saveEntry: () => saveEntry(),
  recoverVault: () => recoverVault(),
  promptDecryptedExport: () => promptDecryptedExport(),
  openEditModal: (el) => openEditModal(el.dataset.id),
  openDetail: (el) => openDetail(el.dataset.id),
  openChangePwModal: () => openChangePwModal(),
  openAddModal: () => openAddModal(),
  lockVault: () => lockVault(),
  generatePassword: () => generatePassword(),
  finalizeSetup: () => finalizeSetup(),
  filterCat: (el) => filterCat(el.dataset.arg),
  fillGeneratedPassword: () => fillGeneratedPassword(),
  exportVault: () => exportVault(),
  toggleFav: (el) => toggleFav(el.dataset.id),
  copyField: (el) => copyField(el),
  downloadSetupRecoveryPhrase: () => downloadSetupRecoveryPhrase(),
  downloadMigrationPhrase: () => downloadMigrationPhrase(),
  clickEl: (el) => clickEl(el.dataset.arg),
  copySetupRecoveryPhrase: () => copySetupRecoveryPhrase(),
  copyMigrationPhrase: () => copyMigrationPhrase(),
  copyGenPassword: () => copyGenPassword(),
  confirmDeleteEntry: (el) => confirmDeleteEntry(el.dataset.id),
  closeMigrationModal: () => closeMigrationModal(),
  closeDetail: (el, ev) => closeDetail(ev),
  changeMasterPassword: () => changeMasterPassword(),
  cancelRecovery: () => cancelRecovery(),
  suggestPassphrase: (el) => suggestPassphrase(el.dataset.arg),
};

const INPUT_ACTIONS = {
  updateModalStrength: () => updateModalStrength(),
  onLengthChange: (el) => onLengthChange(el.value),
  handleSearch: () => handleSearch(),
  updateChangePwStrength: () => updateChangePwStrength(),
};

const CHANGE_ACTIONS = {
  toggleGenMode: (el) => toggleGenMode(el.value),
  setAutoLock: (el) => setAutoLock(el.value),
  onSetupConfirmCheck: (el) => onSetupConfirmCheck(el.checked),
  importVault: (el) => importVault(el),
  importCsv: (el) => importCsv(el),
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = CLICK_ACTIONS[el.dataset.action];
  if (fn) fn(el, ev);
});

// Keyboard access for the non-button elements that act like buttons (cards, nav items).
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  const el = ev.target.closest && ev.target.closest('[data-action][role="button"]');
  if (!el || el !== ev.target) return;
  ev.preventDefault();
  const fn = CLICK_ACTIONS[el.dataset.action];
  if (fn) fn(el, ev);
});

document.addEventListener('input', (ev) => {
  const el = ev.target.closest('[data-on-input]');
  const fn = el && INPUT_ACTIONS[el.dataset.onInput];
  if (fn) fn(el, ev);
});

document.addEventListener('change', (ev) => {
  const el = ev.target.closest('[data-on-change]');
  const fn = el && CHANGE_ACTIONS[el.dataset.onChange];
  if (fn) fn(el, ev);
});

// ===== SETUP STRENGTH =====
document.getElementById('setup-pw').addEventListener('input', function() {
  updateStrengthBar(this.value, 'setup-strength-bar', 'setup-strength-label');
});

// ===== RESET STRENGTH =====
document.getElementById('reset-pw').addEventListener('input', function() {
  updateStrengthBar(this.value, 'reset-strength-bar', 'reset-strength-label');
});

// ===== BEFOREUNLOAD WARNING =====
window.addEventListener('beforeunload', (e) => {
  if (state.key && state.hasUnsavedChanges) {
    e.preventDefault();
    e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
    return e.returnValue;
  }
});

// ===== LOGIN ON ENTER =====
document.getElementById('login-pw').addEventListener('keydown', e => { if (e.key === 'Enter') unlockVault(); });
document.getElementById('setup-pw2').addEventListener('keydown', e => { if (e.key === 'Enter') setupVaultPassword(); });
document.getElementById('reset-pw2').addEventListener('keydown', e => { if (e.key === 'Enter') saveResetPassword(); });
document.getElementById('cp-confirm').addEventListener('keydown', e => { if (e.key === 'Enter') changeMasterPassword(); });

// ===== CTRL+K SEARCH SHORTCUT =====
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    const searchEl = document.getElementById('search-input');
    if (searchEl && !searchEl.closest('.hidden')) {
      searchEl.focus();
      searchEl.select();
    }
  }
});

// =====================================================
// BOOT
// =====================================================
init();
