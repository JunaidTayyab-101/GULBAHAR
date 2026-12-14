'use strict';

// Vercel serverless entry point: vercel.json rewrites every request
// here, and the Express app handles routing. No app.listen() —
// Vercel invokes the exported handler per request.
module.exports = require('../src/app');
