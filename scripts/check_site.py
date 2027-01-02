"""Dependency-free checks for the published site, including project-site URLs."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import sys
import re

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.links = [], []
        self.h1 = self.main = 0
        self.viewport = self.title = self.lang = False
        self.errors = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            self.ids.append(values['id'])
        if tag == 'html': self.lang = bool(values.get('lang'))
        if tag == 'title': self.title = True
        if tag == 'meta' and values.get('name') == 'viewport': self.viewport = True
        if tag == 'h1': self.h1 += 1
        if tag == 'main': self.main += 1
        if tag == 'img' and 'alt' not in values: self.errors.append('Image is missing alt text')
        resource = values.get('src', '')
        if tag == 'link' and values.get('rel') in ('stylesheet', 'icon', 'preload', 'preconnect'):
            resource = values.get('href', '')
        if urlsplit(resource).scheme in ('http', 'https') or resource.startswith('//'):
            self.errors.append(f'Third-party resource: {resource}')
        for attribute in ('href', 'src'):
            if attribute in values:
                self.links.append(values[attribute])

def check(root):
    root = root.resolve()
    errors = []
    pages = list(root.rglob('*.html'))
    if not (root / 'index.html').is_file(): errors.append('Missing index.html')
    for path in pages:
        source = path.read_text(encoding='utf-8-sig')
        page = Page()
        page.feed(source)
        if page.h1 != 1: page.errors.append('Expected one h1')
        if page.main != 1: page.errors.append('Expected one main landmark')
        if not all((page.viewport, page.title, page.lang)): page.errors.append('Missing title, viewport, or language')
        if 'http-equiv="Content-Security-Policy"' not in source:
            page.errors.append('Missing Content Security Policy')
        if '{{' in source or '}}' in source: page.errors.append('Unreplaced template token')
        for identifier, count in Counter(page.ids).items():
            if count > 1: page.errors.append(f'Duplicate id: {identifier}')
        for raw in page.links:
            target = urlsplit(raw)
            if target.scheme or target.netloc: continue
            if target.path.startswith('/'): page.errors.append(f'Root-relative URL breaks project sites: {raw}')
            if not target.path and target.fragment:
                if unquote(target.fragment) not in page.ids: page.errors.append(f'Missing anchor: {raw}')
                continue
            if target.path:
                local = (path.parent / unquote(target.path)).resolve()
                if not local.is_relative_to(root):
                    page.errors.append(f'URL escapes public directory: {raw}')
                elif not local.exists(): page.errors.append(f'Missing local asset: {raw}')
                elif target.fragment and local.suffix == '.html':
                    destination = Page()
                    destination.feed(local.read_text(encoding='utf-8-sig'))
                    if unquote(target.fragment) not in destination.ids:
                        page.errors.append(f'Missing destination anchor: {raw}')
        errors.extend(f'{path.relative_to(root)}: {error}' for error in page.errors)
    for path in (root / 'assets').glob('*.css'):
        for resource in re.findall(r'url\(\s*[\x22\x27]?([^\x22\x27\s)]+)', path.read_text(encoding='utf-8')):
            if resource.startswith('data:'): continue
            if urlsplit(resource).scheme or resource.startswith('//'):
                errors.append(f'{path.name}: external resource {resource}')
            elif not (path.parent / resource).is_file():
                errors.append(f'{path.name}: missing resource {resource}')
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'Checked {len(pages)} HTML page(s): landmarks, metadata, images, anchors, assets, and project-site paths pass.')

if __name__ == '__main__':
    check(Path(sys.argv[1] if len(sys.argv) > 1 else '.'))
