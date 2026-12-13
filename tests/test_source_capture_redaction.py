import unittest
from src.sanitize_source_captures import redact_google_api_keys,GOOGLE_KEY

class SourceCaptureRedaction(unittest.TestCase):
    def setUp(self):self.key=b'AIza'+b'x'*35
    def test_redacts_query_key_and_preserves_table(self):
        table=b'<table><tr><td>State</td><td>$3.25</td></tr></table>'
        raw=b'<script>fetch("https://sheets.googleapis.com/data?key='+self.key+b'")</script>'+table
        cleaned,n=redact_google_api_keys(raw)
        self.assertEqual(n,1);self.assertNotIn(self.key,cleaned);self.assertTrue(cleaned.endswith(table));self.assertFalse(GOOGLE_KEY.search(cleaned))
    def test_multiple_keys_and_idempotence(self):
        cleaned,n=redact_google_api_keys(b'"'+self.key+b'" '+self.key+b'&')
        self.assertEqual(n,2);self.assertEqual(redact_google_api_keys(cleaned),(cleaned,0))
    def test_does_not_match_longer_identifier(self):
        raw=b'prefix'+self.key+b'suffix';self.assertEqual(redact_google_api_keys(raw),(raw,0))
    def test_leaves_plain_capture_unchanged(self):
        raw=b'Price as of 11/18/26 <td>$3.25</td>';self.assertEqual(redact_google_api_keys(raw),(raw,0))

if __name__=='__main__':unittest.main()
