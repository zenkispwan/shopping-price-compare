const source = 'https://api.frankfurter.dev/v2/rates?base=TWD&quotes=USD,CAD';
export default {
  async fetch(request) {
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
    const path = new URL(request.url).pathname;
    if (path === '/rates') {
      try {
        const response = await fetch(source,{signal:AbortSignal.timeout(6500)});
        if (response.ok) return new Response(response.body,{headers:{'content-type':'application/json','cache-control':'no-store'}});
      } catch {}
      return new Response('Reference rates unavailable',{status:502});
    }
    const asset = assets[path === '/' ? '/index.html' : path];
    if (!asset) return new Response('Not found',{status:404});
    const [type,body] = asset;
    return new Response(request.method === 'HEAD' ? null : path === '/icon.png' ? Uint8Array.from(atob(body), char=>char.charCodeAt(0)) : body,{
      headers:{'content-type':type,'cache-control':'no-cache','x-content-type-options':'nosniff'}
    });
  }
};