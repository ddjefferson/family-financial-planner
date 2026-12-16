/** Passphrase-encrypted storage format (AES-256-GCM, key from PBKDF2-SHA-256). Uses the Web Crypto API, available in browsers and Node 20+. */
export const KDF_ITERATIONS = 600_000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u) => { let s = ""; for (const b of u)
    s += String.fromCharCode(b); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function deriveKey(passphrase, salt, iterations) {
    const base = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function createSession(passphrase, iterations = KDF_ITERATIONS) {
    if (passphrase.length < 8)
        throw new Error("Use a passphrase of at least 8 characters.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    return { key: await deriveKey(passphrase, salt, iterations), salt, iterations };
}
/** Encrypts any JSON value with a fresh random IV each time. */
export async function seal(session, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, session.key, enc.encode(JSON.stringify(value))));
    return { format: "ffp-vault", v: 1, kdf: "PBKDF2-SHA256", iterations: session.iterations, salt: b64(session.salt), iv: b64(iv), data: b64(ct) };
}
function checkEnvelope(e) {
    if (!e || e.format !== "ffp-vault" || e.v !== 1 || e.kdf !== "PBKDF2-SHA256")
        throw new Error("This is not a Family Financial Planner file.");
    if (!Number.isInteger(e.iterations) || e.iterations < 100_000 || e.iterations > 5_000_000)
        throw new Error("This file has unsupported settings.");
}
/** Decrypts an envelope. Throws a plain-language error for a wrong passphrase or a damaged file. */
export async function open(e, passphrase) {
    checkEnvelope(e);
    const salt = unb64(e.salt);
    const key = await deriveKey(passphrase, salt, e.iterations);
    try {
        const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(e.iv) }, key, unb64(e.data));
        return { session: { key, salt, iterations: e.iterations }, value: JSON.parse(dec.decode(pt)) };
    }
    catch {
        throw new Error("That passphrase did not unlock the file, or the file is damaged.");
    }
}
