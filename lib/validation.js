import {createHash,createHmac} from 'node:crypto';

export const services = Object.freeze([
  'Social Media Management',
  'Website Design & Development',
  'Performance Marketing',
  'Branding & Creative Solutions',
  'Not sure yet'
]);

export function normalize(body) {
  if(!body||typeof body!=='object'||Array.isArray(body))return null;
  const fields=['name','email','service','consent','requestId'];
  if(fields.some(key=>typeof body[key]!=='string'))return null;
  // The project description is optional (requested by the owner).
  if(body.message!==undefined && typeof body.message!=='string')return null;
  const data={name:body.name.trim(),email:body.email.trim().toLowerCase(),service:body.service.trim(),message:(body.message||'').trim(),consent:body.consent,requestId:body.requestId.trim()};
  if(data.name.length<1||data.name.length>100||/[\x00-\x1f\x7f]/.test(data.name))return null;
  if(data.email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email)||/[\r\n]/.test(data.email))return null;
  if(!services.includes(data.service)||data.message.length>3000||/[\x00]/.test(data.message)||data.consent!=='yes')return null;
  if(!/^(?:[a-f0-9]{32}|[a-f0-9-]{36})$/i.test(data.requestId))return null;
  const raw=data.requestId.replaceAll('-','').toLowerCase();
  if(raw.length!==32)return null;
  data.requestId=`${raw.slice(0,8)}-${raw.slice(8,12)}-${raw.slice(12,16)}-${raw.slice(16,20)}-${raw.slice(20,32)}`;
  return data;
}

export function fingerprint(p) {
  return createHash('sha256').update(JSON.stringify([p.name,p.email,p.service,p.message,p.consent])).digest('hex');
}
export function anonymousIpHash(req) {
  const key=process.env.RATE_LIMIT_SECRET;
  if(!key||key.length<32)throw Error('RATE_LIMIT_SECRET must contain at least 32 characters');
  // Vercel supplies an overwritten client-IP header to prevent spoofing.
  const value=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown');
  return createHmac('sha256',key).update(value.split(',')[0].trim()).digest('hex');
}
