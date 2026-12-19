import test, {beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {normalize} from '../lib/validation.js';
import contact from '../api/contact.js';
import cron from '../api/cron.js';

const envBackup={...process.env};
const oldFetch=globalThis.fetch;
beforeEach(()=>{
  process.env.SUPABASE_URL='https://test-project.supabase.co';
  process.env.SUPABASE_SECRET_KEY='sb_secret_fake_for_tests';
  process.env.RATE_LIMIT_SECRET='a'.repeat(40);
  process.env.PRIVACY_APPROVED='1';
  process.env.CRON_SECRET='b'.repeat(40);
  process.env.RESEND_API_KEY='re_test_fake';
  process.env.MAIL_FROM='MarketRise <onboarding@resend.dev>';
  process.env.MAIL_TO='agency@example.com';
});
afterEach(()=>{for(const key of Object.keys(process.env))if(!(key in envBackup))delete process.env[key];Object.assign(process.env,envBackup);globalThis.fetch=oldFetch;});

const valid={name:'Test Client',email:'TEST@example.com',service:'Website Design & Development',message:'',consent:'yes',requestId:'36b0b27a-487e-4e0e-a0dc-65fa25fb88e5'};
function req(body={...valid}, headers={}){
 return {method:'POST',headers:{host:'marketrise-solutions.vercel.app',origin:'https://marketrise-solutions.vercel.app',accept:'application/json','content-type':'application/json',...headers},body};
}
function res(){return {headers:{},statusCode:200,data:undefined,setHeader(k,v){this.headers[k]=v;return this;},status(n){this.statusCode=n;return this;},json(x){this.data=x;return this;},writeHead(n,h){this.statusCode=n;Object.assign(this.headers,h);},end(x){this.data=x;return this;}};}
function mockFetch({accept='created',providerStatus=200,dbStatus=200}={}){
 const calls=[];globalThis.fetch=async (url,opts)=>{
  const name=String(url).split('/').at(-1);calls.push({name,url,opts});
  if(String(url).includes('api.resend.com'))return {ok:providerStatus===200,status:providerStatus,json:async()=>({id:'sent-test-provider'})};
  if(dbStatus!==200)return {ok:false,status:dbStatus,text:async()=>'{"message":"DB offline"}'};
  if(name==='accept_enquiry')return {ok:true,status:200,json:async()=>({state:accept})};
  if(name==='claim_notifications')return {ok:true,status:200,json:async()=> accept==='created'?[{id:valid.requestId,name:valid.name,email:'test@example.com',service:valid.service,message:''}]:[]};
  if(name==='health_summary')return {ok:true,status:200,json:async()=>({delayed:0})};
  return {ok:true,status:200,json:async()=>null};
 };
 return calls;
}

test('validates optional project description and normalises email',()=>{
 const a=normalize(valid);assert.equal(a.message,'');assert.equal(a.email,'test@example.com');
 assert.equal(normalize({...valid,message:undefined}).message,'');
 assert.equal(normalize({...valid,message:'x'.repeat(3001)}),null);
 assert.equal(normalize({...valid,name:''}),null);
 assert.equal(normalize({...valid,email:'bad@'}),null);
 assert.equal(normalize({...valid,consent:'no'}),null);
 assert.equal(normalize({...valid,service:'Hacked'}),null);
});
test('enquiry saved before notification then accepted, WhatsApp still available as alternative',async()=>{
 const calls=mockFetch(); const response=res();await contact(req(),response);
 assert.equal(response.statusCode,201);assert.deepEqual(response.data,{ok:true,reference:valid.requestId});
 assert.equal(calls[0].name,'accept_enquiry');assert.equal(calls[1].name,'claim_notifications');
 assert.equal(calls[2].name,'emails');assert.equal(calls[3].name,'mark_notification_sent');
 const saved=JSON.parse(calls[0].opts.body);assert.equal(saved.p_message,'');assert.equal(saved.p_email,'test@example.com');
 const sent=JSON.parse(calls[2].opts.body);assert.equal(sent.reply_to,'test@example.com');
});
test('network or provider notification failure does not discard an enquiry',async()=>{
 const calls=mockFetch({providerStatus:429});const response=res();await contact(req(),response);
 assert.equal(response.statusCode,201);assert.equal(response.data.ok,true);
 assert.equal(calls.at(-1).name,'mark_notification_failed');
});
test('database failure returns error rather than claiming success',async()=>{
 mockFetch({dbStatus:503});const r=res();await contact(req(),r);
 assert.equal(r.statusCode,503);assert.equal(r.data.ok,false);
});
test('duplicate request is idempotent',async()=>{
 const calls=mockFetch({accept:'duplicate'});const r=res();await contact(req(),r);
 assert.equal(r.statusCode,200);assert.equal(r.data.ok,true);assert.equal(calls.some(x=>x.name==='emails'),false);
});
test('rejects cross-origin posting, bot honeypot and malformed fields',async()=>{
 mockFetch();let r=res();await contact(req(valid,{origin:'https://evil.example'}),r);assert.equal(r.statusCode,403);
 r=res();await contact(req({...valid,website:'bot'}),r);assert.equal(r.statusCode,400);
 r=res();await contact(req({...valid,email:'missing-at-sign'}),r);assert.equal(r.statusCode,400);
});
test('bot rate limit responses, and browser-native submit redirects to thank-you',async()=>{
 mockFetch({accept:'limited'});let r=res();await contact(req(),r);assert.equal(r.statusCode,429);
 mockFetch();r=res();await contact(req(valid,{accept:'text/html','content-type':'application/x-www-form-urlencoded'}),r);
 assert.equal(r.statusCode,303);assert.equal(r.headers.Location,'/thank-you/');
});
test('cron unauthorized without bearer, authorized with secure token',async()=>{
 mockFetch({accept:'none'});let r=res();await cron({method:'GET',headers:{}},r);assert.equal(r.statusCode,401);
 r=res();await cron({method:'GET',headers:{authorization:'Bearer '+process.env.CRON_SECRET}},r);
 assert.equal(r.statusCode,200);assert.equal(r.data.ok,true);
});
