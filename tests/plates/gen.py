# Φτιάχνει δοκιμαστικές (ψεύτικες) ταμπέλες κλιματιστικών για μέτρηση της ανάγνωσης.
# ΔΕΝ είναι πραγματικές φωτογραφίες: μιμούνται διάταξη, γωνία, θόλωμα, γυάλισμα. Η τελική μέτρηση γίνεται με αληθινές (tests/plates/real/).
# Χρήση: python3 tests/plates/gen.py <φάκελος εξόδου> [seed] [δυσκολία, π.χ. 1.3]
import sys, os, json, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/plates-syn'; os.makedirs(OUT, exist_ok=True)
F = '/usr/share/fonts/truetype/'
FONTS = {'sans': F+'liberation/LiberationSans-Regular.ttf', 'bold': F+'liberation/LiberationSans-Bold.ttf', 'narrow': F+'liberation/LiberationSansNarrow-Regular.ttf',
         'bi': F+'liberation/LiberationSans-BoldItalic.ttf', 'dv': F+'dejavu/DejaVuSans.ttf', 'dvb': F+'dejavu/DejaVuSans-Bold.ttf', 'serifbi': F+'liberation/LiberationSerif-BoldItalic.ttf'}
FONTS = {k: v for k, v in FONTS.items() if os.path.exists(v)}
def font(k, s): return ImageFont.truetype(FONTS.get(k) or list(FONTS.values())[0], s)
MF = {'midea': 'GD Midea Air-Conditioning Equipment Co.,Ltd.', 'gree': 'Gree Electric Appliances,Inc. of Zhuhai', 'aux': 'Ningbo AUX Electric Co.,Ltd.',
      'tcl': 'TCL Air Conditioner (Zhongshan) Co.,Ltd.', 'haier': 'Qingdao Haier Air Conditioner General Corp.,Ltd.', 'hisense': 'Hisense (Guangdong) Air Conditioning Co.,Ltd.',
      'daikin': 'Daikin Industries Czech Republic s.r.o.', 'me': 'Mitsubishi Electric Corporation', 'mhi': 'Mitsubishi Heavy Industries Thermal Systems,Ltd.',
      'fujitsu': 'Fujitsu General Limited', 'toshiba': 'Toshiba Carrier (Thailand) Co.,Ltd.', 'panasonic': 'Panasonic Corporation', 'lg': 'LG Electronics Inc.',
      'samsung': 'Samsung Electronics Co.,Ltd.', 'hitachi': 'Johnson Controls-Hitachi Air Conditioning'}
