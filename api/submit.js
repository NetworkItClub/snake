// api/submit.js
// Accepts JSON POST { score: number }
// If score >= 999 returns flag from process.env.FLAG
// WARNING: this intentionally trusts client-submitted score so it is exploitable (CTF)

module.exports = function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    return res.end('Method Not Allowed');
  }

  let body = '';
  req.on('data', (c) => body += c);
  req.on('end', () => {
    let payload = {};
    try {
      payload = JSON.parse(body || '{}');
    } catch (e) {
      res.statusCode = 400;
      return res.end('Invalid JSON');
    }

    const score = Number(payload.score || 0);

    if (Number.isNaN(score) || score < 0) {
      res.statusCode = 400;
      return res.end('Bad score');
    }

    if (score >= 999) {
      const FLAG = process.env.FLAG || 'FLAG_NOT_SET';
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.end(`Congrats! Flag: ${FLAG}`);
    } else {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.end('Not yet — score too low');
    }
  });
};
