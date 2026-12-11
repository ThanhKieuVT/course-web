"""Test tự chấm cho project B2 (pandas + SQL).

Mặc định kiểm tra bản của học viên (starter/). Kiểm tra lời giải mẫu:
    DATA_IMPL=solution python -m unittest discover -s tests -v
"""
import importlib.util
import math
import os
import pathlib
import sqlite3
import unittest

import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[1]
IMPL = os.environ.get("DATA_IMPL", "starter")
_spec = importlib.util.spec_from_file_location("data", ROOT / IMPL / "data.py")
d = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(d)


def raw():
    return pd.DataFrame({
        "order_id": [3, 1, 2, 1, 4, 5, 6, 2],
        "customer": [" An", "Binh ", "An", "Binh", "Chi", "Chi", "An", "An"],
        "amount": [" 1,200 ", "300", 500, "350", None, "", "800", "450"],
        "ts": ["2026-01-05 10:00", "2026-01-02 09:00", "2026-01-03 08:00", "2026-01-06 12:00",
               "2026-02-01 10:00", "2026-02-02 10:00", "2026-02-10 18:30", "2026-02-11 07:00"],
    })


def clean():
    return d.clean_orders(raw())


class TestClean(unittest.TestCase):
    def test_rows_and_order(self):
        c = clean()
        self.assertEqual(c["order_id"].tolist(), [1, 2, 3, 6])
        self.assertEqual(list(c.index), [0, 1, 2, 3])

    def test_values(self):
        c = clean()
        self.assertEqual(c["amount"].tolist(), [350.0, 450.0, 1200.0, 800.0])
        self.assertEqual(c["customer"].tolist(), ["Binh", "An", "An", "An"])

    def test_types(self):
        c = clean()
        self.assertTrue(pd.api.types.is_float_dtype(c["amount"]))
        self.assertTrue(pd.api.types.is_datetime64_any_dtype(c["ts"]))

    def test_float_even_without_missing(self):
        r = pd.DataFrame({"order_id": [1, 1], "customer": [" An ", "An"], "amount": [" 1,200 ", "900"],
                          "ts": ["2026-01-01 09:00", "2026-01-03 09:00"]})
        c = d.clean_orders(r)
        self.assertEqual(c["amount"].tolist(), [900.0])
        self.assertTrue(pd.api.types.is_float_dtype(c["amount"]))

    def test_does_not_mutate_input(self):
        r = raw()
        before = r.copy()
        d.clean_orders(r)
        pd.testing.assert_frame_equal(r, before)


class TestMonthly(unittest.TestCase):
    def test_monthly(self):
        self.assertEqual(d.monthly_revenue(clean()), {"2026-01": 1550.0, "2026-02": 1250.0})


class TestShare(unittest.TestCase):
    def test_share(self):
        s = d.add_share(clean())
        self.assertEqual(len(s), 4)
        self.assertEqual(s["order_id"].tolist(), [1, 2, 3, 6])
        an_total = 450 + 1200 + 800
        expected = [1.0, 450 / an_total, 1200 / an_total, 800 / an_total]
        for got, exp in zip(s["share"].tolist(), expected):
            self.assertTrue(math.isclose(got, exp), (got, exp))

    def test_no_mutation(self):
        c = clean()
        d.add_share(c)
        self.assertNotIn("share", c.columns)


class TestTopN(unittest.TestCase):
    def test_top1(self):
        t = d.top_n_per_customer(clean(), 1)
        self.assertEqual(t[["customer", "order_id"]].values.tolist(), [["An", 3], ["Binh", 1]])

    def test_top2_with_tie(self):
        df = pd.DataFrame({"order_id": [10, 11, 12, 13, 14], "customer": ["X", "X", "X", "Y", "Y"],
                           "amount": [5.0, 9.0, 9.0, 1.0, 2.0]})
        t = d.top_n_per_customer(df, 2)
        self.assertEqual(t["order_id"].tolist(), [11, 12, 14, 13])
        self.assertEqual(list(t.index), [0, 1, 2, 3])


LESSON_DB = """
CREATE TABLE kh(id INTEGER, ten TEXT, tinh TEXT);
INSERT INTO kh VALUES (1,'An','HN'),(2,'Binh',NULL),(3,'Chi','HN'),(4,'Dung','DN');
CREATE TABLE dh(id INTEGER, kh_id INTEGER, tien INTEGER, ngay TEXT);
INSERT INTO dh VALUES (1,1,100,'2026-01-02'),(2,1,300,'2026-01-05'),(3,2,200,'2026-01-03'),
  (4,3,300,'2026-01-04'),(5,1,300,'2026-01-09'),(6,3,NULL,'2026-01-07');
"""
OTHER_DB = """
CREATE TABLE kh(id INTEGER, ten TEXT, tinh TEXT);
INSERT INTO kh VALUES (7,'Yen','HP'),(5,'Lan',NULL),(9,'Minh','HN');
CREATE TABLE dh(id INTEGER, kh_id INTEGER, tien INTEGER, ngay TEXT);
INSERT INTO dh VALUES (20,9,50,'2026-03-01'),(21,9,NULL,'2026-03-02'),(22,7,70,'2026-03-03'),
  (23,9,90,'2026-03-04'),(24,7,70,'2026-03-05');
"""


def run_sql(script, sql):
    con = sqlite3.connect(":memory:")
    con.executescript(script)
    try:
        return [tuple(r) for r in con.execute(sql).fetchall()]
    finally:
        con.close()


class TestSQL(unittest.TestCase):
    def test_orders_per_customer_lesson_data(self):
        self.assertEqual(run_sql(LESSON_DB, d.SQL_ORDERS_PER_CUSTOMER),
                         [("An", 3), ("Binh", 1), ("Chi", 2), ("Dung", 0)])

    def test_orders_per_customer_other_data(self):
        self.assertEqual(run_sql(OTHER_DB, d.SQL_ORDERS_PER_CUSTOMER),
                         [("Lan", 0), ("Minh", 3), ("Yen", 2)])

    def test_top_order_lesson_data(self):
        self.assertEqual(run_sql(LESSON_DB, d.SQL_TOP_ORDER), [(1, 2, 300), (2, 3, 200), (3, 4, 300)])

    def test_top_order_other_data(self):
        self.assertEqual(run_sql(OTHER_DB, d.SQL_TOP_ORDER), [(7, 22, 70), (9, 23, 90)])


if __name__ == "__main__":
    unittest.main()