# (μάρκα στην ταμπέλα, μοντέλο, εργοστάσιο, εισαγωγέας, δείχνει κατασκευαστή;)
CASES = [
 ('Inventor','L4VI32-12','inv_gree','Inventor A.G. S.A.',0), ('Inventor','P6MVI32-18WFR','midea','Inventor A.G. S.A.',1), ('Inventor','V5MCI32-24','midea','Inventor A.G. S.A.',0),
 ('Toyotomi','TAG-18IG','aux','G.E. Dimitriou S.A.',1), ('Toyotomi','CTN-335MM32','gree','G.E. Dimitriou S.A.',0), ('Toyotomi','TRG-828ZR','gree','',1),
 ('Tesla','TT34EXC1-1232IAW','tcl','',1), ('Tesla','TM36EP11-1232IAW','midea','',0), ('Eurolamp','TAC-12CHSD/XAB1I','tcl','Eurolamp S.A.',1),
 ('F&U','FVIN-12139','tcl','',1), ('Morris','WFIN-26180','tcl','',0), ('Arielli','ASW-H12B4/FGR3DI-EU','aux','',1), ('Arielli','AAC-12CH2XA71-I','tcl','',0),
 ('Carrier','42QHC012DS','carrier_o','',1), ('Bosch','CL3000i-Set 35 WE','midea','',1), ('Kerosun','KCT22-12','kerosun','G.E. Dimitriou S.A.',0),
 ('Candy','CY-12RAIN','haier','',1), ('Cooper&Hunter','CH-S12FTXLA-NG','gree','',1), ('Argo','GWH12AUCXB-K6DNA1A','gree','Argoclima S.p.A.',1),
 ('Comfee','MSAFBU-12HRDN8','midea','',1), ('Midea','MSAGBU-12HRFN8','midea','',1), ('Midea','MOX230-18HFN8-QRD0GW','midea','',1), ('Gree','GWH12AFC-K6DNA2A','gree','',1),
 ('AUX','ASW-H12E3A4/JAR3DI-C0','aux','',1), ('TCL','TAC-12CHSD/TPG11I','tcl','',1), ('Hisense','AS-12UW4RYRKB04','hisense','',1), ('Haier','AS35PBAHRA','haier','',1), ('Haier','1U35YEGFRA','haier','',1),
 ('Daikin','FTXM35R2V1B','daikin','',1), ('Daikin','RXM35R9V1B','daikin','',1), ('Mitsubishi Electric','MSZ-AP35VGK','me','',1), ('Mitsubishi Electric','MUZ-LN25VG2','me','',1),
 ('Mitsubishi Heavy','SRK35ZS-WF','mhi','',1), ('Fujitsu','ASYG12KMCF','fujitsu','',1), ('Fujitsu','AOYG12KMCC','fujitsu','',1), ('Toshiba','RAS-B13J2KVG-E','toshiba','',1),
 ('Panasonic','CS-Z35ZKEW','panasonic','',1), ('Panasonic','CU-TZ35ZKE','panasonic','',1), ('LG','S12ET.NSJ','lg','',1), ('LG','PC12SQ.UA3','lg','',1),
 ('Samsung','AR12TXFCAWKNEU','samsung','',1), ('Hitachi','RAK-35RPE','hitachi','',1), ('Sendo','SND-12ARS-ID','midea','Intercool Hellas S.A.',1), ('Juro-Pro','JSI-12ECO2','gree','',1),
 ('Nobu','NBKU2VI32-12WFR','aux','Inventor A.G. S.A.',1), ('Pitsos','PSI18VW30','midea','',1), ('Electrolux','EXS12HC1WI','midea','',0), ('Olimpia Splendid','OS-SEAPH12EI','midea','',1),
]
def bars(d, x, y, w, h, rnd):
    cx = x
    while cx < x+w:
        bw = rnd.choice([2,2,3,4,6]); 
        if rnd.random() < .55: d.rectangle([cx, y, cx+bw, y+h], fill=0)
        cx += bw
