# Φτιάχνει τα δοκιμαστικά αρχεία της εισαγωγής (φανταστικοί πελάτες).  python3 gen.py <φάκελος>
import sys, os, datetime as dt, random, zipfile
from openpyxl import Workbook
out = sys.argv[1]; os.makedirs(out, exist_ok=True); P = lambda n: os.path.join(out, n)
# 1. Τυπικό, με τίτλο από πάνω, χωριστό επώνυμο/όνομα, δύο τηλέφωνα, ημερομηνίες, κρυφό φύλλο, δεύτερο φύλλο
wb = Workbook(); ws = wb.active; ws.title = "Πελάτες"
ws.append(["ΠΕΛΑΤΟΛΟΓΙΟ 2026"]); ws.append([])
ws.append(["Α/Α","Επώνυμο","Όνομα","Κινητό","Σταθερό","Διεύθυνση","Πόλη","Μάρκα","Μοντέλο","Σειριακός αριθμός","Τελευταίο service","Επόμενο service","ΑΦΜ","Παρατηρήσεις"])
rows = [
 [1,"Παπαδόπουλος","Γιώργος",6912345678,2752012345,"Σιδηράς Μεραρχίας 10","Ναύπλιο","Daikin","FTXM35R","J012345",dt.datetime(2026,5,14),dt.datetime(2027,5,14),"012345678","Σκύλος στην αυλή\nκουδούνι 2"],
 [2,"Γεωργίου","Μαρία","694 123 4567 / 2752099999",None,"Άργους 5","Τολό","Midea","MSAG-12","", "03/11/2025",None,None,None],
 [3,"Παπαδόπουλος","Γιώργος",6912345678,2752012345,"Σιδηράς Μεραρχίας 10","Ναύπλιο","LG","S12EQ","LG777",None,None,None,None],
 [4,"Παπαδόπουλος","Γιώργος",6912345678,2752012345,"Σιδηράς Μεραρχίας 10","Ναύπλιο","LG","S12EQ","LG777",None,None,None,None],
 [5,None,None,None,None,None,None,"Gree",None,None,None,None,None,None],
 [6,'<img src=x onerror="window.__x=1">',"\"><script>window.__x=1</script>",6900000001,None,"' onmouseover='window.__x=1","<b>x</b>","<svg onload=window.__x=1>","m",None,None,None,None,"<img src=x onerror=window.__x=1>"]]
for r in rows: ws.append(r)
for r in range(4, 10): ws.cell(r, 11).number_format = "dd/mm/yyyy"; ws.cell(r, 12).number_format = "d mmm yyyy"
h = wb.create_sheet("Κρυφό"); h.sheet_state = "hidden"
for i in range(50): h.append(["Όνομα", "κρυφό"])
w2 = wb.create_sheet("Τιμές"); w2.append(["Εργασία","Ποσό"]); w2.append(["Service", 45.5])
wb.save(P("typiko.xlsx"))
# 2. Χωρίς τίτλους
wb = Workbook(); ws = wb.active
for n, t in [("Νίκος Αλεξίου",6971111111),("Ελένη Βλάχου",6972222222),("Ταβέρνα Ο Μήτσος",2752033333)]: ws.append([n, t, "Ναύπλιο"])
wb.save(P("xoris-titlous.xlsx"))
# 3-5. CSV: παλιό ελληνικό Excel (1253 με ;), Google Contacts (utf-8 με ,), «Κείμενο Unicode» (utf-16 με tab)
open(P("palio.csv"),"wb").write('Πελάτης;Τηλέφωνο;Περιοχή;Σημειώσεις\r\nΆννα Ράπτη;6973333333;Λυγουριό;"έχει ""παλιό"" R22; θέλει αλλαγή"\r\n'.encode("cp1253"))
open(P("google.csv"),"wb").write('First Name,Last Name,Phonetic First Name,E-mail 1 - Label,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value,Address 1 - Formatted,Address 1 - Street,Address 1 - City\nΚώστας,Ρήγας,,Work,k@example.gr,Mobile,+30 697 444 4444,"Οδός 1\nΆργος",Οδός 1,Άργος\n'.encode("utf-8-sig"))
open(P("unicode.txt"),"wb").write('Ονοματεπώνυμο\tΤηλ.\nΠέτρος Δήμου\t6975555555\n'.encode("utf-16"))
# 6. HTML που σώζεται ως .xls από προγράμματα τιμολόγησης
open(P("html.xls"),"wb").write('<html><script>window.__x=1</script><table><tr><th>Επωνυμία</th><th>Τηλέφωνο</th></tr><tr><td>Ξενοδοχείο Άλφα<img src=x onerror="window.__x=1"></td><td>2752044444</td></tr></table></html>'.encode())
# 7. Μεγάλο
random.seed(1); wb = Workbook(); ws = wb.active; ws.append(["Πελάτης","Τηλέφωνο","Διεύθυνση","Μάρκα"])
for i in range(5200): ws.append([f"Πελάτης {i}", 6900000000+i, f"Οδός {i}", random.choice(["Daikin","LG","Midea"])])
wb.save(P("megalo.xlsx"))
# 8. Λάθος αρχεία
open(P("palio.xls"),"wb").write(bytes.fromhex("d0cf11e0a1b11ae1")+b"\0"*600); open(P("eikona.pdf"),"wb").write(b"%PDF-1.4 x")
open(P("adeio.csv"),"wb").write(b"\n\n"); open(P("xalasmeno.xlsx"),"wb").write(open(P("typiko.xlsx"),"rb").read()[:3000])
b = bytearray(open(P("typiko.xlsx"),"rb").read()); o = zipfile.ZipFile(P("typiko.xlsx")).getinfo("xl/worksheets/sheet1.xml").header_offset + 80
b[o:o+300] = random.Random(3).randbytes(300); open(P("xalasmeno2.xlsx"),"wb").write(b)
z = zipfile.ZipFile(P("word.xlsx"),"w"); z.writestr("word/document.xml","<a/>"); z.close()
z = zipfile.ZipFile(P("vomva.xlsx"),"w",zipfile.ZIP_DEFLATED); z.writestr("xl/workbook.xml", b" "*200_000_000); z.close()
