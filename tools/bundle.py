import re, sys
import os
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
# Each module keeps its own scope (modules may reuse names such as DAY or subj): it runs inside a function that
# returns its exports, and its imports read from the registry. Modules are ordered by their imports.
JS = os.path.join(src, 'js')
def mod_id(path):
    return os.path.relpath(path, JS)[:-3].replace(os.sep, '/')
def deps_of(path):
    text = open(path).read()
    return [os.path.normpath(os.path.join(os.path.dirname(path), f)) for f in re.findall(r"^import [^;]+ from '([^']+)';", text, flags=re.M)]
order, seen = [], set()
def visit(path):
    if path in seen: return
    seen.add(path)
    for d in deps_of(path): visit(d)
    order.append(path)
visit(os.path.join(JS, 'app.js'))
parts = []
for path in order:
    s = open(path).read()
    mid = mod_id(path)
    def imp(m):
        names, frm = m.group(1), m.group(2)
        target = mod_id(os.path.normpath(os.path.join(os.path.dirname(path), frm)))
        binds = ', '.join(n.strip().replace(' as ', ': ') for n in names.split(',') if n.strip())
        return f'const {{ {binds} }} = __m["{target}"];'
    s = re.sub(r"^import \{([^}]*)\} from '([^']+)';", imp, s, flags=re.M)
    def imp_ns(m):
        return f'const {m.group(1)} = __m["{mod_id(os.path.normpath(os.path.join(os.path.dirname(path), m.group(2))))}"];'
    s = re.sub(r"^import \* as (\w+) from '([^']+)';", imp_ns, s, flags=re.M)
    assert not re.search(r'^import ', s, flags=re.M), f'unsupported import in {mid}'
    names = []
    def exp_list(m):
        names.extend(n.strip() for n in m.group(1).split(',') if n.strip()); return ''
    s = re.sub(r'^export \{([^}]*)\};?\n?', exp_list, s, flags=re.M)
    names += re.findall(r'^export (?:async )?function\*? *(\w+)', s, flags=re.M)
    names += re.findall(r'^export (?:const|let|var|class) (\w+)', s, flags=re.M)
    s = re.sub(r'^export ', '', s, flags=re.M)
    parts.append(f'// ===== {mid}.js =====\n__m["{mid}"] = (function () {{\n{s}\nreturn {{ {", ".join(names)} }};\n}})();')
js = 'const __m = {};\n' + '\n'.join(parts)
assert '</script' not in js
ae = open(f'{src}/js/astronomy.min.js').read()
assert '</script' not in ae
css = open(f'{src}/css/app.css').read()
html = open(f'{src}/index.html').read()
html = html.replace('<link rel="stylesheet" href="css/app.css">', '<style>\n' + css + '\n</style>')
boot_guard = '''<script>
window.__bootErr = function (msg) {
  var m = document.getElementById('main'); if (!m) return;
  m.innerHTML = '<div style="max-width:560px;margin:20vh auto;padding:20px;border:1px solid #B07A62;border-radius:16px"><p style="margin:0 0 8px;font-weight:600">The prototype could not start in this browser.</p><p style="margin:0;color:#5f625c;font-size:14px">' + String(msg).replace(/[&<>]/g, '') + '</p></div>';
};
window.addEventListener('error', function (e) { if (!window.__booted) window.__bootErr(e.message || 'Script error'); });
</script>'''
html = html.replace('<script src="js/astronomy.min.js"></script>\n<script type="module" src="js/app.js"></script>',
  boot_guard + '\n<script>\n' + ae + '\n</script>\n<script>\n"use strict";\n(function () {\n' + js + '\n})();\n</script>')
# Scripts are allowed by hash, not by 'unsafe-inline' (FE-01): an injected <script> or inline handler won't run.
import hashlib, base64
hashes = []
for body in re.findall(r'<script>(.*?)</script>', html, flags=re.S):
    hashes.append("'sha256-" + base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode() + "'")
assert html.count("script-src 'self' 'unsafe-inline'") == 1
html = html.replace("script-src 'self' 'unsafe-inline'", "script-src 'self' " + ' '.join(hashes))
open(os.path.join(src, '..', 'index.html'),'w').write(html)
print(len(html))
