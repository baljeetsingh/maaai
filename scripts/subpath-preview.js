// Serves MAAai under /maaai (like sucharia.com/maaai) to check relative paths work.
// Run: node scripts/subpath-preview.js   then open http://localhost:3100/maaai
const path = require('path');
const express = require('express');
const app = express();
const sub = express.Router();
sub.get('/api/config', (req, res) => res.json({ whisper: false, message: 'Whisper key not set.' }));
sub.use(express.static(path.join(__dirname, '..', 'public'), { redirect: false }));
// Like the Next.js rewrite: /maaai (no slash) shows the index page.
app.get('/maaai', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));
app.use('/maaai', sub);
app.get('/', (req, res) => res.send('Host site home. MAAai is at <a href="/maaai">/maaai</a>.'));
app.listen(3100, () => console.log('Sub-path preview on http://localhost:3100/maaai'));
