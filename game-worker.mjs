import { gameCacheName, installServiceWorkerHandlers } from 'https://cdn.jsdelivr.net/gh/LuminaryLabs-Dev/NexusArcade@c7d1ac67063c9950d59a09c51d1cb068c1028652/dist/browser/nexus-arcade.mjs';
installServiceWorkerHandlers(self, { scopePath: new URL(self.registration.scope).pathname });

// Reviewed offline modules get their own URL space. Check the bytes returned
// to each import, fetch and Worker against a host-approved inventory.
function installVerifiedRoutes(sw, scope, cacheFor) {
  const approved = new Map([
    ['fbebfce954d540e51bb12f26bed36b2661bffa8bda1388b6d4011144649f4699', 'NXA-000012/0.2.2']
  ]);
  const prefix = new URL('verified-session/', scope).href;
  const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    n => n.toString(16).padStart(2, '0')).join('');
  const deny = () => new Response('Session integrity failure', {status: 409, headers: {'Cache-Control':'no-store'}});
  async function serve(request) {
    if (request.method !== 'GET') return deny();
    const parts = request.url.slice(prefix.length).split('/');
    const digest = parts.shift();
    const project = approved.get(digest);
    if (!project) return deny();
    const session = parts.shift();
    const relative = parts.join('/');
    if (!relative || !/^[\w.-]+(?:\/[\w.-]+)*$/.test(relative) || relative.split('/').some(p=>p==='.'||p==='..')) return deny();
    const {name, root} = cacheFor(session, project);
    if (!await sw.caches.has(name)) return deny();
    const cache = await sw.caches.open(name);
    const index = await cache.match(new URL('__inventory__/'+digest, root));
    if (!index || !index.ok) return deny();
    const encoded = await index.arrayBuffer();
    if (await sha(encoded) !== digest) return deny();
    const row = JSON.parse(new TextDecoder().decode(encoded)).find(item=>item[0]===relative);
    if (!row) return deny();
    const file = await cache.match(new URL(relative, root));
    if (!file || file.status !== 200 || file.headers.get('X-Nexus-Arcade-Integrity') !== row[2]) return deny();
    const body = await file.arrayBuffer();
    if (body.byteLength !== row[1] || await sha(body) !== row[2]) return deny();
    const ext = relative.split('.').pop();
    const type = ({mjs:'text/javascript',js:'text/javascript',wasm:'application/wasm',
      css:'text/css',json:'application/json',nexus:'application/json'})[ext] || 'application/octet-stream';
    return new Response(body,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff',
      'Cache-Control':'no-store','X-Nexus-Arcade-Integrity':row[2]}});
  }
  sw.addEventListener('fetch', event=>{
    if (event.request.url.startsWith(prefix)) event.respondWith(serve(event.request).catch(deny));
  });
}

installVerifiedRoutes(self,self.registration.scope,(session,project)=>{
  if(session!=='cabinet')throw Error('Unexpected session');
  const [id,version]=project.split('/');
  return {name:gameCacheName(id,version),root:new URL('runtime/'+project+'/',self.registration.scope)};
});
