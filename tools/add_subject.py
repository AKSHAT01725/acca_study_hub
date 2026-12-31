"""Add an exam-kit subject to the ACCA Study Hub website.
Use:  python add_subject.py <website folder> <config.json>
"""
import sys, re, json, os, time, shutil, pdfplumber

site, cfg = sys.argv[1], json.load(open(sys.argv[2], encoding='utf-8-sig'))
code = cfg['code'].upper(); low = code.lower()
if low == 'aa': sys.exit('AA is the template and cannot be overwritten.')
rd = lambda p: open(os.path.join(site, p), encoding='utf-8').read()
pdf = pdfplumber.open(cfg['pdf']); OFF = cfg['page_offset']
img_rel = f'pmimg/{low}'; img_dir = os.path.join(site, 'practice', img_rel)
tmp_dir = img_dir + '_new'; shutil.rmtree(tmp_dir, ignore_errors=True); os.makedirs(tmp_dir)
cache = {}

def cut(pages, mode, first=1, last=999, header_phrase=None, header_exceptions=()):
    """Find where every question starts. Keys: n (standalone), (case,q) (cases), n (written)."""
    seg, txt, cur, prev, case, q = {}, {}, None, first - 1, None, 0
    for no in range(pages[0] + OFF, pages[1] + OFF + 1):
        p = pdf.pages[no - 1]
        ls = [l for l in p.extract_text_lines() if 45 < l['top'] < p.height - 40 and 'KAPLAN' not in l['text']]
        left = min([l['x0'] for l in ls if l['text'][:1].isdigit()] or [0])
        y = 45
        for l in ls:
            t = l['text'].strip(); m = re.match(r'^(\d{1,3})(?:\s+(.*))?$', t); key = None
            if m and l['x0'] < (left + 6 if mode == 'standalone' else 130):
                v, rest = int(m[1]), m[2] or ''
                header = prev < v <= last
                if mode == 'standalone' and prev < v <= min(prev + 2, last): key = prev = v
                elif mode in ('written', 'multitask') and header:
                    valid_title = (
                        not header_phrase
                        or header_phrase.lower() in t.lower()
                        or any(t.upper().startswith(x.upper()) for x in header_exceptions)
                    )
                    if valid_title: key = prev = v
                elif mode == 'cases' and header: case = prev = v; q = 0; key = (v, 0)
                elif mode == 'cases' and case and v == q + 1: q = v; key = (case, v)
            c = re.search(r'(?:scenario|information) relates to questions?\s+(\d+)', t)
            if mode == 'standalone' and c and first <= int(c[1]) <= last: key = ('s', int(c[1]))
            if key is not None:
                top = l['top'] - 3
                if cur is not None and top - y > 12: seg[cur].append((no, y, top))
                cur, y = key, top; seg[cur] = []; txt[cur] = []
            if cur is not None: txt[cur].append(t)
        if cur is not None and p.height - 38 - y > 12: seg[cur].append((no, y, p.height - 38))
        p.flush_cache()
    return seg, txt

def render(tag, parts):
    out = []
    for j, (no, a, b) in enumerate(parts[:10]):
        if no not in cache: cache[no] = pdf.pages[no - 1].to_image(resolution=90).original.convert('L')
        name = f'{tag}_{j}.jpg'; k = 90 / 72
        cache[no].crop((0, int(a * k), cache[no].width, int(b * k))).save(f'{tmp_dir}/{name}', quality=55)
        out.append({'img': f'{img_rel}/{name}'})
    return out


def read_range(pages):
    lines = []
    for no in range(pages[0], pages[1] + 1):
        page = pdf.pages[no - 1]
        lines.extend(
            line["text"].strip()
            for line in page.extract_text_lines()
            if 45 < line["top"] < page.height - 40
            and "KAPLAN" not in line["text"]
        )
        page.flush_cache()
    return lines


def text_blocks(lines):
    text = '\n'.join(lines).strip()
    return [{'p': text}] if text else []
def extract_options(lines):
    letter = re.compile(r'^\s*([A-F])[\.\)]?\s+(.+)$')
    bullet = re.compile(r'^\s*[\u2022\u25cf\u25aa\u2023]\s*(.+)$')

    start = None
    mode = None

    for i, line in enumerate(lines):
        if letter.match(line):
            start, mode = i, 'letter'
            break
        if bullet.match(line):
            start, mode = i, 'bullet'
            break

    if start is None:
        return lines, []

    stem = lines[:start]
    options = []

    for line in lines[start:]:
        m = letter.match(line) if mode == 'letter' else bullet.match(line)

        if m:
            options.append(m.group(2) if mode == 'letter' else m.group(1))
        elif options:
            options[-1] += ' ' + line.strip()

    return stem, options


