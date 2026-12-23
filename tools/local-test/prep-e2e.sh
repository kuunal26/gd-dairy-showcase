#!/bin/sh
# Copy the app for testing and point it at the local emulators and local server only.
set -eu
S="$(cd "$(dirname "$0")" && pwd)"
APP=/path/to/repo/apps/web-app
rsync -a --delete --exclude node_modules --exclude .next --exclude out --exclude .env.local --exclude next-env.d.ts "$APP/" "$S/e2e/"
[ -e "$S/e2e/node_modules" ] || ln -s /path/to/repo/node_modules "$S/e2e/node_modules"
cat > "$S/e2e/src/lib/firebase.ts" <<'TS'
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = { apiKey: "x", authDomain: "demo-preview.invalid", projectId: "demo-preview", storageBucket: "demo-preview.invalid", messagingSenderId: "0", appId: "1:0:web:0" };

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { app, db, auth, storage };

if (typeof window !== 'undefined' && !(window as any).__emu) { (window as any).__emu = true; connectFirestoreEmulator(db, 'localhost', 8086); connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true }); }
TS
# Like the published build: effects run once.
sed -i '' 's/reactStrictMode: true/reactStrictMode: false/' "$S/e2e/next.config.ts"
grep -rl 'YOUR-SERVER.vercel.app/api' "$S/e2e/src" | while read f; do sed -i '' 's#https://YOUR-SERVER.vercel.app/api#http://localhost:8787/api#g' "$f"; done
if grep -rn 'YOUR-SERVER\|projectId: "gd-dairy"' "$S/e2e/src"; then echo "LIVE references left" >&2; exit 1; fi
rm -rf "$S/srv/api"; cp -R /path/to/repo/apps/cashfree-proxy/api "$S/srv/api"
# the emulator needs the rules inside its own folder; it reloads the file when it changes
cp "$APP/firestore.rules" "$S/emulator/firestore.rules"
echo prepared
