// Shows GD Dairy notifications when the app is closed.
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey": "YOUR_FIREBASE_WEB_API_KEY", "projectId": "gd-dairy", "messagingSenderId": "000000000000", "appId": "1:000000000000:web:YOUR_APP_ID"});
firebase.messaging();
