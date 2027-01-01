"""Transmog development server. All external requests go to Arquivo.pt."""
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs, urljoin
from urllib.request import build_opener, HTTPRedirectHandler
import json, re, os
from pathlib import Path
from datetime import date

ROOT = Path(__file__).parent / 'public'
ARCH = 'https://arquivo.pt'
pool = ThreadPoolExecutor(4)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def read(path):
    with build_opener(NoRedirect).open(ARCH + path, timeout=15) as response:
        return response.read(3000000)


def domain(value):
    site = value.lower().removeprefix('www.')
    if len(site) > 253 or not re.fullmatch(r'(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}', site):
        raise ValueError
    return site


@lru_cache(512)
def period(key):
    site, start = key
    data = json.loads(read(f'/textsearch?versionHistory={site}&maxItems=100&from={start}0101&to={start+2}1231'))
    years = {}
    for row in data['response_items']:
        stamp = row['tstamp']
        url = urlsplit(row['originalURL'])
        if (row['statusCode'] == 200 and url.hostname in (site, 'www.'+site)
                and re.fullmatch('[0-9]{14}', stamp) and url.scheme in ('http','https')):
            years.setdefault(stamp[:4], [stamp, url.scheme+'://'+url.hostname+'/'])
    return list(years.values())


class Page(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base = base
        self.title = ''
        self.in_title = False
        self.pages, self.related, self.tech = set(), set(), set()
        self.colors = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag in ('canvas','video','svg','table','script','iframe'):
            self.tech.add(tag.upper())
        if tag == 'a' and a.get('href'):
            try:
                url = urlsplit(urljoin(self.base, a['href']))
                if url.scheme not in ('http','https') or not url.hostname:
                    return
                host = domain(url.hostname)
                if host != domain(urlsplit(self.base).hostname):
                    self.related.add(host)
                elif url.path and url.path != '/':
                    self.pages.add(url.path)
            except ValueError:
                pass

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, text):
        if self.in_title:
            self.title += text

    def analyze(self, html):
        self.feed(html)
        for marker, name in [('wp-content/', 'WordPress'), ('jquery','jQuery'), ('prototype.js','Prototype'),
                             ('stylesheet','CSS'), ('__next','Next.js'), ('bootstrap.','Bootstrap'),
                             ('.swf','Flash'), ('google-analytics.com','Google Analytics'), ('react-dom','React')]:
            if marker in html.lower():
                self.tech.add(name)
        colors = re.findall(r'#[0-9a-fA-F]{6}\b', html)
        return dict(title=self.title.strip()[:200], colors=list(dict.fromkeys(colors))[:8],
                    tech=sorted(self.tech), pages=sorted(self.pages)[:500], related=sorted(self.related)[:100])


def decode_html(raw):
    """Honor early meta charset declarations in legacy captures."""
    charset = re.search(rb"""<meta\s[^>]*?charset\s*=\s*["']?([a-zA-Z0-9._-]+)""",
                        raw[:4096], re.I)
    if charset:
        encoding = charset[1].decode('ascii').lower()
        if encoding in ('iso-8859-1', 'latin1'):
            encoding = 'windows-1252'
        if not re.fullmatch(r"(?:utf-8|utf8|windows-125[0-8]|iso-8859-[0-9]{1,2}|shift_jis|gbk|big5|euc-jp)", encoding):
            encoding = "utf-8-sig"
        try:
            return raw.decode(encoding, errors='replace')
        except (LookupError, UnicodeError):
            pass
    return raw.decode('utf-8-sig', errors='replace')


@lru_cache(256)
def inspect(stamp, base):
    raw = read(f'/noFrame/replay/{stamp}id_/{base}')
    return Page(base).analyze(decode_html(raw))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args):
        super().__init__(*args,directory=str(ROOT))

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path not in ('/history','/inspect'):
            return super().do_GET()
        q = parse_qs(url.query)
        try:
            if url.path == '/history':
                site = domain(q['site'][0])
                rows, errors = [], 0
                for job in [pool.submit(period,(site,y)) for y in range(1996, date.today().year + 1, 3)]:
                    try:
                        rows.extend(job.result())
                    except Exception:
                        errors += 1
                result = dict(rows=sorted(rows), errors=errors)
            else:
                stamp, base = q['stamp'][0], q['base'][0]
                if not re.fullmatch('[0-9]{14}',stamp) or not re.fullmatch(r'https?://[a-z0-9.-]+/',base):
                    raise ValueError
                domain(urlsplit(base).hostname)
                result = inspect(stamp,base)
        except (KeyError,ValueError):
            return self.send_error(400)
        except Exception:
            return self.send_error(502)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())


if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0',int(os.getenv('PORT',8080))), Handler).serve_forever()
