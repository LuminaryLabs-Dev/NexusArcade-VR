// Shared package loader. Trust is supplied by the pinned player, never by game metadata.
const grants=Object.freeze({
  "NXA-000001@0.3.1": "b97489abfa15b05717c2765e7431c0c3b7aa4458fccc5b2d8bf63097f349a0ab",
  "NXA-000002@0.3.1": "48ee811c42c4ada49b57cc754966b9f871a2365072bbfef00f2c5510fc857905",
  "NXA-000003@0.2.1": "4fa424822aa3566d3c74a0d3080052de880ec5fcdd7c0d9e518e11e09461e1da",
  "NXA-000004@0.1.1": "7efd6093a5a438055e0db7c8e4a37f4ec4d5954f880b97d4ca43a0c8b0d3100f",
  "NXA-000005@0.3.2": "ac332379d9eaf9413b51f295a4c8c813a3f9184510a7d269691f99933a39c8a2",
  "NXA-000006@0.4.1": "9f31f6582da1946264201c3949f0140df42026abbfafa39ce96858596c8cbf9f",
  "NXA-000007@0.1.3": "995c5a35c19cee9297eeb53fdd688e6e58e50181b4f8521939dc2714d9743518",
  "NXA-000008@0.1.1": "852402879a83197190bad09fed671dc0418001a367f8ce00a4198ceca4ba9779",
  "NXA-000009@0.1.1": "c4c384c603e460a210a1c3d1b9a9445fd3b86439d0c3d71c987c5d461e3fe953",
  "NXA-000010@0.2.1": "2dd93805c545265574c526f0aa63390be6cf76cee1e0e00f41eb220025265de9",
  "NXA-000011@0.1.1": "8ea11f72f89959a0baa361d1844f676900b90c3bcf61599dcc1b0ff88b8a3d8a",
  "NXA-000013@0.1.2": "ad432d1ca5a3be64873e569a5c28a6fa9c903aaf4c6b460cb73ab3f19536d892",
  "NXA-000014@0.1.2": "7dcb58adee3c973957813a2b0543604d984a947534fd7f709fc6efcedaa9b23e",
  "NXA-000015@0.1.1": "e2c80515a26d061b339401bb9f959b9e34bc744c1ce4d73f8c555894f4357a52",
  "NXA-000016@0.1.1": "07ff1d9ada14dbded967b49b7610b37507e5e6a690566eb400f1b3a317f7dd0b",
  "NXA-000017@0.2.1": "1b9dfff478fa8b38659ebba87a3f16230a3e917e850f4575b224e7028ff4d4a3",
  "NXA-000018@0.1.1": "28606048edbad9ea99360192f19e3626928d4b7d02bda8c36b4a1faed7b34008",
  "NXA-000019@0.3.2": "ed6dd15dcf0eb0bc0ad106213e995e558a5b111d38ea3706e948a8fb777b239f",
  "NXA-000027@0.1.2": "8b90d634dff96d6156d9c96a2f7d40175679720c1db20a48dcf257d3ac46e0fe",
  "NXA-000028@0.1.2": "265600cdec905b22c24c3114bd0dc0fbbb7139a09367a1ce043c71396d986bf9",
  "NXA-000029@0.1.2": "7547c21403f6984be67f7b64dfd1b97fccb53576382a08c1b74a87e9615dde09",
  "NXA-000030@0.1.2": "2dddc3a60b5cfaee0f0e7fc6599f46799b51006410665c22d7b555897e6d4cec",
  "NXA-000031@0.1.2": "1a845eb3abb42e3d1478ba72486aecbeb8b64330ae25ad6b3c48ead89a4be414",
  "NXA-000032@0.1.1": "471800e6075b9a4df697e54e7f67ff65703e4840ef8a54b07bd9fd3aa1363543",
  "NXA-000033@0.1.2": "3a9ee441c78e5d4a3da86b88de7eb9f44bcdd17874540d6dca65884690aef45f",
  "NXA-000034@0.1.2": "dae7f3768fba7f8202dc0c43d7d21cdda8b086ad4752d502feddd6429470bb55",
  "NXA-000035@0.1.2": "223a9d17c5003b7fbdbae6c813acd79912b0c5f2d935625e7a7436a59cc77f17",
  "NXA-000036@0.1.2": "f5f501ef6ac030e826d2cc97528ef97fdd8c5c9e94ede9f75e465c0100413e00",
  "NXA-000037@0.1.2": "782aa25caff3a5db2c26a61f49118953c6711a246204d6c1872b634cc4aedb6e",
  "NXA-000038@0.1.2": "f09a251b3d4d0704a3a33b9ad507f2e807019713719171daaccd6aa6aa4a1d42",
  "NXA-000039@0.1.1": "9bc3cf03f8f114dda3a67d6fbc0528f0d0c3939f54c759a0dd2221b5497fbd6b",
  "NXA-000040@0.1.1": "8aff7a45519d51beee75c8943acbf5dbe4582213dc337096c926ff21227186f7",
  "NXA-000041@0.1.2": "6e921f89e3e07180912efc05e738224e2e3d46ffa9d58307597b0e6679c2dc2e",
  "NXA-000042@0.1.2": "bc48481e3a3de4efeca939104b4001caa741860932c2e0a06c69607bf0fb7d0b",
  "NXA-000043@0.1.1": "e8d4d365d5fe8248da812e6390a9f4a99073201865c9f6d868763c40696fd057",
  "NXA-000044@0.1.2": "2f44ef222067d32303ed594f5cb89c074ad666fd15b3a8a9a4b3d91131e3e746",
  "NXA-000045@0.1.1": "6d0e0b7fafd2d74c559c4edf1eac59d399553f270aa4200bc863e6df9717bcf0",
  "NXA-000046@0.1.2": "9027f4f05722b075b7eb08b08629e9483bc35c8f6c6a19d35ce622ef68be8972",
  "NXA-000047@0.1.2": "4f8cecc87e65efb1f7363f761048c3c693d321a56b51ca28f62765e609c07f75",
  "NXA-000048@0.1.2": "ae4cc6d0c0183c453a95f0e851a9e9865a19e08371f26f8c7b3c8071dc877d7a",
  "NXA-000049@0.1.1": "313c3d458aea36ab38a5bec82f328ac04ab55aa4e186d42b3c2daa691025588e",
  "NXA-000050@0.1.2": "09b3d8cd31cc502eedafe88fab19b6ab51ee01db5e887568c46e91bdd57f67d3",
  "NXA-000051@0.1.1": "1c4a7130127ad8bd54a183f8afd6ee484dc01b54e373e88a643ec1c0a0e7a24e",
  "NXA-000052@0.1.2": "b885157a1efc8c256f18158619c9016c5596e03e8858919a5e04adf3e825a70f",
  "NXA-000053@0.1.1": "6dd5ea3926ffcec6dc34e46022ea4f872417c6b74bc407476887e23a7bef7673",
  "NXA-000054@0.1.2": "2a495c8ede37b7f5eedba35470b59709616a1aa7fb933ec83c789d2730d67ce7",
  "NXA-000055@0.1.2": "a37a473d9389ba79a19cf549c990df1e58bfcf557829ceca29a0e71dcb8ab362",
  "NXA-000056@0.1.2": "22b508b1da358c94f0e43f06154825c07482c320aa4241dce1a56f21dc00ddbc",
  "NXA-000057@0.1.1": "22a3804d09c037f1e257b8cd974a95df44f412e401a761d275301d957a5b9c35",
  "NXA-000058@0.1.2": "74921e25ff8cf7eb4526029036872d45380e3a4c9d8d3eecd60cdb68511a27a0",
  "NXA-000059@0.1.2": "13dc5aaee3067eb347831560f6799c0c1a6c20cd3895c9a3c7902b3ec3c1ba2d",
  "NXA-000060@0.1.2": "f4b362390d9f5cad1ba49e04dde59d9104ce89c35e5ce31cbf0c3e123075f1c0",
  "NXA-000061@0.1.1": "9479dbecceecf4193fe8bcdda2e9eac51441dba2085c616e5963ebe1cf2efb88",
  "NXA-000062@0.1.1": "fdd1f87d52269f69bf0b75534339c0dec6733927e6c40d166e3f5ddac509c8eb",
  "NXA-000063@0.1.2": "23d479a71cb9ffef074b874cd933aa06d15c30fa4e264d9be749355b850a7738",
  "NXA-000064@0.1.2": "a47a12fbd1407c0d7ca92567a97e0d386fa630a4c7855ad009dd339b7077b2a8",
  "NXA-000065@0.1.2": "15b816f22be0e609d8388b98c0025061b0c98a30353ff31967faf4e38c49db7c",
  "NXA-000066@0.1.2": "80107ccf08f2f8e57f99eb04e1cac9f8c0d54dd14e0a4c1018498e73a6236e79",
  "NXA-000067@0.1.1": "dfd6bcce6c85b6553af306a5c4bafe9e09fad273e92d7410517ab92bd610f869",
  "NXA-000068@0.1.2": "cee867588e09005ddccd00743e66d08bdd435b036e0f6264c1844400f3b47223",
  "NXA-000069@0.1.2": "1f7e442fa852c3edbda86a52916b70599db1afeb056d4f3e59a1ba322ca0662d",
  "NXA-000070@0.1.2": "b1070f711b0dcc35dcaea14710b68d319558cf7bb1c1a3e593561005c27fd410",
  "NXA-000071@0.1.2": "5a040379c70e49b98d825d4ae9ffed2b92cab9b062d9acfd468a459c1121c6ca",
  "NXA-000072@0.1.2": "1edd6571f63636efa96da1a5d51a90a07d1b75b144c3ca78d3fc2ace258c03ba",
  "NXA-000073@0.1.2": "00fcbf7637f0438a85985fa683e1445c1fdc8f381fdba601ef3b51dc918cb9bc",
  "NXA-000074@0.1.2": "135597a8266baf64f3c411b3447206632f9b8f80feaa04c29bf2a1ee7bca0e1a",
  "NXA-000075@0.1.2": "f5e7050c6ed72c556631fb7830c8c462d6b24c48cd77db1a3d2d64c3bd5194fe",
  "NXA-000076@0.1.2": "15115b2e7a3fb7b0dddebb5479531c8897abf893577245875cb173154e607ebc",
  "NXA-000077@0.1.2": "0568b2d913539e6d626e0b1fd356defda81f57b144e2effdb91e7453b451a75c",
  "NXA-000078@0.1.2": "f0b16a2b75e8a68849d50f1565432c68e47c67c465ce16c5ca68aa91b5d96f6e",
  "NXA-000079@0.1.2": "55bd37c30e4a7ad7bc551f9a83c11dc70f49bc4bafd03702b5593c681eeb020f",
  "NXA-000080@0.1.2": "d995c0a19f842444c7c4fb66a7a3dbf3f5dd6620cdfd9f657f8a4a6a1129aaa3",
  "NXA-000081@0.1.2": "b7f7a361630bd66da49129d3704c9dbfe64b06b9349259cac181462f1efa50be",
  "NXA-000082@0.1.2": "19736080e5b36bda445068000efc77c3e54f5d9c3577466e174832888515ec37",
  "NXA-000083@0.1.2": "cc4b8cab8b8597e00017d9296fbbff0106ee6817cf66487a103da953df76bf43",
  "NXA-000084@0.1.1": "2228093f27c6236095c39509d5505668b84122823022ad44bdba43c02ab49ad3",
  "NXA-000085@0.1.2": "619d6d269932b442f8fed359a6e9aa54916f704f5c4149f44ba9258e14a1de33",
  "NXA-000086@0.1.2": "f7508151d2df2b935179c031fae43034d11a5dcadae2423c9133352bd1a2df8c",
  "NXA-000087@0.1.1": "4767c4d8dd5ca78250f8836da6e1d191d12537d9cc03bd52b16e55a325fd05a9",
  "NXA-000088@0.1.2": "4a42a90771db6b7e689b56ad2727729633be87dcb0a0aaff6552b460966c4192",
  "NXA-000089@0.1.1": "bbd49f3f9cf40e013b96021570eeefac3489e341a08c696a6159c2757d3ff95f",
  "NXA-000090@0.1.2": "1e9ade695654a8e9790c3549570cae80a82f5b7d7ae9754f2f766c9a204cde2e",
  "NXA-000091@0.1.2": "dff24a222392f054b2c244fad69d80a6289afe62258768b9bafc95d8ceaf817d",
  "NXA-000092@0.1.1": "a93f71126fb64d3e0c6f1e03e84c58fed3fece90c08185f9719848a975117a59",
  "NXA-000093@0.1.2": "c3ecf59c56da4514d6df97de69590237ac20b65ac9c9b3cfdc74241ce306fe61",
  "NXA-000094@0.1.2": "372d7be643ed854c1f3e70974763a4d44f392abd6b86a82425d2ec3bef68add6",
  "NXA-000095@0.1.1": "d85d22763d77bc5b660cc7344484079a45d9390a2c8bfca904d6d1532543aa7d",
  "NXA-000096@0.1.2": "7aa86edf6465dd1f0e9c7670e28f4bd9d31858b5f731b90224025eb2f5bb0ecb",
  "NXA-000097@0.1.1": "86ea22d994b8d580ba56cf808c5e8c8771ce3fd557d0c97f58d850e04a79b656",
  "NXA-000098@0.1.2": "7cbf990835890503a311ffce0e0b540066a94cc95ab95aabe2eb5030fc1b1669",
  "NXA-000099@0.1.1": "096316b6ef915823660b1558aaf75dd01b1386114b15b2a324199564d207bb38",
  "NXA-000100@0.1.1": "899bac938757d9e277596971fb24b9ed7c753b8d2542e5a7b56df060fa9ddc25",
  "NXA-000062@0.1.2": "e2ba11210de03da1442c9512a52b8998c87eaa4338c30a236a393e23eb36f1ef",
  "NXA-000099@0.1.2": "941c0726af4513d6854d6da29cf01d4f584c58a78eeace6f96d43ebba994943a",
  "NXA-000100@0.1.2": "17aad88ea1f117e0db558b552334acf646672d7a65756f1dcb99abfef394d988",
  "NXA-000016@0.1.2": "08a379eb6ab85a2826dc70272ef6f5e071fe37af149992c7ffbdd023e1dc7e82",
  "NXA-000032@0.1.2": "acd2faead0fc45afa8bdbcae3c53a2332615c9ea3968ea56c0c35123883f3280",
  "NXA-000067@0.1.2": "fd097f3c350885501c9b199925f64ee71c6670351e9f1397ae3cbf69013549ee"
});
const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
// Existing grants keep pre-signing installations playable. New executable inventories
// require the release authority, independently of the registry and storage cache.
const authority={"kty":"EC","x":"N8n6zi4edurzIjVlbaV9lxMPTGODJv0zJBv_QPziZIo","y":"sl14OLkzO_fpvMQ5R8RbEmJpKbT0ekQI16Brv28ILvI","crv":"P-256"};
export function releaseBytes(slug,descriptor,files){
 const {releaseSignature,...project}=descriptor;
 const payload=files.filter(f=>f.path!=='game.nexus')
   .map(f=>[f.path,f.bytes,f.sha256]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 return new TextEncoder().encode(JSON.stringify(['nexus-arcade/interface-release/v1',slug,project,payload]));
}
export async function verifyRelease(slug,descriptor,files){
 const sig=descriptor.releaseSignature;
 if(typeof sig!=='string'||!/^[a-f0-9]{128}$/.test(sig))return false;
 const key=await crypto.subtle.importKey('jwk',authority,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const bytes=Uint8Array.from(sig.match(/../g),v=>parseInt(v,16));
 return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes,releaseBytes(slug,descriptor,files));
}
export function inventory(m){
 if(m.entry!=='game.nexus'||!/^NXA-\d{6}$/.test(m.id)||!/^\d+\.\d+\.\d+$/.test(m.version)||m.source.repository!=='LuminaryLabs-Dev/NexusArcade-Games'||m.source.basePath!=='games/'+m.slug+'/build'||!/^[\da-f]{40}$/.test(m.source.ref))throw Error('Invalid package identity');
 const files=new Map();
 for(const f of m.files){
  if(!/^[\w./-]+$/.test(f.path)||f.path.split('/').some(p=>!p||p.startsWith('.'))||files.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<0||!/^\w{64}$/.test(f.sha256))throw Error('Invalid inventory');
  files.set(f.path,f)
 }
 return files
}
export async function preparePackage(game,m,url,signal){
 if(game.id!==m.id||game.version!==m.version||game.slug!==m.slug||game.entry!==m.entry)throw Error('Mismatched install');
 const files=inventory(m);
 const read=async path=>{
  const f=files.get(path);if(!f)throw Error('Unlisted file '+path);
  const res=await fetch(url(path),{signal,cache:'no-store',redirect:'error'});
  const bytes=await res.arrayBuffer();
  if(!res.ok||bytes.byteLength!==f.bytes||await sha(bytes)!==f.sha256)throw Error('Corrupt package file '+path);
  return bytes
 };
 const json=async p=>JSON.parse(new TextDecoder().decode(await read(p)));
 const d=await json('game.nexus');
 if(d.id!==game.id||d.version!==game.version||d.schemaVersion!==1||!d.scenes?.includes(d.startScene))throw Error('Invalid descriptor');
 if(d.requiredCapabilities?.length===1&&d.requiredCapabilities[0]==='configured-scene')return null;
 if(d.requiredCapabilities?.length!==1||d.requiredCapabilities[0]!=='arcade-interface-v1')throw Error('Unsupported capability');
 const signature=await sha(new TextEncoder().encode(JSON.stringify(m.files.map(f=>[f.path,f.bytes,f.sha256]).sort())));
 if(grants[m.id+'@'+m.version]!==signature && !await verifyRelease(m.slug,d,m.files))throw Error('Unapproved executable inventory');
 const declared=['game.nexus',...d.assets,...d.scenes];
 if(new Set(declared).size!==declared.length||declared.length!==files.size||declared.some(p=>!files.has(p)))throw Error('Incomplete package');
 const scene=await json(d.startScene);
 if(scene.id!==d.id||scene.version!==d.version||scene.format!=='nexus-arcade.interface/1'||!scene.programs.length)throw Error('Invalid start scene');
 const queue=d.assets.slice();
 await Promise.all(Array.from({length:5},async()=>{while(queue.length)await read(queue.pop())}));
 signal.throwIfAborted();
 const href=url(m.entry),base=new URL('.',href);
 if(base.origin!==location.origin)throw Error('Expected installed origin');
 return {href,async mount(frame,cabinet=false){
  signal.throwIfAborted();
  const doc=frame.contentDocument,win=frame.contentWindow;
  if(!doc||doc.URL!=='about:srcdoc')throw Error('Missing session surface');
  function attrs(node,props){for(const [k,v] of Object.entries(props))node.setAttribute(k,v)}
  function build(t){
   if(typeof t==='string')return doc.createTextNode(t);
   const [name,props,children,svg]=t;
   if(['script','base','iframe','object','embed'].includes(name))throw Error('Unsupported surface element');
   const el=svg?doc.createElementNS('http://www.w3.org/2000/svg',name):doc.createElement(name);
   attrs(el,props);
   for(const child of children)(name==='template'?el.content:el).append(build(child));
   return el
  }
  const ui=scene.interface;
  attrs(doc.documentElement,ui.root);
  const head=build(ui.head),anchor=doc.createElement('base');anchor.href=base.href;head.prepend(anchor);
  doc.head.replaceWith(head);doc.body.replaceWith(build(ui.body));
  if(ui.imports){const s=doc.createElement('script');s.type='importmap';s.textContent=JSON.stringify(ui.imports);head.append(s)}
  for(const item of scene.programs){
   signal.throwIfAborted();
   if(!item.remote&&!d.assets.includes(item.path))throw Error('Missing program');
   const s=doc.createElement('script');
   if(item.kind==='module')s.type='module';
   s.src=item.remote||url(item.path);
   await new Promise((ok,fail)=>{s.onload=ok;s.onerror=()=>fail(Error('Cannot load '+s.src));doc.body.append(s)})
  }
  if(cabinet&&scene.cabinet){
   const s=doc.createElement('script');s.type='module';
   await new Promise((ok,fail)=>{
    doc.addEventListener('nexus-board',ok,{once:true});
    s.textContent='import {connectBoard} from '+JSON.stringify(url(scene.cabinet))+';connectBoard(document.title);document.dispatchEvent(new Event("nexus-board"))';
    s.onerror=()=>fail(Error('Cabinet mount failed'));doc.body.append(s)
   })
  }
  signal.throwIfAborted();
  doc.documentElement.dataset.installed=d.id;
  doc.documentElement.dataset.nexusVersion=d.version;
  doc.dispatchEvent(new win.Event('DOMContentLoaded',{bubbles:true}));
  win.dispatchEvent(new win.Event('load'));
  if(!cabinet)win.focus()
 }}
}
export const surface='<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>';
export function webSession(game,pkg,signal){
 const frame=document.createElement('iframe');
 frame.title=game.title;frame.allow='autoplay; fullscreen; gamepad';frame.allowFullscreen=true;
 frame.style.cssText='border:0;display:block;width:100%;height:100%;flex:1;min-height:0';
 frame.dataset.nexusSurface=game.id;
 return {container:frame,start(){
  return new Promise((ok,fail)=>{
   const abort=()=>fail(signal.reason);
   signal.addEventListener('abort',abort,{once:true});
   frame.addEventListener('load',()=>pkg.mount(frame).then(ok,fail).finally(()=>signal.removeEventListener('abort',abort)),{once:true});
   frame.srcdoc=surface
  })
 },dispose(){frame.remove()}}
}