def answer_indices(lines, options):
    if not options:
        return []

    first = re.sub(r'^\d+\s*', '', lines[0]).strip()

    # Letter answers: A, B, A and C, etc.
    letters = re.findall(r'\b([A-F])\b', first.upper())

    if letters and re.fullmatch(
        r'\s*[A-F](?:\s*(?:,|AND|&)\s*[A-F])*\s*',
        first.upper()
    ):
        return [ord(x) - 65 for x in letters]

    # Answers such as "second and third statements".
    ordinals = {
        'first': 0,
        'second': 1,
        'third': 2,
        'fourth': 3,
        'fifth': 4,
        'sixth': 5
    }

    found = [
        index for word, index in ordinals.items()
        if re.search(r'\b' + word + r'\b', first, re.I)
    ]

    if found and max(found) < len(options):
        return sorted(found)

    return []

scen, qs, written, miss, count = [], [], [], [], {}


def add(ref, sid, qseg, aseg, qt, at):
    stem_lines, opts = extract_options(qt)

    qi = text_blocks(stem_lines)
    ai = text_blocks(at)

    if not qi or not ai:
        miss.append(ref)
        return False

    keys = answer_indices(at, opts)
    first = re.sub(r'^\d+\s*', '', at[0]).strip() or (
        at[1] if len(at) > 1 else ''
    )
    
    num = re.fullmatch(r'\$?\s*([\d,]+(\.\d+)?)\s*(%|units)?', first)
    x = dict(n=len(qs) + 1, scenario=sid, marks=2, ref=ref, stem=f'Question {ref.replace("_", " ")}', stemBlocks=qi, expBlocks=ai, explanation='')
    if keys and all(k < len(opts) for k in keys):
        x.update(
            type='multi' if len(keys) > 1 else 'single',
            options=opts,
            answer=keys if len(keys) > 1 else keys[0]
        )
    elif num and not opts and any('___' in s for s in qt) and not re.search(r'_\s*,000|\$000|\$m\b|_\s*million', ' '.join(qt)):
        x.update(type='numeric', answer=float(num[1].replace(',', '')), tolerance=0.01 if num[2] else 0.5)
    else:  # tables, tick boxes, matching: the student marks it
        x.update(type='single', options=['My answer matched the model answer', 'My answer did not match'], answer=0, expBlocks=[], stemBlocks=qi + [{'fold': ai}])
        x['stem'] += ' â€“ answer on paper, open the model answer, then mark yourself.'
    qs.append(x); return True

