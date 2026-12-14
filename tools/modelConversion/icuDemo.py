"""Local retrospective demo only. No pickle execution or patient-level output."""
from pathlib import Path
import csv, gzip, hashlib, json, math, pickletools, struct, sys
here = Path(__file__).resolve().parent
repo = here.parents[1]
demo = repo / 'data/sources/mimic_iv_demo_2_2/original'
work = here / 'work/icu'
sys.path.insert(0,str(work/'lib'))
import xgboost as xgb
import numpy as np

def pinned(file, digest):
    data = (work/file).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Artifact hash mismatch')
    return data

metadata = json.loads(pinned('model_metadata.json','bac94a720e27668056e1780130ee50a4f90b7b1434cf777836ab8ec88bf14a1f'))
scaler = pinned('scaler.pkl','3a1cbd810f518a69f9b72abfb682cd432a36935513e7d56c747a50134ca3387e')
weights = pinned('xgboost.pkl','04d29f4dd064aada0a20ee9446b7de1fa3912a2a0a925d1fee85740f29f2e0af')
# Only parse literal aligned arrays of the pinned joblib version.
def array(key):
    pos = scaler.index(b'K\x10ub',scaler.index(key))+4
    offset = pos+1+scaler[pos]
    if offset%16: raise ValueError('Alignment')
    return np.array(struct.unpack_from('<10d',scaler,offset))
mean, scale = array(b'mean_'),array(b'scale_')
np.testing.assert_allclose(scale**2,array(b'var_'))
payload, = [value for op,value,_ in pickletools.genops(weights) if op.name=='BYTEARRAY8']
model = xgb.Booster(params={'nthread':1})
model.__setstate__({'handle':payload})
if model.num_features()!=10: raise ValueError('Wrong feature count')
model.save_model(work/'model.ubj')
portable=xgb.Booster(model_file=str(work/'model.ubj'))
def table(name):
    with gzip.open(demo/(name+'.csv.gz'),'rt',encoding='utf8') as f:
        return list(csv.DictReader(f))

patients = {r['subject_id']:r for r in table('hosp/patients')}
admissions = {r['hadm_id']:r for r in table('hosp/admissions')}
first = {}
for stay in sorted(table('icu/icustays'),key=lambda row:(row['intime'],row['stay_id'])):
    first.setdefault(stay['subject_id'],stay)
X,y=[],[]
for subject,stay in first.items():
    row = patients[subject] | admissions[stay['hadm_id']] | stay
    try:
        features = [float(row['los']),float(row['anchor_age'])]
        for key in metadata['feature_names'][2:]:
            features.append(metadata['label_encoder_mappings'][key].index(row[key] or 'Unknown'))
        outcome = int(row['hospital_expire_flag'])
    except ValueError:
        continue
    if all(map(math.isfinite,features)) and outcome in [0,1]:
        X.append(features)
        y.append(outcome)
matrix = xgb.DMatrix((np.array(X)-mean)/scale)
scores = model.predict(matrix)
np.testing.assert_allclose(scores, portable.predict(matrix))
if not np.isfinite(scores).all(): raise ValueError('Invalid predictions')
pos,neg = scores[np.array(y)==1], scores[np.array(y)==0]
auc = float(np.mean((pos[:,None]>neg)+0.5*(pos[:,None]==neg))) if len(pos) and len(neg) else None
result = dict(firstStays=len(first),evaluated=len(X),excluded=len(first)-len(X),trees=model.num_boosted_rounds(),demoAuc=round(auc,3) if auc is not None else None)
print(result)
(repo/'frontEnd/react/src/utils/icuResearch.json').write_text(json.dumps(result)+'\n')

