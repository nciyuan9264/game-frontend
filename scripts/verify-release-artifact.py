"""Bind a locally validated build to the commit being uploaded. No UI tests in CI."""
import argparse
import hashlib
import json
import re
import tarfile
from pathlib import Path, PurePosixPath


def verify(archive, manifest_path, expected_commit, expected_tree, config_path, destination=None):
    manifest = json.loads(Path(manifest_path).read_text())
    if manifest.get('schemaVersion') != 1:
        raise ValueError('Unsupported release manifest')
    for field, expected in [('sourceCommit', expected_commit), ('sourceTree', expected_tree)]:
        if not re.fullmatch('[0-9a-f]{40}', str(manifest.get(field, ''))) or manifest[field] != expected:
            raise ValueError(field + ' does not match the reviewed source')
    required = json.loads(Path(config_path).read_text())['requiredChecks']
    passed = {item.get('name') for item in manifest.get('checks', []) if item.get('status') == 'passed'}
    if not set(required).issubset(passed):
        raise ValueError('Required local checks are missing')
    if hashlib.sha256(Path(archive).read_bytes()).hexdigest() != manifest.get('archiveSha256'):
        raise ValueError('Archive does not match the validated build')
    with tarfile.open(archive, 'r:gz') as bundle:
        members = bundle.getmembers()
        for member in members:
            name = PurePosixPath(member.name)
            if name.is_absolute() or '..' in name.parts or not (member.isfile() or member.isdir()):
                raise ValueError('Archive contains an unsupported path or entry')
        if not any(PurePosixPath(m.name).as_posix().removeprefix('./') == 'index.html' for m in members):
            raise ValueError('Archive has no application entry')
        if destination is not None:
            target = Path(destination)
            target.mkdir(parents=True, exist_ok=True)
            bundle.extractall(target, members=members)
    return manifest


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for option in ['archive', 'manifest', 'expected-commit', 'expected-tree', 'config']:
        parser.add_argument('--' + option, required=True)
    parser.add_argument('--destination')
    args = parser.parse_args()
    verify(args.archive, args.manifest, args.expected_commit, args.expected_tree, args.config, args.destination)
    print('Validated build identity and archive match the source commit.')
