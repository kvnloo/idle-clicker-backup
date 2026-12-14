import unittest
from unittest.mock import Mock
from pathlib import Path
import os
import xml.etree.ElementTree as ET

class Publish(unittest.TestCase):
    def test_place(self):
        with Path('DirtAI-09.rbxlx').open('rb') as artifact:
            self.assertEqual(artifact.read(7), b'<roblox', 'Open Cloud rejected the XML declaration')
        root = ET.parse('DirtAI-09.rbxlx')
        scripts = root.findall(".//Item[@class='LocalScript']")
        self.assertEqual(len(scripts), 1)
        self.assertEqual(scripts[0].findtext('Properties/ProtectedString'), Path('ui.luau').read_text())
        self.assertEqual(scripts[0].findtext(".//int64[@name='Value']"), os.getenv('ROBLOX_PASS_ID') or None)
        for folder in ('ArtData', 'GlyphData'):
            assets = list(Path('src', folder).glob('*.luau'))
            self.assertTrue(assets)
            embedded = {item.findtext('Properties/string'):item.findtext('Properties/ProtectedString')
                        for item in root.findall(".//Item[@class='ModuleScript']")}
            for asset in assets:
                self.assertTrue(embedded.get(asset.stem) == asset.read_text(), asset.name)

    def run_upload(self, *results):
        from publish import upload
        call = Mock(side_effect=[{'path':'operations/abc-123'}, *results])
        version = upload('123', b'<roblox/>', call, lambda _: None)
        self.assertIn(b'<roblox/>', call.call_args_list[0].args[1])
        self.assertIn(b'"published": true', call.call_args_list[0].args[1])
        self.assertEqual(call.call_args.args[0], 'operations/abc-123')
        return version

    def test_processing_is_not_success(self):
        self.assertEqual(self.run_upload({}, {'done':True, 'response':{
            'path':'assets/123','revisionId':'2','isPublished':True}}), '2')

    def test_reject_false_success(self):
        for result in [{'error':{'code':3}}, {'response':{'path':'assets/123','isPublished':False,'revisionId':'2'}},
                       {'response':{'path':'assets/456','isPublished':True,'revisionId':'2'}}]:
            with self.assertRaises(ValueError):
                self.run_upload(dict(done=True, **result))

    def test_invalid_target_never_uploaded(self):
        from publish import upload
        call = Mock()
        for target in ('', '0', '../123', '123?x'):
            with self.assertRaises(ValueError):
                upload(target, b'x', call)
        call.assert_not_called()
