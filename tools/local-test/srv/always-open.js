// Test only: lets the local server take instant orders at any hour, so the screens can be checked in the evening.
const rules = require('./api/_rules');
rules.storeStatus = () => ({ open: true, message: '' });
console.log('local server: store treated as open (test only)');
