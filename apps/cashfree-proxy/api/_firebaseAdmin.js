const admin = require('firebase-admin');

function getFirebaseAdmin() {
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured');
    }
    const serviceAccount = JSON.parse(raw);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id || 'gd-dairy',
    });
  }
  return {
    admin,
    adminAuth: admin.auth(),
    adminDb: admin.firestore(),
  };
}

module.exports = { getFirebaseAdmin };
