"""Encode fixed routing prompts locally using the modelConversion environment."""
from pathlib import Path
import hashlib
import json
from tokenizers import Tokenizer

root = Path(__file__).resolve().parents[3] / 'tools/modelConversion/work/clip'
tokenizer = root / 'tokenizer.json'
assert hashlib.sha256(tokenizer.read_bytes()).hexdigest() == 'f7f3b7af117d467b58374797691a6438d3e6b9e9cef800dfd5dced7f697a90cd'
encoder = Tokenizer.from_file(str(tokenizer))
encoder.no_padding()
encoder.no_truncation()
groups = {
    'skin': ['a close up photograph of a skin rash on human skin', 'a clinical dermatology photo of a skin lesion', 'a close up of a mole or spot on human skin', 'a photo of irritated skin with acne or eczema'],
    'external': ['a close up photograph of a human eye with iris and pupil', 'a photograph of a red or irritated human eye and eyelid', 'a close up of human eyes and eyelashes'],
    'fundus': ['a retinal fundus photograph of the back of the eye', 'a circular orange retina scan with blood vessels on a black background'],
    'other': ['a photograph of an everyday object', 'a landscape or outdoor scene', 'food or a drink', 'an animal or pet', 'a screenshot of text or a document', 'a face portrait or selfie', 'a photo of a person in clothing', 'a car or building', 'a plant or flower', 'a drawing, cartoon or diagram', 'a photograph of furniture or electronics', 'a blank or abstract texture', 'a photo of a mouth or teeth', 'a photograph of normal hands'],
}
rows = [[kind, encoder.encode(text).ids] for kind, prompts in groups.items() for text in prompts]
(root / 'tokens.json').write_text(json.dumps(rows))
