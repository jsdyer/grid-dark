import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from refresh import summarize


class Coverage(unittest.TestCase):
    def sample(self,hours):
        return dict(step=600,nativeStep=600,values=[20]*6*hours+[None]*6*(168-hours)+
                    [0,0,0,None,None,None,10,10,None,None,None,None],**{'from':0})

    def test_sparse_rolling_reference_keeps_measured_zero_and_rejects_thin_hours(self):
        args=(self.sample(83),604800,612000,0)
        with self.assertRaises(ValueError):
            summarize(*args)
        s=summarize(*args,allow_sparse_reference=True)
        self.assertIsNone(s['baseline'])
        self.assertEqual(s['points'],[[604800,None,3,0],[608400,None,2,None]])

    def test_exactly_half_the_reference_is_enough(self):
        s=summarize(self.sample(84),604800,612000,0)
        self.assertEqual(s['baseline'],20)
        self.assertEqual(s['points'][0][1],0)

    def test_st_johns_hours_begin_halfway_through_a_utc_hour(self):
        series=dict(step=600,nativeStep=600,values=[9]*3+[20]*6*168+[30]*6+[40]*6,**{'from':0})
        s=summarize(series,606600,613800,1800)
        self.assertEqual(s['baselineHours'],168)
        self.assertEqual(s['points'],[[606600,150,6,30],[610200,200,6,40]])
