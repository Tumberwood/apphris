// utils/asyncContext.js
const { AsyncLocalStorage } = require('async_hooks');

const asyncLocalStorage = new AsyncLocalStorage();

function getUserId() {
  const store = asyncLocalStorage.getStore();
  return store ? store.get('userId') : null;
}

module.exports = {
  asyncLocalStorage,
  getUserId,
};
