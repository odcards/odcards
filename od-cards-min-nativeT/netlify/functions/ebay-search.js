exports.handler = async (event) => {
  try {
    const clientId = process.env.EBAY_CLIENT_ID;
    const clientSecret = process.env.EBAY_CLIENT_SECRET;
    const seller = process.env.EBAY_SELLER || 'od-cards';
    const marketplaceId = process.env.EBAY_MARKETPLACE_ID || 'EBAY_US';

    if (!clientId || !clientSecret) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Missing EBAY_CLIENT_ID/EBAY_CLIENT_SECRET' }) };
    }

    const params = new URLSearchParams(event.queryStringParameters || {});
    const type = (params.get('type') || 'all').toLowerCase();
    const limit = Math.max(1, Math.min(100, parseInt(params.get('limit') || '24', 10)));
    const offset = Math.max(0, parseInt(params.get('offset') || '0', 10));
    const q = params.get('q') || '';

    // 1) OAuth token
    const tokenRes = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials&scope=' + encodeURIComponent('https://api.ebay.com/oauth/api_scope')
    });
    const token = await tokenRes.json();
    if (!token.access_token) {
      return { statusCode: 500, body: JSON.stringify({ error: 'token_error', details: token }) };
    }

    // 2) Build search URL
    const filters = [`sellers:{${seller}}`];
    if (type === 'auction') filters.push('buyingOptions:{AUCTION}');
    if (type === 'fixed') filters.push('buyingOptions:{FIXED_PRICE}');

    const url = new URL('https://api.ebay.com/buy/browse/v1/item_summary/search');
    url.searchParams.set('filter', filters.join(','));
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('offset', String(offset));
    if (q) url.searchParams.set('q', q);

    // 3) Call Browse API
    const res = await fetch(url.toString(), {
      headers: {
        'Authorization': 'Bearer ' + token.access_token,
        'X-EBAY-C-MARKETPLACE-ID': marketplaceId
      }
    });

    const data = await res.json();
    return { statusCode: res.ok ? 200 : res.status, body: JSON.stringify(data) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: String(e) }) };
  }
};
