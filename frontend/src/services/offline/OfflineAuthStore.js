/**
 * OfflineAuthStore - Enables previously authenticated users to sign in while offline.
 * Stores only salted SHA-256 password verifiers alongside the cached user profile and tokens
 * (never plaintext passwords) scoped per email in localStorage.
 */

const STORAGE_KEY = 'fieldtracks_offline_credentials';
const MAX_ACCOUNTS = 10;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function generateSalt() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}_${Math.random().toString(16).slice(2)}`;
}

// Compact pure-JS SHA-256 fallback for environments without crypto.subtle
function fallbackSha256Hex(message) {
  const utf8 = unescape(encodeURIComponent(message));
  const words = [];
  for (let i = 0; i < utf8.length; i += 1) {
    words[i >> 2] |= (utf8.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
  }
  const bitLen = utf8.length * 8;
  words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
  words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const rrot = (v, n) => (v >>> n) | (v << (32 - n));

  for (let i = 0; i < words.length; i += 16) {
    const w = new Array(64);
    for (let t = 0; t < 16; t += 1) w[t] = words[i + t] || 0;
    for (let t = 16; t < 64; t += 1) {
      const s0 = rrot(w[t - 15], 7) ^ rrot(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rrot(w[t - 2], 17) ^ rrot(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t += 1) {
      const S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }

  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

async function computePasswordHash(salt, email, password) {
  const input = `${salt}:${normalizeEmail(email)}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fallback below
    }
  }
  return fallbackSha256Hex(input);
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  try {
    const entries = Object.entries(store)
      .sort(([, a], [, b]) => (b?.savedAt || 0) - (a?.savedAt || 0))
      .slice(0, MAX_ACCOUNTS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota errors
  }
}

const OfflineAuthStore = {
  async saveCredentials({ email, password, user, accessToken, refreshToken }) {
    const key = normalizeEmail(email || user?.email);
    if (!key || !password || !user || !accessToken) return;

    const salt = generateSalt();
    const passwordHash = await computePasswordHash(salt, key, password);
    const store = readStore();
    store[key] = {
      email: key,
      salt,
      passwordHash,
      user,
      accessToken,
      refreshToken: refreshToken || null,
      savedAt: Date.now(),
    };
    writeStore(store);
  },

  async verifyCredentials(email, password) {
    const key = normalizeEmail(email);
    if (!key || !password) {
      return { status: 'invalid_password' };
    }

    const store = readStore();
    const record = store[key];
    if (!record) {
      return { status: 'not_found' };
    }

    const candidateHash = await computePasswordHash(record.salt, key, password);
    if (candidateHash !== record.passwordHash) {
      return { status: 'invalid_password' };
    }

    return {
      status: 'ok',
      user: record.user,
      accessToken: record.accessToken,
      refreshToken: record.refreshToken || null,
    };
  },

  getCachedEmails() {
    const store = readStore();
    return Object.keys(store);
  },

  hasAnyCachedAccount() {
    return this.getCachedEmails().length > 0;
  },

  clearAll() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};

export default OfflineAuthStore;
