import hashlib
import importlib.util
import io
import json
import tarfile
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('verifier', Path(__file__).with_name('verify-release-artifact.py'))
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)


class ReleaseArtifactTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.archive = self.root / 'dist.tar.gz'
        self.manifest = self.root / 'release-manifest.json'
        self.config = Path(__file__).with_name('release-checks.json')
        self.required = json.loads(self.config.read_text())['requiredChecks']
        self.commit, self.tree = 'a' * 40, 'b' * 40
        self.make_bundle()

    def make_bundle(self, unsafe=None):
        with tarfile.open(self.archive, 'w:gz') as bundle:
            entry = tarfile.TarInfo('index.html')
            data = b'<html>validated build</html>'
            entry.size = len(data)
            bundle.addfile(entry, io.BytesIO(data))
            if unsafe:
                entry = tarfile.TarInfo(unsafe)
                if unsafe == 'link':
                    entry.type = tarfile.SYMTYPE
                    entry.linkname = '/tmp/outside'
                bundle.addfile(entry)
        self.data = dict(schemaVersion=1, sourceCommit=self.commit, sourceTree=self.tree,
                         archiveSha256=hashlib.sha256(self.archive.read_bytes()).hexdigest(),
                         checks=[dict(name=name, status='passed') for name in self.required])
        self.manifest.write_text(json.dumps(self.data))

    def check(self, **changes):
        self.data.update(changes)
        self.manifest.write_text(json.dumps(self.data))
        return verifier.verify(self.archive, self.manifest, self.commit, self.tree, self.config, self.root / 'dist')

    def test_valid_build_extracts(self):
        self.check()
        self.assertEqual((self.root / 'dist/index.html').read_text(), '<html>validated build</html>')

    def test_other_commit_is_rejected_before_extraction(self):
        with self.assertRaisesRegex(ValueError, 'sourceCommit'):
            self.check(sourceCommit='c' * 40)
        self.assertFalse((self.root / 'dist').exists())

    def test_other_tree_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'sourceTree'):
            self.check(sourceTree='c' * 40)

    def test_tampered_bytes_are_rejected(self):
        self.archive.write_bytes(self.archive.read_bytes() + b'changed')
        with self.assertRaisesRegex(ValueError, 'validated build'):
            self.check()

    def test_missing_local_gate_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'checks are missing'):
            self.check(checks=self.data['checks'][:-1])

    def test_parent_path_is_rejected(self):
        self.make_bundle('../outside')
        with self.assertRaisesRegex(ValueError, 'unsupported path'):
            self.check()

    def test_symlink_is_rejected(self):
        self.make_bundle('link')
        with self.assertRaisesRegex(ValueError, 'unsupported path'):
            self.check()


if __name__ == '__main__':
    unittest.main()
