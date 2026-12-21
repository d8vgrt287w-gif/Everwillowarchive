import {readFile,writeFile} from 'node:fs/promises';
const path='assets/cannabull.json';
const {BLIZZARD_CLIENT_ID:id,BLIZZARD_CLIENT_SECRET:secret}=process.env;
if(!id||!secret) throw Error('Set both Blizzard Actions secrets first');
const auth=await fetch('https://oauth.battle.net/token',{method:'POST',redirect:'error',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64')},body:new URLSearchParams({grant_type:'client_credentials'})});
if(!auth.ok) throw Error('Blizzard authentication failed: '+auth.status);
const {access_token}=await auth.json();
if(!access_token) throw Error('Missing access token');
async function get(part){
 const res=await fetch('https://us.api.blizzard.com/profile/wow/character/cannabull-highhoof'+part+'?namespace=profile-forever-us&locale=en_US',{redirect:'error',headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(15000)});
 if(!res.ok) throw Error('Profile '+part+' HTTP '+res.status);
 return res.json();
}
const profile=await get('');
if(!Number.isInteger(profile.level)||profile.level<1||!String(profile.name).toLowerCase().startsWith('cannabull'))throw Error('Unexpected profile');
const equipment=await get('/equipment').catch(e=>{console.warn(e.message);return {}});
const score=profile.gear_score??equipment.gear_score;
const data={level:profile.level,guild:profile.guild?.name||null,...(Number.isSafeInteger(score)&&score>0?{gearScore:score}:{}),gear:(equipment.equipped_items||[]).map(x=>[x.slot?.name,x.name]).filter(pair=>pair.every(x=>typeof x==='string')).slice(0,24)};
let previous={};
try{previous=JSON.parse(await readFile(path,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
const {checked,...last}=previous;
if(JSON.stringify(last)!==JSON.stringify(data)||Date.now()-Date.parse(checked)>86400000)
 await writeFile(path,JSON.stringify({...data,checked:new Date().toISOString()},null,2)+'\n');
