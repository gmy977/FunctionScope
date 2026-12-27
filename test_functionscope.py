import unittest
import tempfile
from pathlib import Path
from functionscope import sample, explore


class GridTests(unittest.TestCase):
    axes = (('a',-1,1),('b',0,2))

    def test_order(self):
        data=sample(lambda a,b,k:k*a+b,*self.axes,3,{'k':2})
        self.assertEqual(data['z'],[-2,0,2,-1,1,3,0,2,4])

    def test_holes(self):
        data=sample(lambda a,b:b/a,*self.axes,3)
        self.assertEqual(data['z'].count(None),3)

    def test_invalid(self):
        with self.assertRaises(ValueError):
            sample(lambda a,b:float('inf'),*self.axes)
        with self.assertRaises(ValueError):
            sample(lambda a,b:a,*self.axes,202)
        with self.assertRaises(ValueError):
            sample(lambda a,b:a,self.axes[0],self.axes[0])
        with self.assertRaises(TypeError):
            sample(lambda a,c:a,*self.axes)

    def test_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'result.html'
            csv=path.with_suffix('.csv')
            explore(lambda a,b:1,*self.axes,size=3,output=path,csv_path=csv)
            self.assertEqual(len(csv.read_text().splitlines()),10)
            html=path.read_text(encoding='utf8')
            self.assertNotIn('/*SAMPLES*/',html)
            self.assertNotIn('/*ENGINE*/',html)
            with self.assertRaises(FileExistsError):
                explore(lambda a,b:1,*self.axes,output=path)
