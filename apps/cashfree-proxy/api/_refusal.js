// A plain, customer-safe reason for turning a request down. Its message is shown on the screen as it is.
// `code` is optional: a short word the app can act on (for example PRICE_CHANGED makes it reload the prices).
class Refusal extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

module.exports = { Refusal };