def plate(case, rnd, style):
    brand, model, oem, imp, showmf = case
    W, H = 1500, 1000; fg, bg = (20, 245) if style.get('inv') is not True else (235, 25)
    if style.get('silver'): bg, fg = 190, 60
    im = Image.new('L', (W, H), bg); d = ImageDraw.Draw(im); d.rectangle([8, 8, W-9, H-9], outline=fg, width=4)
    y = 36
    if style.get('logo', True):
        d.text((50, y), brand if rnd.random() < .5 else brand.upper(), font=font(style.get('lf', 'bi'), 96), fill=fg)
    indoor = not model.startswith(('MUZ','RXM','AOYG','CU-','MOX','1U','PC12')) and rnd.random() < .7
    d.text((W-640, y+10), 'SPLIT TYPE AIR CONDITIONER', font=font('bold', 34), fill=fg); d.text((W-640, y+56), ('INDOOR UNIT' if indoor else 'OUTDOOR UNIT'), font=font('bold', 34), fill=fg)
    y = 190; d.line([30, y-14, W-30, y-14], fill=fg, width=3)
    f = font(style.get('tf', 'sans'), 40); btu = rnd.choice(['9000','12000','18000','24000'])
    rows = [(rnd.choice(['MODEL','Model','MODEL NO.','Model Name']), model), ('Rated Voltage', '220-240V~  50Hz  1Ph'), ('Cooling Capacity', btu+' Btu/h   '+rnd.choice(['2.6','3.5','5.3'])+' kW'),
            ('Heating Capacity', rnd.choice(['2.9','3.8','5.6'])+' kW'), ('Rated Input (Cooling)', rnd.choice(['650','1010','1550'])+' W'),
            ('Refrigerant', 'R32 / '+rnd.choice(['0.55','0.62','0.87','1.10'])+' kg'), ('Max. Operating Pressure', '4.3 / 1.7 MPa'), ('Net Weight', rnd.choice(['8.5','27.4','34.0'])+' kg'), ('Moisture Protection', 'IPX4')]
    for k, v in rows:
        d.text((50, y), k, font=f, fill=fg); d.text((W*0.47, y), v, font=(font('bold', 42) if k.upper().startswith('MODEL') else f), fill=fg); y += 58
        if style.get('grid'): d.line([30, y-6, W-30, y-6], fill=fg, width=1)
    y += 6; sm = font('sans', 30)
    if showmf and oem in MF: d.text((50, y), rnd.choice(['Manufacturer: ','Manufactured by ','MANUFACTURER: ',''])+MF[oem], font=sm, fill=fg); y += 40
    elif showmf and oem == 'inv_gree': d.text((50, y), 'Manufacturer: '+MF['gree'], font=sm, fill=fg); y += 40
    if imp: d.text((50, y), 'Importer: '+imp+', Greece', font=sm, fill=fg); y += 40
    d.text((50, y), 'Made in '+rnd.choice(['China','P.R.C.','Thailand','Czech Republic']), font=sm, fill=fg); y += 46
    ser = ''.join(rnd.choice('0123456789') for _ in range(4))+rnd.choice('ABCDEFGHJK')+''.join(rnd.choice('0123456789ABCDEFGHJKLMNP') for _ in range(13))
    if y < H-150: bars(d, 50, y, 620, 70, rnd); d.text((60, y+76), ser, font=font('sans', 34), fill=fg); d.text((760, y+20), 'S/N', font=sm, fill=fg)
    return im
def persp(im, rnd, k):
    W, H = im.size; j = lambda: rnd.uniform(-k, k)
    src = [(0,0),(W,0),(W,H),(0,H)]; dst = [(j()*W, j()*H), (W+j()*W, j()*H), (W+j()*W, H+j()*H), (j()*W, H+j()*H)]
    import numpy as np
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src): A.append([x, y, 1, 0, 0, 0, -u*x, -u*y]); A.append([0, 0, 0, x, y, 1, -v*x, -v*y]); B += [u, v]
    co = np.linalg.solve(np.array(A, dtype=float), np.array(B, dtype=float))
    return im.transform((W, H), Image.PERSPECTIVE, co.tolist(), Image.BICUBIC, fillcolor=255)
