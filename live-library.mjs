import {preparePackage} from './package-player-ca0a5c2af82c.mjs';
import {readScene} from './native-session.mjs';
const packageURL = 'https://cdn.jsdelivr.net/gh/LuminaryLabs-Dev/NexusArcade@c7d1ac67063c9950d59a09c51d1cb068c1028652/dist/browser/nexus-arcade.mjs';
const pointer = 'https://raw.githubusercontent.com/LuminaryLabs-Dev/NexusArcade-Games/main/registry/latest.json';
const recoveryRef = 'c8ae07638d0441ce894cd38cb0784e6ed2596453';
const catalogKey = 'nexus-arcade-vr:library:v1';

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage is optional. */ }
}

async function control(scope) {
  if (!navigator.serviceWorker) throw Error('Game installation requires a secure browser context');
  await navigator.serviceWorker.register(new URL('game-worker.mjs', scope), { type: 'module', scope: scope.pathname });
  const expected = new URL('game-worker.mjs', scope).href;
  if (navigator.serviceWorker.controller?.scriptURL === expected) return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(Error('Reload to enable game installation')), 12000);
    function finish(error) {
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('controllerchange', check);
      if (error) reject(error); else resolve();
    }
    function check() {
      if (navigator.serviceWorker.controller?.scriptURL === expected) finish();
    }
    navigator.serviceWorker.addEventListener('controllerchange', check);
    check();
  });
}

export async function openLibrary() {
  const scope = new URL('./', location.href);
  const arcade = await import(packageURL);
  const fetchImpl = async (url, init) => {
    const options={...init,signal:init?.signal??AbortSignal.timeout(10000)};
    const file=/^https:\/\/cdn\.jsdelivr\.net\/gh\/LuminaryLabs-Dev\/NexusArcade-Games@([a-f0-9]{40})\/(registry\/(?:index|games\/NXA-\d{6})\.json|games\/[a-z0-9-]+\/build\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*)$/.exec(String(url));
    if(!file)return fetch(url===arcade.DEFAULT_LATEST_URL?pointer:url,options);
    try {
      const response=await fetch(url,options);
      if(response.ok||![403,404,502,503,504].includes(response.status))return response;
    } catch(error){if(options.signal.aborted||error.name==='AbortError')throw error}
    return fetch('https://raw.githubusercontent.com/LuminaryLabs-Dev/NexusArcade-Games/'+file[1]+'/'+file[2],options);
  };
  let library = new arcade.ArcadeLibrary({ fetchImpl });
  let catalog;
  try {
    await library.load();
    catalog = library.catalogClient.catalog;
    save(catalogKey, { catalog, latest: library.catalogClient.latest });
  } catch {
    const cached = load(catalogKey);
    if (cached) {
      library.catalogClient.latest = arcade.validateLatest(cached.latest);
      catalog = arcade.validateCatalog(cached.catalog, cached.latest.registryVersion);
    } else {
      library = new arcade.ArcadeLibrary({ fetchImpl, registryRef: recoveryRef, registryVersion: '0.2.0' });
      await library.load();
      catalog = library.catalogClient.catalog;
    }
  }
  const games = catalog.games.filter(game => ['index.html','game.nexus'].includes(game.entry ?? 'index.html'));
  if (!games.length) throw Error('No browser games in catalog');
  const ref = library.catalogClient.latest.ref;
  const storage = new arcade.CacheStorageAdapter({ scopePath: scope.pathname });
  const installer = new arcade.BrowserInstaller({ storage, fetchImpl });

  async function install(game, signal, progress) {
    await control(scope);
    signal.throwIfAborted();
    const key = catalogKey + ':' + game.id;
    const saved = load(key);
    const manifest = saved?.ref === ref
      ? arcade.validateManifest(saved.manifest, game)
      : await library.getManifest(game);
    const local = manifest.source.repository === 'LuminaryLabs-Dev/NexusArcade-Games';
    const validSource = local ? manifest.source.basePath === 'games/' + game.slug + '/build'
      : game.slug === 'the-long-haul' && manifest.source.basePath === '.';
    if (!validSource || manifest.entry !== (game.entry ?? 'index.html') || (!local && manifest.entry !== 'index.html')) throw Error('Unsupported cabinet game source');
    signal.throwIfAborted();
    const cache = arcade.gameCacheName(game.id, game.version);
    const url = file => new URL(arcade.virtualGamePath(scope.pathname, manifest, file), scope).href;
    const run = async () => {
      signal.throwIfAborted();
      let complete = false;
      if (await caches.has(cache)) {
        const stored = await caches.open(cache);
        complete = true;
        for (const file of manifest.files) {
          const response = await stored.match(url(file.path));
          if (!response || response.headers.get('X-Nexus-Arcade-Integrity') !== file.sha256 ||
              await arcade.sha256(await response.arrayBuffer()) !== file.sha256) {
            complete = false;
            break;
          }
        }
        if (!complete) await installer.remove(manifest);
      }
      if (!complete) await installer.install(manifest, progress, { signal });
      save(key, { ref, manifest });
      if(manifest.entry==='game.nexus'&&game.id==='NXA-000012'&&game.version==='0.2.2'){
        const files=manifest.files.map(f=>[arcade.assertSafeRelativePath(f.path),f.bytes,f.sha256]).sort();
        const inventory=JSON.stringify(files);
        const digest=await arcade.sha256(new TextEncoder().encode(inventory));
        if(digest!=='fbebfce954d540e51bb12f26bed36b2661bffa8bda1388b6d4011144649f4699')throw Error('Unknown session build');
        if(manifest.source.ref!=='0ee1261913cbf703cca810a067500c1d2cf8b782')throw Error('Unreviewed source');
        const localCache=await caches.open(cache);
        await localCache.put(url('__inventory__/'+digest),new Response(inventory));
        const root=new URL('verified-session/'+digest+'/cabinet/',scope);
        const read=async path=>{
          const file=manifest.files.find(f=>f.path===path);
          if(!file)throw Error('Absent game file');
          const response=await fetch(new URL(path,root),{signal,cache:'no-store',redirect:'error'});
          const bytes=await response.arrayBuffer();
          if(!response.ok||response.headers.get('X-Nexus-Arcade-Integrity')!==file.sha256||
            bytes.byteLength!==file.bytes||await arcade.sha256(bytes)!==file.sha256)throw Error('Installed file mismatch');
          return bytes;
        };
        const json=async path=>JSON.parse(new TextDecoder().decode(await read(path)));
        const project=await json(manifest.entry);
        const scene=await json(project.startScene);
        if(project.id!==game.id||project.version!==game.version||!project.assets.includes(scene.session))throw Error('Wrong project');
        await Promise.all(project.assets.map(read));
        return {href:new URL(scene.session,root).href,save:project.saveNamespace,direct:true};
      }
      if(manifest.entry==='game.nexus'){
        if(manifest.files.some(f=>f.path==='main.scene.json')){
          const pkg=await preparePackage(game,manifest,url,signal);
          if(pkg)return pkg;
        }
        return readScene(manifest,url,arcade,signal);
      }
      return new URL(url(manifest.entry));
    };
    return navigator.locks ? navigator.locks.request(cache, { signal }, run) : run();
  }
  return { games, ref, install };
}
