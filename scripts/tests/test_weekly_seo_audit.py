import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from io import BytesIO
from datetime import date
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from weekly_seo_audit import windows, totals, indexed, candidates, ga_rows, render, api, safe_report, discover_ga4_property, event_ratio, overlap_candidates, inspect_sample, product_demand
class TestAudit(unittest.TestCase):
    def test_product_demand(self):
        rows={("https://minna-hikaku.vercel.app/earphones/products/test/",):{"impressions":35},("https://other.example/earphones/products/test/",):{"impressions":500},("https://minna-hikaku.vercel.app/earphones/products/test/?q=private",):{"impressions":500}}
        self.assertEqual(product_demand(rows),[("/earphones/products/test/",35)])
    def test_windows(self):
        current,previous=windows(date(2026,11,24))
        self.assertEqual(tuple(map(str,current)),("2026-10-25","2026-11-21"))
        self.assertEqual(tuple(map(str,previous)),("2026-09-27","2026-10-24"))
    def test_empty_data(self):
        self.assertEqual(totals({})["clicks"],0)
        self.assertEqual(indexed({}),{})
    def test_small_impressions_excluded(self):
        current={("small",):dict(clicks=0,impressions=15,ctr=0,position=9),
                 ("real",):dict(clicks=0,impressions=100,ctr=0,position=11)}
        self.assertEqual(len(candidates(current,{})),1)
        self.assertEqual(candidates(current,{})[0][0],("real",))
    def test_ga4_event_rows(self):
        response={"dimensionHeaders":[{"name":"eventName"}],"rows":[{"dimensionValues":[{"value":"finder_open"}],"metricValues":[{"value":"4"}]}]}
        self.assertEqual(ga_rows(response)[0]["eventCount"],4)
    def test_http_403_reports_the_failing_google_service_without_leaking_credentials(self):
        payload=b'{"error":{"code":403,"status":"PERMISSION_DENIED"}}'
        for url,label in (
            ("https://www.googleapis.com/webmasters/v3/sites/example/searchAnalytics/query","Search Console"),
            ("https://analyticsdata.googleapis.com/v1beta/properties/123:runReport","GA4 Data API")
        ):
            with self.subTest(service=label):
                error=HTTPError(url,403,"Forbidden",{},BytesIO(payload))
                with patch('weekly_seo_audit.urlopen',side_effect=error):
                    with self.assertRaises(RuntimeError) as context:
                        api(url,{},"DO_NOT_DISPLAY_SECRET_TOKEN")
                self.assertIn(label,str(context.exception))
                self.assertIn("403",str(context.exception))
                self.assertIn("PERMISSION_DENIED",str(context.exception))
                self.assertNotIn("DO_NOT_DISPLAY_SECRET_TOKEN",str(context.exception))
    def test_ga4_403_does_not_hide_search_console_results(self):
        periods=windows(date(2026,11,24))
        site=dict(clicks=3,impressions=100,ctr=.03,position=19)
        output=render(*periods,(site,site),{"クエリ":({}, {})},None,"GA4 Data API HTTP 403（コード: PERMISSION_DENIED）")
        self.assertIn("Search Consoleの集計は取得済み",output)
        self.assertIn("GA4 Data API HTTP 403",output)
        self.assertIn("100",output)
        self.assertNotIn("GA4\\n未設定",output)
    def test_render(self):
        periods=windows(date(2026,11,24))
        zeros=dict(clicks=0,impressions=0,ctr=0,position=0)
        out=render(*periods,(zeros,zeros),{"クエリ":({},{})})
        self.assertIn("2026-11-21",out)
        self.assertIn("読み取り専用",out)
    def test_public_report_hides_metrics_and_queries(self):
        cur,prev=windows(date(2026,11,24))
        metric=dict(clicks=0,impressions=12345,ctr=0,position=9)
        data={"ページ":({("https://minna-hikaku.vercel.app/earphones/",):metric},{}),
              "クエリ":({("PRIVATE_TEST_QUERY",):metric},{})}
        out=safe_report(cur,prev,data,None,None)
        self.assertIn("/earphones/",out)
        self.assertNotIn("12345",out)
        self.assertNotIn("PRIVATE_TEST_QUERY",out)
    def test_ga4_discovery_exact_host(self):
        responses=[[{"propertySummaries":[{"property":"properties/123"},{"property":"properties/456"}]}],
          [{"webStreamData":{"defaultUri":"https://minna-hikaku.vercel.app/"}}],
          [{"webStreamData":{"defaultUri":"https://minna-hikaku.vercel.app.example.org/"}}]]
        with patch("weekly_seo_audit.admin_list",side_effect=responses):
            self.assertEqual(discover_ga4_property("secret"),"123")
    def test_ga4_discovery_refuses_ambiguous_matches(self):
        accounts=[{"propertySummaries":[{"property":"properties/123"},{"property":"properties/456"}]}]
        matching=[{"webStreamData":{"defaultUri":"https://minna-hikaku.vercel.app/"}}]
        with patch("weekly_seo_audit.admin_list",side_effect=[accounts,matching,matching]):
            with self.assertRaises(RuntimeError):discover_ga4_property("secret")
    def test_overlap_privacy(self):
        metric=dict(clicks=0,impressions=100,ctr=0,position=9)
        rows={("PRIVATE_QUERY","https://minna-hikaku.vercel.app/a/"):metric,("PRIVATE_QUERY","https://minna-hikaku.vercel.app/b/"):metric,("PRIVATE_QUERY","https://other.example/c/"):metric}
        self.assertEqual(overlap_candidates(rows),[("/a/","/b/")])
        cur,prev=windows(date(2026,11,24))
        out=safe_report(cur,prev,{"ページ":({},{}),"クエリ×ページ":(rows,{})},None,None)
        self.assertNotIn("PRIVATE_QUERY",out)
        self.assertIn("/a/ と /b/",out)
    def test_inspection_is_readonly_limited(self):
        response={"inspectionResult":{"indexStatusResult":{"verdict":"PASS"}}}
        with patch("weekly_seo_audit.api",return_value=response) as mock:
            out=inspect_sample("token","https://minna-hikaku.vercel.app/")
            self.assertEqual(mock.call_count,8)
            self.assertIn("登録済み",out)
            self.assertNotIn("token",out)
        with patch("weekly_seo_audit.api",side_effect=RuntimeError("private")) as mock:
            out=inspect_sample("token","https://minna-hikaku.vercel.app/")
            self.assertEqual(mock.call_count,1)
            self.assertIn("取得不可",out)
            self.assertNotIn("private",out)
    def test_amazon_and_rakuten_report(self):
        cur,prev=windows(date(2026,11,24))
        metric=dict(clicks=0,impressions=0,ctr=0,position=0)
        def response(dims, rows):
            return {"dimensionHeaders":[{"name":d} for d in dims],"rows":[{"dimensionValues":[{"value":v} for v in values],"metricValues":[{"value":str(count)}]} for values,count in rows]}
        events=response(["eventName"],[(["page_view"],100),(["amazon_click"],15),(["rakuten_click"],8),(["amazon_cta_view"],10),(["amazon_cta_click"],2)])
        pages=response(["eventName","pagePath"],[(["amazon_click","/earphones/"],15),(["rakuten_click","/smartphones/"],8)])
        analytics={"events":(events,events),"page":pages}
        out=render(cur,prev,(metric,metric),{},analytics)
        for value in ["Amazonクリック / ページ表示","15.0%","ページ別Amazonクリックイベント","/earphones/","ページ別楽天クリックイベント","/smartphones/"]:
            self.assertIn(value,out)
        self.assertIn("Amazon CTA初回クリック / CTA表示",out)
        self.assertIn("20.0%",out)
        public=safe_report(cur,prev,{"ページ":({},{})},analytics,None)
        self.assertNotIn("15.0%",public)
        self.assertNotIn("/earphones/",public)
    def test_event_ratio(self):
        self.assertEqual(event_ratio({"a":2,"b":8},"a","b"),"25.0%")
        self.assertEqual(event_ratio({"a":2,"b":0},"a","b"),"—")
if __name__=="__main__":unittest.main()