def photo(pl, rnd, deg):
    # η ταμπέλα πάνω στο καπάκι της μονάδας, όπως τη βγάζει ένα κινητό
    PW, PH = (3000, 2250) if rnd.random() < .5 else (2250, 3000)
    base = rnd.choice([228, 236, 214, 200]); ph = Image.new('L', (PW, PH), base)
    sc = deg.get('scale', .8) * PW / pl.size[0]; p2 = pl.resize((int(pl.size[0]*sc), int(pl.size[1]*sc)), Image.LANCZOS)
    mask = Image.new('L', p2.size, 255)
    if deg.get('persp'): 
        big = Image.new('L', (p2.size[0]+200, p2.size[1]+200), base); big.paste(p2, (100, 100)); p2 = persp(big, rnd, deg['persp']); mask = Image.new('L', p2.size, 255)
    if deg.get('rot'): 
        a = deg['rot']; mask = mask.rotate(a, expand=True, resample=Image.BICUBIC); p2 = p2.rotate(a, expand=True, resample=Image.BICUBIC, fillcolor=base)
    x = rnd.randint(0, max(0, PW-p2.size[0])); y = rnd.randint(0, max(0, PH-p2.size[1])); ph.paste(p2, (x, y), mask)
    if deg.get('shade'):   # άνισος φωτισμός
        g = Image.linear_gradient('L').rotate(rnd.choice([0, 90, 180, 270])).resize((PW, PH)); g = g.point(lambda v: int(255 - deg['shade']*v)); ph = ImageChops.multiply(ph, g)
    if deg.get('glare'):   # γυάλισμα από φλας
        gl = Image.new('L', (PW, PH), 0); dd = ImageDraw.Draw(gl); cx, cy = x+p2.size[0]*rnd.uniform(.3,.7), y+p2.size[1]*rnd.uniform(.3,.7); r = PW*deg['glare']
        dd.ellipse([cx-r, cy-r, cx+r, cy+r], fill=200); gl = gl.resize((PW//8, PH//8)).filter(ImageFilter.GaussianBlur(r/16)).resize((PW, PH)); ph = ImageChops.screen(ph, gl)
    if deg.get('dark'): ph = ImageEnhance.Brightness(ph).enhance(deg['dark']); 
    if deg.get('contrast'): ph = ImageEnhance.Contrast(ph).enhance(deg['contrast'])
    if deg.get('blur'): ph = ph.filter(ImageFilter.GaussianBlur(deg['blur']))
    if deg.get('noise'):
        n = Image.effect_noise((PW//2, PH//2), deg['noise']).resize((PW, PH)); ph = ImageChops.add(ph, n, scale=1, offset=-128)
    if deg.get('turn'): ph = ph.rotate(deg['turn'], expand=True)
    return ph.convert('RGB')
DEG = [  # (όνομα συνθήκης, παράμετροι φωτογραφίας, στυλ ταμπέλας)
 ('clean', dict(scale=.85), {}), ('small', dict(scale=.42, rot=3), {}), ('tilt', dict(scale=.7, rot=9, persp=.03), {}), ('persp', dict(scale=.75, persp=.07, rot=-4), {'grid': 1}),
 ('blur', dict(scale=.7, blur=2.6, noise=8), {}), ('dark', dict(scale=.7, dark=.38, noise=14, rot=2), {}), ('glare', dict(scale=.75, glare=.13, rot=-3), {}),
 ('shade', dict(scale=.7, shade=.75, rot=4), {'grid': 1}), ('silver', dict(scale=.75, contrast=.6, rot=-2, noise=10), {'silver': 1}), ('inverted', dict(scale=.75, rot=2), {'inv': True}),
 ('nologo', dict(scale=.7, rot=-5), {'logo': False}), ('sideways', dict(scale=.8, turn=90), {}), ('hard', dict(scale=.5, rot=7, persp=.05, blur=1.6, shade=.5, noise=12), {'tf': 'narrow'}),
]
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 20261219; HARD = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
truth = []; rnd = random.Random(SEED)
for i, case in enumerate(CASES):
    for j in range(2):
        name, deg, style = DEG[(i*2+j*5+i//3+SEED) % len(DEG)]; deg = dict(deg)
        if HARD != 1.0:   # πιο δύσκολες φωτογραφίες: μικρότερη ταμπέλα, περισσότερο θόλωμα/θόρυβος/κλίση
            deg['scale'] = deg.get('scale', .8)/HARD; deg['blur'] = deg.get('blur', 0)*HARD + (HARD-1)*2; deg['noise'] = deg.get('noise', 0)*HARD + (HARD-1)*20
            if 'rot' in deg: deg['rot'] *= HARD
        st = dict(style); st.setdefault('lf', rnd.choice(['bi', 'bold', 'serifbi', 'dvb'])); st.setdefault('tf', rnd.choice(['sans', 'dv', 'narrow']))
        fn = '%02d_%s_%s.jpg' % (i, case[0].replace(' ', '').replace('&', ''), name)
        photo(plate(case, rnd, st), rnd, deg).save(os.path.join(OUT, fn), quality=rnd.choice([70, 82, 90]))
        truth.append({'file': fn, 'brand': case[0], 'model': case[1], 'oem': case[2], 'cond': name, 'logo': st.get('logo', True), 'mf': bool(case[4])})
json.dump(truth, open(os.path.join(OUT, 'truth.json'), 'w'), ensure_ascii=False, indent=0)
print(len(truth), 'plates ->', OUT)