for sec in cfg['sections']:
    name, mode, first, last = sec['name'], sec['type'], sec.get('first', 1), sec.get('last', 999)
    print('Reading', name, '...')
    if mode == 'fullcase':
        Q, QT, A, AT = {}, {}, {}, {}
    else:
        Q, QT = cut(sec['question_pages'], mode, first, last, sec.get('header_phrase'), sec.get('header_exceptions', ()))
        A, AT = cut(sec['answer_pages'], mode, first, last, sec.get('header_phrase'), sec.get('header_exceptions', ()))
    done = 0; case_end, case = 0, None
    if mode == 'fullcase':
        qi = text_blocks(read_range(sec['question_pages']))
        ai = text_blocks(read_range(sec['answer_pages']))
        if not qi or not ai:
            miss.append(name)
        else:
            written.append(dict(
                n=len(written) + 1,
                title=name,
                topic=name,
                source='',
                marks=100,
                blocks=qi,
                tips='',
                examiner='',
                scheme=[],
                answer=[{
                    'req': 'a',
                    'title': 'Model answer',
                    'blocks': ai
                }]
            ))
            done += 1
    elif mode == 'standalone':

        for i in range(first, last + 1):
            if i not in Q or i not in A: miss.append(f'{name} {i}'); continue
            if ('s', i) in Q:
                case = f'{name}c{i}'; end = int((re.search(r'\d+\s*(?:â€“|-|to|and)\s*(\d+)', ' '.join(QT['s', i][:2])) or [0, i + 4])[1])
                scen.append(dict(id=case, title=f'Case: questions {i}-{end}', topic=name, blocks=text_blocks(QT['s', i]))); case_end = end
            g = (i - first) // 10; sid = f'{name}{g}'
            if i <= case_end: sid = case
            elif not any(c['id'] == sid for c in scen):
                scen.append(dict(id=sid, title=f'Questions {first + g * 10}-{min(first + g * 10 + 9, last)}', topic=name, blocks=[{'p': 'Stand-alone objective test questions.'}]))
            done += add(f'{i}', sid, Q[i], A[i], QT[i], AT[i])
    elif mode == 'cases':
        for c in range(first, last + 1):
            if (c, 0) not in Q: miss.append(f'{name} case {c}'); continue
            title = re.sub(r'^\d+\s*|\s*\(.*', '', QT[c, 0][0]).title()
            scen.append(dict(id=str(c), title=title, topic=name, blocks=text_blocks(QT[c, 0])))
            for i in range(1, sec.get('per_case', 5) + 1):
                k = (c, i)
                if k not in Q or k not in A: miss.append(f'{c} Q{i}'); continue
                done += add(f'{c}_Q{i}', str(c), Q[k], A[k], QT[k], AT[k])
    elif mode == 'multitask':
        for n in range(first, last + 1):
            if n not in Q or n not in A:
                miss.append(f'{name} {n}')
                continue
            qi = text_blocks(QT[n])
            ai = text_blocks(AT[n])
            written.append(dict(
                n=n,
                title=f'Question {n}',
                topic=name,
                source='',
                marks=10,
                blocks=qi,
                tips='',
                examiner='',
                scheme=[],
                answer=[{
                    'req': 'a',
                    'title': 'Model answer',
                    'blocks': ai
                }]
            ))
            done += 1
    else:
        for n in range(first, last + 1):
            if n not in Q or n not in A: miss.append(f'{name} {n}'); continue
            qi, ai = text_blocks(QT[n]), text_blocks(AT[n])
            text = '\n'.join(QT[n]).split('Required', 1)[-1].split('(Total')[0]
            parts = re.split(r'(?m)^\(([a-f])\) ', text)
            reqs = [(parts[i], parts[i + 1].strip()) for i in range(1, len(parts) - 1, 2)] or [('a', text.strip(' :\n'))]
            boxes = [{'req': {'id': r, 'label': f'({r})', 'text': t, 'marks': sum(map(int, re.findall(r'\((\d+) marks?\)', t))) or round(20 / len(reqs))}} for r, t in reqs]
            written.append(dict(n=n, title=re.sub(r'^\d+\s*|\s*\(.*', '', QT[n][0]).title(), topic=name, source='', marks=20, blocks=qi + boxes, tips='', examiner='', scheme=[],
                                answer=[{'req': reqs[0][0], 'title': 'Model answer (all parts)', 'blocks': ai}]))
            done += 1
    count[name] = done
    want = sec.get('expected')
    print(f'  {name}: {done} added' + (f' (expected {want})' if want else ''))
    if want and want != done: miss.append(f'{name}: count {done} is not {want}')

if miss and '--force' not in sys.argv:
    shutil.rmtree(tmp_dir)
    sys.exit('NOT SAVED. Fix these first: ' + ', '.join(miss[:30]))

# Build the page from the Audit page
s = rd('practice/aa.html')
data = json.dumps(dict(scenarios=scen, questions=qs, b=written), ensure_ascii=False).replace('</', '<\\/')
topics = json.dumps([x['name'] for x in cfg['sections'] if x['type'] != 'written'])
for a, b in [('ash-aa', f'ash-{low}'), ('aa-planner', f'{low}-planner'), ('AA Exam Kit 2026â€“27', cfg['kit']),
             ('Audit &amp; Assurance', cfg['name']), ('Audit & Assurance', cfg['name']), ('AUDIT &amp; ASSURANCE', cfg['name'].upper()),
             ('AA Exam', f'{code} Exam'), ('AA workspace', f'{code} workspace'), ('(AA)', f'({code})'),
             ('Section A<small>OT case questions', 'Objective tests<small>OT and case questions'), ('Section B<small', 'Written<small'),
             ('Section B Â·', 'Written Â·'), ('Section A OT case practice', 'Objective test practice'), ('Submit to tutor', 'Submit and see model answer'),
             ('Your tutor marks it and your marks, feedback and the model answer appear here once marking is done.', 'After you submit, compare your answer with the model answer.'),
             ('Awaiting tutor marking', 'Submitted'), ('314 objective', f'{len(qs)} objective'), ('63 case', f'{len(scen)} case')]:
    s = s.replace(a, b)
