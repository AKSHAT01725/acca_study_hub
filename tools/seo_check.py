#!/usr/bin/env python3
"""Release-gate SEO check. Run from the repo root:  python3 tools/seo_check.py
Checks public pages (title, description, H1, canonical, sitemap), private pages (noindex),
JSON-LD validity and broken internal links. Exit code 1 if any ERROR is found."""
import re,glob,json,os,sys
from urllib.parse import urlparse
BASE='https://akshat01725.github.io/acca_study_hub'
PRIVATE=['admin.html','mock.html','viewer.html','404.html']+sorted(glob.glob('practice/*.html'))
def rd(p): return open(p,encoding='utf-8',errors='replace').read()
sm=set(re.findall(r'<loc>([^<]+)</loc>',rd('sitemap.xml')))
pub=[p for p in sorted(glob.glob('*.html')) if p not in PRIVATE]
err=[];warn=[];titles={};descs={}
for p in pub:
    s=rd(p);url=BASE+'/'+('' if p=='index.html' else p)
    t=re.search(r'<title>([^<]*)</title>',s);d=re.search(r'<meta name="description" content="([^"]*)"',s)
    c=re.search(r'<link rel="canonical" href="([^"]*)"',s)
    if re.search(r'name="robots"[^>]*noindex',s): err.append(p+': public page has noindex')
    if not t: err.append(p+': no <title>')
    else:
        titles.setdefault(t.group(1),[]).append(p)
        if len(t.group(1))>75: warn.append(p+': title long (%d)'%len(t.group(1)))
    if not d: err.append(p+': no meta description')
    else:
        descs.setdefault(d.group(1),[]).append(p)
        if len(d.group(1))>170: warn.append(p+': description long (%d)'%len(d.group(1)))
    if not c: err.append(p+': no canonical')
    elif c.group(1)!=url: err.append('%s: canonical %s != %s'%(p,c.group(1),url))
    if url not in sm and url+'index.html' not in sm: err.append(p+': not in sitemap')
    if 'name="keywords"' not in s: err.append(p+': no meta keywords')
    if 'og:image' not in s: err.append(p+': no og:image')
    if 'rel="icon"' not in s or 'apple-touch-icon' not in s: err.append(p+': favicon links missing')
    if len(re.findall(r'<h1[ >]',s))!=1: warn.append(p+': %d <h1> (expected 1)'%len(re.findall(r'<h1[ >]',s)))
    for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S):
        try: json.loads(j)
        except Exception as e: err.append(p+': invalid JSON-LD '+str(e))
    for im in re.findall(r'<img\b[^>]*>',s):
        if 'alt=' not in im: warn.append(p+': <img> without alt')
for k,v in titles.items():
    if len(v)>1: err.append('duplicate title %r: %s'%(k,v))
for k,v in descs.items():
    if len(v)>1: err.append('duplicate description: %s'%v)
for u in sm:
    path=u.replace(BASE+'/','')or'index.html'
    if not os.path.exists(path): err.append('sitemap URL has no file: '+u)
for ic in ['favicon.ico','assets/img/favicon-32.png','assets/img/favicon-192.png','assets/img/apple-touch-icon.png','assets/img/og-image.png','assets/site.webmanifest']:
    if not os.path.exists(ic): err.append('missing file '+ic)
for p in PRIVATE:
    if p=='404.html' and not os.path.exists(p): continue
    s=rd(p)
    if not re.search(r'name="robots"[^>]*noindex',s): err.append(p+': private page lacks noindex')
rb=rd('robots.txt')
for x in ['admin.html','mock.html','viewer.html']:
    if 'Disallow: /'+x in rb: err.append('robots.txt blocks %s, so its noindex cannot be seen'%x)
if 'Sitemap:' not in rb: err.append('robots.txt has no Sitemap line')
for p in pub:
    for h in re.findall(r'href="([^"#?]+\.html)(?:[#?][^"]*)?"',rd(p)):
        if not h.startswith('http') and not os.path.exists(os.path.normpath(h)): err.append('%s: broken link %s'%(p,h))
print('public pages checked:',len(pub),'| private:',len(PRIVATE))
for w in warn: print('WARN ',w)
for e in err: print('ERROR',e)
print('RESULT:','FAIL' if err else 'PASS')
sys.exit(1 if err else 0)
