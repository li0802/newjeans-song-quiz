"""生成可随包使用的静态字重和完整字符集合。"""
import string, sys, re, os
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
root=Path(__file__).resolve().parents[1]/"mobile"
face=Path(sys.argv[1]) if len(sys.argv)>1 else Path(os.environ.get("WINDIR", "/usr/share"))/"Fonts"/"NotoSansSC-VF.ttf"
font=TTFont(face)
files=list(root.glob("*.js"))+list((root/"scenes").glob("*.js"))
chars=set(string.ascii_letters+string.digits+string.punctuation+" ！·？／…，：。～")
for p in files:
    if p.name not in ("douyin-interact-bridge-sdk.js","safe-layout.js","pointer-coordinates.js","layer-cache.js"):
        content=re.sub(r"^\s*//.*$","",p.read_text(encoding="utf-8"),flags=re.M)
        chars.update(re.findall(r"[\u4e00-\u9fff]",content))
subset_font=subset.Subsetter()
subset_font.populate(text="".join(sorted(chars)))
subset_font.subset(font)
if "fvar" in font:
    font=instantiateVariableFont(font,{"wght":820},inplace=True)
for id,text in {1:"Bunnies Quiz",2:"Regular",4:"Bunnies Quiz",6:"BunniesQuiz"}.items():
    for entry in font["name"].names:
        if entry.nameID==id:
            entry.string=text.encode(entry.getEncoding())
path=root/"fonts"/"Bunnies.ttf"
font.save(path)
missing=chars-set(map(chr,TTFont(path).getBestCmap()))
print(len(chars),"characters",path.stat().st_size,"bytes",len(missing),"missing")
if missing: raise ValueError(missing)