s = re.sub(r'const TOPICS = \[.*?\];', lambda m: f'const TOPICS = {topics};', s, flags=re.S)
s = re.sub(r'const HUB_CHAPTERS = \[.*?\n\];', 'const HUB_CHAPTERS = [];', s, flags=re.S)
s = s.replace('function blocks(', 'function blocks(a){return a.map(x=>x.fold?`<details class="fold"><summary>âœ… Show model answer</summary>${blocks(x.fold)}</details>`:x.img?`<img src="${x.img}" alt="Exam kit page" style="width:100%;background:#fff">`:blocks0([x])).join("")}\nfunction blocks0(', 1)
s = s.replace('<div class="rich">${richText(q.explanation)', '${q.expBlocks?blocks(q.expBlocks):""}<div class="rich">${richText(q.explanation)')
i = s.index('const q=BQ[n], b=bState(n), reqs=reqsOf(q), done=b.submitted;'); j = s.index('if(graded){', i)
s = s[:j] + 'if(done&&!graded){ h+=q.answer.map(a=>`<details class="fold"><summary>âœ… ${a.title}</summary><div class="rich">${blocks(a.blocks)}</div></details>`).join(""); }\n  ' + s[j:]
s = s.replace('</head>', '<style>[data-tab="hub"],[data-act="hub"]{display:none!important}</style></head>')
s = re.sub(r'(id="kit" type="application/json">).*?(</script>)', lambda m: m[1] + data + m[2], s, count=1, flags=re.S)

# Switch the subject on in the website
app = rd('assets/js/app.js')

# Add the Practice Questions tile if missing
tile = re.search(r'(<div class="tools">\$\{\[)(.*?)(\]\.map\(t=>)', app, re.S)
if not tile:
    shutil.rmtree(tmp_dir, ignore_errors=True)
    sys.exit('NOT SAVED: Could not locate the subject tools list.')

items = tile.group(2)
if "'Practice Questions'" not in items:
    items = "['ðŸ“','Practice Questions','Topic-wise MCQs and written','engine']," + items
    app = app[:tile.start(2)] + items + app[tile.end(2):]

# Enable practice for the generated subjects

# Verify the subject is already enabled in PRACT
if not re.search(
    r"const\s+PRACT\s*=\s*\[[^\]]*['\"]" + re.escape(code) + r"['\"][^\]]*\]",
    app
):
    shutil.rmtree(tmp_dir, ignore_errors=True)
    sys.exit('NOT SAVED: Subject is not enabled in PRACT.')
    
# Make the existing practice launcher work for all subjects
launch = """function launchAA(){
 if(!U)return;
 const subject=String(CUR||'AA').toLowerCase();
 const f=document.createElement('iframe');
 f.title=subject.toUpperCase()+' Exam Practice';
 f.src='practice/'+subject+'.html?uid='+encodeURIComponent(U)+'&name='+encodeURIComponent(NAME);
 const w=$('#aaWrap');w.innerHTML='';w.appendChild(f);
 f.addEventListener('load',()=>{
  if(subject==='aa'){
   try{CLOUD.watch(f.contentDocument)}catch(e){}
   setTimeout(pullGrades,1500);
  }
 });
 document.querySelector('main').classList.add('hide');
 document.querySelector('footer').classList.add('hide');
 $('#nav').classList.add('hide');
 w.style.top=document.querySelector('.top').getBoundingClientRect().bottom+'px';
 w.classList.remove('hide');scrollTo(0,0);
}"""

app, n = re.subn(
    r'function launchAA\(\)\s*\{.*?(?=function aaSend\()',
    launch + '\n',
    app,
    count=1,
    flags=re.S
)

if n != 1:
    shutil.rmtree(tmp_dir, ignore_errors=True)
    sys.exit('NOT SAVED: Could not safely update the practice launcher.')

if "'Practice Questions'" not in app:
    shutil.rmtree(tmp_dir, ignore_errors=True)
    sys.exit('NOT SAVED: Practice Questions integration validation failed.')

shutil.rmtree(img_dir, ignore_errors=True)
os.rename(tmp_dir, img_dir)

idx = re.sub(
    r'app\.js\?v=\w+',
    f'app.js?v={int(time.time())}',
    rd('index.html')
)

for path, body in [
    (f'practice/{low}.html', s),
    ('assets/js/app.js', app),
    ('index.html', idx)
]:
    with open(os.path.join(site, path), 'w', encoding='utf-8') as f:
        f.write(body)

print(f'SAVED {code}: {len(qs)} objective + {len(written)} written. Skipped: {len(miss)}')


