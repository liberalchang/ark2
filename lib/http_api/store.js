const store2 = require('store2');
const localStorage = require('node-localstorage').LocalStorage;
module.exports = store2.area('fs', localStorage('./ark-data'));
