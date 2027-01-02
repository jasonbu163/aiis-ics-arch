"""可信工具的来源关卡、逐尝试取证与单次草稿写入。只在显式命令下访问托管 API。"""
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import urllib.parse
import urllib.request
import zipfile

from packages import APPS, PLATFORMS, TARGETS, check, collect, encode, select, sha, version

REPO = 'jasonbu163/aiis-ics-arch'
SHA = r'[a-f0-9]{40}'
API = 'https://api.github.com/repos/' + REPO
ENV = os.environ


class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, url):
        check(req.get_method() == 'GET' and url.startswith('https://'), 'redirect')
        # 预签名下载无需把 GitHub token 转交 CDN。
        return urllib.request.Request(url)


def request(path, body=None, asset=False):
    url = ('https://uploads.github.com/repos/' + REPO if asset else API) + '/' + path
    headers = {'Authorization': 'Bearer ' + ENV['GH_TOKEN'],
               'Content-Type': 'application/octet-stream' if asset else 'application/json'}
    req = urllib.request.Request(url, body, headers)
    with urllib.request.build_opener(Redirect).open(req, timeout=120) as res:
        data = res.read()
    return data if path.endswith('/zip') else json.loads(data)


def pages(path, key=None):
    for i in range(1, 101):
        result = request(f'{path}?per_page=100&page={i}')
        entries = result[key] if key else result
        yield from entries
        if len(entries) < 100:
            return
    raise ValueError('incomplete list')


def source(event, mode, ref, head, run, tools, approval, get):
    check(event['repository']['full_name'] == REPO and re.fullmatch(SHA, tools)
          and approval['tools'] == tools and re.fullmatch(SHA, head) and run.isdigit(), 'authority')
    commit = approval['commit']
    check(re.fullmatch(SHA, commit) and get('git/commits/' + commit)['sha'] == commit, 'commit')
    if mode == 'workflow_dispatch':
        inputs = event['inputs']
        check(ref == 'refs/heads/' + event['repository']['default_branch']
              and head == approval['workflow'] == tools and inputs['source'] == approval['source'], 'manual')
        keys = select(inputs['app'], inputs['platform'])
        tag = ''
        source_ref = inputs['source']
    else:
        check(mode == 'push' and event['created'] is True and event['deleted'] is False
              and event['forced'] is False and event['before'] == '0'*40, 'new tag')
        tag = source_ref = approval['tag']
        check(ref == event['ref'] == 'refs/tags/' + tag and head == commit
              and event['after'] in (commit, approval['object']), 'tag event')
        keys = list(TARGETS)
    if source_ref != commit:
        check(source_ref.startswith('v'), 'tag format')
        number = version(source_ref[1:])
        obj = get('git/ref/tags/' + source_ref)['object']
        check(obj['type'] == 'tag' and re.fullmatch(SHA, obj['sha']) and obj['sha'] == approval['object'], 'tag')
        annotated = get('git/tags/' + obj['sha'])
        check(annotated['tag'] == source_ref and annotated['object']['type'] == 'commit'
              and annotated['object']['sha'] == commit, 'dereference')
        if tag:
            branch = get(f'git/ref/heads/release/{number[0]}.x.x')['object']
            check(branch['type'] == 'commit' and branch['sha'] == commit
                  and number > version(approval['previous']), 'maintenance or upgrade')
    return dict(mode=mode, tag=tag, commit=commit, run=run, tools=tools, keys=keys,
                source=source_ref, approval=sha(encode(approval)))


def verify():
    check(ENV['GITHUB_REPOSITORY'] == REPO, 'repository')
    tools = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
    batch = source(json.loads(Path(ENV['GITHUB_EVENT_PATH']).read_bytes()), ENV['GITHUB_EVENT_NAME'],
                   ENV['GITHUB_REF'], ENV['GITHUB_SHA'], ENV['GITHUB_RUN_ID'], tools,
                   json.loads(ENV['APPROVAL']), request)
    if ENV.get('BATCH'):
        check(batch == json.loads(ENV['BATCH']), 'batch drift')
    return batch


def jobs(batch, count):
    history = []
    for n in range(1, count + 1):
        rows = {}
        for job in pages(f"actions/runs/{batch['run']}/attempts/{n}/jobs", 'jobs'):
            if not job['name'].startswith('package-'):
                continue
            key = job['name'][8:]
            check(key in batch['keys'] and key not in rows and job['run_attempt'] == n
                  and str(job['run_id']) == batch['run'], 'job identity')
            check(not any(step['name'] in ('Trusted tools', 'Trusted source', 'Check retry eligibility')
                          and step['conclusion'] == 'failure' for step in job.get('steps', [])), 'common integrity')
            result = job.get('conclusion')
            check(job.get('status') == 'completed' and result in ('success', 'failure', 'cancelled', 'timed_out'),
                  'unconfirmed job conclusion')
            state = result if result in ('success', 'cancelled') else 'failed'
            reason = next((s['name'] for s in job.get('steps', []) if s['conclusion'] == 'failure'
                           and s['name'] in ('source', 'dependencies', 'compile', 'inspect', 'upload')), result)
            rows[key] = (state, reason)
        history.append(rows)
    return history


def download(item, batch):
    check(not item['expired'] and str(item['workflow_run']['id']) == batch['run'], 'artifact origin')
    aid = int(item['id'])
    data = request(f'actions/artifacts/{aid}/zip')
    check(item['digest'] == 'sha256:' + sha(data), 'archive digest')
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        check(len(z.namelist()) == len(set(z.namelist())) == 2 and all(
            re.fullmatch(r'[A-Za-z0-9_.-]+', name) for name in z.namelist()), 'archive names')
        return {name: z.read(name) for name in z.namelist()}


