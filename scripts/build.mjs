import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const pub=resolve(root,'public');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prod=process.env.VERCEL_ENV==='production';
// Vercel supplies the production URL automatically; no purchased domain required.
const host=(process.env.SITE_URL?.trim()|| (prod && (process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL) ? 'https://'+(process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL) : '')).replace(/\/$/,'');
if(host && !/^https:\/\/[^/\s?#]+$/.test(host))throw Error('SITE_URL must be an HTTPS origin without a path');
const published=prod&&!!host;
const meta=published ? `
<link rel="canonical" href="${esc(host)}/">
<meta property="og:url" content="${esc(host)}/">
<meta property="og:image" content="${esc(host)}/assets/images/social-preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<script type="application/ld+json">${JSON.stringify({
 '@context':'https://schema.org','@type':'Organization',name:'MarketRise Solutions',
 url:host+'/',logo:host+'/assets/images/brand-logo-451.webp',
 email:'marketrisesolution@gmail.com',telephone:'+91 98736 60525',
 address:{'@type':'PostalAddress',addressLocality:'Greater Noida',addressRegion:'Uttar Pradesh',addressCountry:'IN'}
}).replaceAll('<','\\u003c')}</script>` : '<meta name="robots" content="noindex,nofollow">';
const template=readFileSync(resolve(root,'site/index.template.html'),'utf8');
if(!template.includes('<!-- SITE_METADATA -->'))throw Error('Missing SEO metadata placeholder');
writeFileSync(resolve(pub,'index.html'),template.replace('<!-- SITE_METADATA -->',meta),'utf8');

function page(title,content,{indexed=false,path='/'}={}){
 const metadata=published&&indexed?`<link rel="canonical" href="${esc(host+path)}">`:'<meta name="robots" content="noindex,nofollow">';
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} | MarketRise Solutions</title><meta name="description" content="Contact MarketRise Solutions, an agency in Greater Noida.">${metadata}<link rel="stylesheet" href="/css/site.css"><link rel="icon" href="/favicon.ico"></head><body><main class="legal-page"><p><a href="/">← Back to MarketRise Solutions</a></p>${content}</main></body></html>`;
}

const message=`<h1>Privacy Policy</h1>${process.env.PRIVACY_APPROVED==='1'?'':'<p><strong>Draft for owner approval. Do not use this form for real enquiries until approved.</strong></p>'}
<p>MarketRise Solutions, Greater Noida, Uttar Pradesh, India, uses this site to describe its services and respond to business enquiries.</p>
<h2>What we collect</h2><p>Through the contact form we collect your name, email address, selected service, optional project description and privacy acknowledgement. We record the enquiry time, reference number and notification status. We temporarily use a pseudonymous hash of the submitting IP address to help prevent spam.</p>
<h2>Why we use it</h2><p>We use this information to respond to your enquiry, discuss potential business services and prevent abuse. We do not use your contact form information for unsolicited marketing. Do not submit passwords, payment details or sensitive personal information.</p>
<h2>Who processes it</h2><p>Vercel hosts the website and processes requests. Supabase securely stores enquiry records. Resend routes notification emails to our business mailbox. Those providers may process data outside India. If you choose to open WhatsApp or any external client website, those services have their own privacy practices.</p>
<h2>Retention and security</h2><p>We configure enquiry records to be removed from Supabase after <strong>${Number(process.env.RETENTION_DAYS||90)} days</strong> via a scheduled job while the service is operating. Data in notification emails and backups may have separate retention periods. Records are stored behind access controls; HTTPS protects submissions in transit. Please contact us about a deletion request.</p>
<h2>Your rights and questions</h2><p>To request access, correction or deletion of your information, contact <a href="mailto:marketrisesolution@gmail.com">marketrisesolution@gmail.com</a>.</p>
<h2>Contact</h2><p>MarketRise Solutions · Greater Noida, Uttar Pradesh, India · <a href="tel:+919873660525">+91 98736 60525</a>.</p>`;
mkdirSync(resolve(pub,'privacy'),{recursive:true});
writeFileSync(resolve(pub,'privacy/index.html'),page('Privacy Policy',message,{indexed:true,path:'/privacy/'}));

const form=template.match(/<form id="enquiryForm"[\s\S]*?<\/form>/)?.[0];
if(!form)throw Error('Missing enquiry form markup');
mkdirSync(resolve(pub,'contact'),{recursive:true});
writeFileSync(resolve(pub,'contact/index.html'),page('Contact',`<h1>Start a conversation</h1><p>Tell us how we can help. You can also <a href="https://wa.me/919873660525" target="_blank" rel="noopener">chat on WhatsApp</a>.</p>${form}`));
mkdirSync(resolve(pub,'thank-you'),{recursive:true});
writeFileSync(resolve(pub,'thank-you/index.html'),page('Enquiry received','<h1>Thank you.</h1><p>Your enquiry has been saved. The MarketRise team will contact you by email.</p><p><a href="/">Return to the homepage</a></p>'));

writeFileSync(resolve(pub,'robots.txt'),published?`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${host}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n');
writeFileSync(resolve(pub,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${published?['/','/privacy/'].map(path=>`<url><loc>${esc(host+path)}</loc></url>`).join(''):''}</urlset>`);
console.log(`MarketRise site built: ${published?host+' (public/indexable)':'preview (noindex)'}; ${new Date().toISOString()}`);
