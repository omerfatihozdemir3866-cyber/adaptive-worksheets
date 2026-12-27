/* For Node: the engine with every topic loaded. Keep the same order as index.html. */
const Engine = require('../engine.js');
['arithmetic', 'clock', 'fractions', 'decimals', 'money', 'geometry', 'words', 'stories', 'logic', 'errors'].forEach((t) => require('./' + t + '.js')(Engine));
module.exports = Engine;