def reconcile(batch, attempt, writing=False):
    history = jobs(batch, attempt)
    expected = {f'aw-{k}-{i}': state for i, rows in enumerate(history, 1) for k, (state, _) in rows.items()}
    parts, seen, summary = {}, set(), None
    for item in pages(f"actions/runs/{batch['run']}/artifacts", 'artifacts'):
        name = item['name']
        check(name not in seen, 'duplicate artifact')
        seen.add(name)
        if re.fullmatch(r'summary-[1-9]\d*', name):
            check(int(name[8:]) < attempt or (writing and name == f'summary-{attempt}'), 'summary attempt')
            if name == f'summary-{attempt}':
                summary = download(item, batch)
            continue
        check(name in expected, 'unknown artifact')
        if expected[name] == 'success':
            url = f"https://github.com/{REPO}/actions/runs/{batch['run']}/artifacts/{int(item['id'])}"
            parts[name] = (url, download(item, batch))
    manifest, files, reports = collect(batch, history, parts)
    if writing:
        check(summary == reports and ENV['MANIFEST'] == sha(reports['manifest.json']), 'summary mismatch')
    return manifest, files, reports


def describe(manifest):
    lines = [f"Success {manifest['succeeded']} / incomplete {manifest['failed']}"]
    for key, row in manifest['results'].items():
        reason = row['history'][-1]['reason'] if row['history'] and row['state'] == 'failed' else ''
        link = f" [download]({row['download']})" if 'download' in row else ''
        lines.append(f"- {key} • {row['state']} {reason}{link}")
    lines.append("Unselected • " + (', '.join(manifest['unselected']) or 'none'))
    return '\n'.join(lines)


def draft(batch, attempt, manifest, files, reports, existing, post):
    tag = batch['tag']
    check(batch['mode'] == 'push' and tag and attempt == 1 and files and manifest['batch'] == batch
          and manifest['succeeded'] == len(files) and reports['manifest.json'] == encode(manifest), 'draft gate')
    check(all(row['state'] != 'missing' for row in manifest['results'].values()), 'incomplete evidence')
    check(set(manifest['results']) == set(TARGETS) and set(reports) == {'manifest.json', 'SHA256SUMS.txt'},
          'draft inventory')
    expected = {row['record']['name']: row['record']['sha256'] for row in manifest['results'].values()
                if row['state'] == 'success'}
    check(expected == {name: sha(data) for name, data in files.items()}
          and reports['SHA256SUMS.txt'] == ''.join(f'{expected[k]}  {k}\n' for k in sorted(expected)).encode(),
          'draft digest')
    check(not any(r['tag_name'] == tag for r in existing), 'existing release')
    release = post('releases', encode(dict(tag_name=tag, target_commitish=batch['commit'], draft=True,
                                         name=tag, body=describe(manifest))))
    check(release['draft'] is True and release['tag_name'] == tag and release['assets'] == [], 'creation uncertain')
    for name, data in {**files, **reports}.items():
        asset = post(f"releases/{int(release['id'])}/assets?name=" + urllib.parse.quote(name), data, True)
        check(asset['state'] == 'uploaded' and asset['name'] == name and asset['size'] == len(data)
              and asset['digest'] == 'sha256:' + sha(data), 'upload uncertain')


def output(**values):
    with open(ENV['GITHUB_OUTPUT'], 'a', encoding='utf8') as out:
        for key, value in values.items():
            print(key + '=' + json.dumps(value, separators=(',', ':')), file=out)


def main(action):
    batch = verify()
    attempt = int(ENV['GITHUB_RUN_ATTEMPT'])
    if action == 'gate':
        check(attempt == 1, 'retry failed jobs only')
        output(batch=batch, matrix={'include': [
            dict(key=k, directory=APPS[TARGETS[k][0]][0], runner=PLATFORMS[TARGETS[k][1]][0])
            for k in batch['keys']]})
    elif action == 'retry':
        key = ENV['KEY']
        prior = [j[key] for j in jobs(batch, attempt - 1) if key in j]
        check(key in batch['keys'] and (attempt == 1 or prior and all(s == 'failed' for s, _ in prior)),
              'retry eligibility')
    elif action == 'collect':
        manifest, files, reports = reconcile(batch, attempt)
        folder = Path('summary')
        folder.mkdir()
        for name, data in reports.items():
            (folder / name).write_bytes(data)
        with open(ENV['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as out:
            print(describe(manifest), file=out)
        output(count=len(files), failed=manifest['failed'])
        with open(ENV['GITHUB_OUTPUT'], 'a') as out:
            print('manifest=' + sha(reports['manifest.json']), file=out)
    else:
        manifest, files, reports = reconcile(batch, attempt, writing=True)
        existing = list(pages('releases'))
        check(verify() == batch and ENV['DRAFT_ENABLED'] == 'true', 'authorization changed')
        draft(batch, attempt, manifest, files, reports, existing, request)


if __name__ == '__main__':
    if len(sys.argv) == 1:
        print('usage: release.py gate|retry|collect|draft')
    elif len(sys.argv) == 2 and sys.argv[1] in ('gate', 'retry', 'collect', 'draft'):
        try:
            main(sys.argv[1])
        except Exception:
            sys.exit(json.dumps(dict(stage=sys.argv[1], error='verification or transfer failed; review required')))
    else:
        sys.exit(2)
