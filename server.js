const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/scan', async (req, res) => {
    let { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });
    if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url;

    try {
        const response = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
            timeout: 10000
        });

        const html = response.data;
        const headers = response.headers;
        const $ = cheerio.load(html);

        const title = $('title').text() || 'No Title';
        
        const links = [];
        $('a').each((i, el) => {
            const href = $(el).attr('href');
            if (href && links.length < 20) links.push(href);
        });

        const scripts = [];
        $('script').each((i, el) => {
            const src = $(el).attr('src');
            if (src) scripts.push(src);
        });

        const forms = [];
        $('form').each((i, el) => {
            forms.push({ 
                action: $(el).attr('action') || 'N/A', 
                method: $(el).attr('method') || 'GET' 
            });
        });

        const missingHeaders = [];
        ['x-frame-options', 'content-security-policy', 'x-xss-protection', 'strict-transport-security'].forEach(h => {
            if (!headers[h]) missingHeaders.push(h);
        });

        const server = headers['server'] || 'Unknown';
        const tech = [];
        if (html.includes('wp-content')) tech.push('WordPress');
        if (html.includes('react')) tech.push('React.js');
        if (html.includes('jquery')) tech.push('jQuery');

        res.json({
            success: true, url, title, server, links, scripts, forms, tech, missingHeaders,
            sourcePreview: html.substring(0, 1500) + '...' 
        });

    } catch (error) {
        res.status(500).json({ error: 'Failed to scan. Website might block bots or be offline.' });
    }
});

app.listen(PORT, () => console.log(`🚀 Scanner running on port ${PORT}`));
