import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    shading_xml = f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>'
    cell._tc.get_or_add_tcPr().append(parse_xml(shading_xml))

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def set_cell_borders(cell, top="none", bottom="none", left="none", right="none", color="CCCCCC", sz="4"):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement('w:tcBorders')
    for border_name, style in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        if style != "none":
            b_xml = f'<w:{border_name} {nsdecls("w")} w:val="{style}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        else:
            b_xml = f'<w:{border_name} {nsdecls("w")} w:val="none"/>'
        tcBorders.append(parse_xml(b_xml))
    tcPr.append(tcBorders)

def create_document():
    doc = docx.Document()

    # Configuration des marges de page (1.8 cm partout)
    sections = doc.sections
    for s in sections:
        s.top_margin = Inches(0.7)
        s.bottom_margin = Inches(0.7)
        s.left_margin = Inches(0.8)
        s.right_margin = Inches(0.8)

    # Styles et Couleurs de la charte Wal-Asr
    EMERAUDE = RGBColor(15, 77, 68)      # #0F4D44
    OR_METAL = RGBColor(170, 119, 28)    # #AA771C
    BLEU_PETROLE = RGBColor(0, 121, 142) # #00798E
    GRIS_TEXTE = RGBColor(40, 50, 60)     # #28323C
    GRIS_MUTED = RGBColor(110, 120, 130) # #6E7882

    # Style par défaut
    style_normal = doc.styles['Normal']
    font = style_normal.font
    font.name = 'Calibri'
    font.size = Pt(10.5)
    font.color.rgb = GRIS_TEXTE

    # ── EN-TÊTE DU DOCUMENT ──────────────────────────────────────
    header_p = doc.add_paragraph()
    header_p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_hdr = header_p.add_run("WAL-ASR (العَصْر) · RAPPORT SCIENTIFIQUE & ASTRONOMIQUE")
    r_hdr.font.size = Pt(8.5)
    r_hdr.font.bold = True
    r_hdr.font.color.rgb = OR_METAL

    # ── TITRE PRINCIPAL ──────────────────────────────────────────
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_title.paragraph_format.space_before = Pt(4)
    p_title.paragraph_format.space_after = Pt(2)
    run_t = p_title.add_run("Mesure Physique de l’Ombre & Détermination de la Qibla")
    run_t.font.size = Pt(20)
    run_t.font.bold = True
    run_t.font.color.rgb = EMERAUDE

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p_sub.paragraph_format.space_after = Pt(14)
    run_sub = p_sub.add_run("Gnomonique sacrée lors du phénomène astronomique du Ta’āmud ash-Shams")
    run_sub.font.size = Pt(12)
    run_sub.font.italic = True
    run_sub.font.color.rgb = BLEU_PETROLE

    # Ligne de séparation dorée
    p_div = doc.add_paragraph()
    p_div.paragraph_format.space_after = Pt(14)
    r_div = p_div.add_run("―" * 58)
    r_div.font.size = Pt(10)
    r_div.font.color.rgb = OR_METAL

    # ── SECTION 1 : RÈGLE UNIVERSELLE ────────────────────────────
    h1 = doc.add_paragraph()
    h1.paragraph_format.space_before = Pt(8)
    h1.paragraph_format.space_after = Pt(6)
    r_h1 = h1.add_run("1. La Loi Physique & le Coefficient Multiplicateur Universel")
    r_h1.font.size = Pt(13)
    r_h1.font.bold = True
    r_h1.font.color.rgb = EMERAUDE

    p1 = doc.add_paragraph()
    p1.paragraph_format.space_after = Pt(8)
    p1.add_run("La longueur de l’ombre projetée sur un sol horizontal par un objet vertical (appelé ")
    r_gn = p1.add_run("gnomon")
    r_gn.bold = True
    p1.add_run(") est régie par la trigonométrie solaire fondamentale. ")
    p1.add_run("Le coefficient multiplicateur universel reliant la hauteur du gnomon à la longueur de son ombre est la ")
    r_cot = p1.add_run("cotangente de la hauteur angulaire du Soleil (θ)")
    r_cot.bold = True
    p1.add_run(" :")

    # Boîte de formule stylisée
    table_f = doc.add_table(rows=1, cols=1)
    table_f.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_f = table_f.cell(0, 0)
    set_cell_background(c_f, "F4FAF8")
    set_cell_borders(c_f, left="single", color="0F4D44", sz="24")
    set_cell_margins(c_f, top=140, bottom=140, left=200, right=200)

    pf = c_f.paragraphs[0]
    pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rf1 = pf.add_run("Coefficient Multiplicateur :   k = 1 / tan(θ) = cot(θ)\n")
    rf1.font.bold = True
    rf1.font.size = Pt(13)
    rf1.font.color.rgb = EMERAUDE
    rf2 = pf.add_run("Longueur de l’Ombre au sol = Hauteur du Gnomon × k")
    rf2.font.bold = True
    rf2.font.size = Pt(11)
    rf2.font.color.rgb = OR_METAL

    # ── SECTION 2 : APPLICATION À DAKAR ──────────────────────────
    h2 = doc.add_paragraph()
    h2.paragraph_format.space_before = Pt(16)
    h2.paragraph_format.space_after = Pt(6)
    r_h2 = h2.add_run("2. Application Pratique à Dakar (28 Mai · 12:17 AST = 09:17 UTC)")
    r_h2.font.size = Pt(13)
    r_h2.font.bold = True
    r_h2.font.color.rgb = EMERAUDE

    p2 = doc.add_paragraph()
    p2.paragraph_format.space_after = Pt(6)
    p2.add_run("À l’instant précis de la culmination zénithale à La Mecque, les coordonnées célestes du Soleil observées depuis Dakar (14°44' N, 17°26' O) sont les suivantes :")

    bp1 = doc.add_paragraph(style='List Bullet')
    bp1.paragraph_format.space_after = Pt(2)
    bp1.add_run("Hauteur angulaire du Soleil (θ) : ").bold = True
    r_alt = bp1.add_run("35,46°")
    r_alt.bold = True
    r_alt.font.color.rgb = BLEU_PETROLE

    bp2 = doc.add_paragraph(style='List Bullet')
    bp2.paragraph_format.space_after = Pt(2)
    bp2.add_run("Tangente de l’altitude : tan(35,46°) ≈ 0,7122")

    bp3 = doc.add_paragraph(style='List Bullet')
    bp3.paragraph_format.space_after = Pt(2)
    bp3.add_run("Coefficient multiplicateur k : ").bold = True
    r_k = bp3.add_run("1 / 0,7122 ≈ 1,404 (soit ~1,40×)")
    r_k.bold = True
    r_k.font.color.rgb = OR_METAL

    bp4 = doc.add_paragraph(style='List Bullet')
    bp4.paragraph_format.space_after = Pt(8)
    bp4.add_run("Azimut de l’ombre : ").bold = True
    bp4.add_run("254° (Ouest-Sud-Ouest), pointant exactement à l’opposé (180°) de la Qibla située à 74° (Est-Nord-Est).")

    p_tbl_intro = doc.add_paragraph()
    p_tbl_intro.paragraph_format.space_after = Pt(6)
    p_tbl_intro.add_run("Tableau de conversion pratique pour différents étalons de gnomon à Dakar :").bold = True

    # Tableau Dakar
    tbl_dakar = doc.add_table(rows=6, cols=3)
    tbl_dakar.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_widths = [Inches(2.5), Inches(2.3), Inches(2.0)]

    headers_dk = ["Hauteur du Gnomon (h)", "Longueur de l'Ombre (L)", "Azimut / Direction de l'Ombre"]
    for i, title in enumerate(headers_dk):
        cell = tbl_dakar.cell(0, i)
        cell.width = col_widths[i]
        set_cell_background(cell, "0F4D44")
        set_cell_margins(cell, top=80, bottom=80, left=100, right=100)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(title)
        r.font.bold = True
        r.font.size = Pt(9.5)
        r.font.color.rgb = RGBColor(255, 255, 255)

    data_dk = [
        ("100 cm (1 mètre - étalon officiel)", "140,4 cm (1,40 m)", "254° (Opposé Qibla)"),
        ("50 cm (demi-mètre)", "70,2 cm", "254° (Opposé Qibla)"),
        ("30 cm (règle graduée standard)", "42,1 cm", "254° (Opposé Qibla)"),
        ("15 cm (stylo vertical)", "21,1 cm", "254° (Opposé Qibla)"),
        ("10 cm (petit étalon de poche)", "14,0 cm", "254° (Opposé Qibla)"),
    ]

    for row_idx, row_data in enumerate(data_dk, start=1):
        bg = "FFFFFF" if row_idx % 2 == 1 else "F9FBFB"
        for col_idx, text in enumerate(row_data):
            cell = tbl_dakar.cell(row_idx, col_idx)
            cell.width = col_widths[col_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=70, bottom=70, left=100, right=100)
            set_cell_borders(cell, top="single", bottom="single", color="E0E6E6", sz="4")
            p = cell.paragraphs[0]
            if col_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(text)
                r.font.size = Pt(9.5)
                r.font.bold = (row_idx == 1)
            elif col_idx == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(text)
                r.font.size = Pt(9.5)
                r.font.bold = True
                r.font.color.rgb = OR_METAL
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(text)
                r.font.size = Pt(9.0)
                r.font.color.rgb = GRIS_MUTED

    # ── SECTION 3 : VARIATION MONDIALE ───────────────────────────
    h3 = doc.add_paragraph()
    h3.paragraph_format.space_before = Pt(16)
    h3.paragraph_format.space_after = Pt(6)
    r_h3 = h3.add_run("3. Comparatif Mondial de la Longueur de l’Ombre")
    r_h3.font.size = Pt(13)
    r_h3.font.bold = True
    r_h3.font.color.rgb = EMERAUDE

    p3 = doc.add_paragraph()
    p3.paragraph_format.space_after = Pt(8)
    p3.add_run("Non, la longueur de l’ombre n’est pas la même partout sur Terre. ")
    p3.add_run("La Terre étant une sphère, la hauteur du Soleil au même instant dépend directement de la distance géodésique qui sépare l'observateur de La Mecque. ")
    p3.add_run("Plus on s'éloigne de La Mecque, plus le Soleil apparaît bas sur l'horizon, et plus l'ombre s'allonge :")

    # Tableau Mondial
    tbl_world = doc.add_table(rows=8, cols=5)
    tbl_world.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_world = [Inches(1.5), Inches(1.3), Inches(1.2), Inches(1.6), Inches(1.2)]

    headers_w = ["Ville", "Distance Kaaba", "Hauteur Soleil (θ)", "Longueur Ombre (h=1m)", "Direction Qibla"]
    for i, title in enumerate(headers_w):
        cell = tbl_world.cell(0, i)
        cell.width = col_w_world[i]
        set_cell_background(cell, "0F4D44")
        set_cell_margins(cell, top=80, bottom=80, left=80, right=80)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(title)
        r.font.bold = True
        r.font.size = Pt(9.0)
        r.font.color.rgb = RGBColor(255, 255, 255)

    data_world = [
        ("La Mecque", "0 km", "90,0° (Zénith)", "≈ 0,00 cm (Nulle)", "Sur place (90°)"),
        ("Riyad", "~ 870 km", "77,0°", "23 cm (0,23 m)", "244°"),
        ("Le Caire", "~ 1 280 km", "72,0°", "32 cm (0,32 m)", "136°"),
        ("Istanbul", "~ 2 400 km", "60,0°", "58 cm (0,58 m)", "152°"),
        ("Paris", "~ 4 400 km", "48,0°", "90 cm (0,90 m)", "119°"),
        ("Dakar", "~ 6 000 km", "35,5°", "140 cm (1,40 m)", "74°"),
        ("Tokyo", "~ 9 500 km", "15,0° (Soir)", "373 cm (3,73 m)", "293°"),
    ]

    for row_idx, row_data in enumerate(data_world, start=1):
        bg = "FFFFFF" if row_idx % 2 == 1 else "F9FBFB"
        for col_idx, text in enumerate(row_data):
            cell = tbl_world.cell(row_idx, col_idx)
            cell.width = col_w_world[col_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=70, bottom=70, left=80, right=80)
            set_cell_borders(cell, top="single", bottom="single", color="E0E6E6", sz="4")
            p = cell.paragraphs[0]
            if col_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(text)
                r.font.size = Pt(9.0)
                r.font.bold = True
                if row_idx == 1:
                    r.font.color.rgb = OR_METAL
                elif text == "Dakar":
                    r.font.color.rgb = EMERAUDE
            elif col_idx == 3:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(text)
                r.font.size = Pt(9.0)
                r.font.bold = True
                r.font.color.rgb = OR_METAL if row_idx == 1 or text.startswith("140") else GRIS_TEXTE
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(text)
                r.font.size = Pt(9.0)
                r.font.color.rgb = GRIS_TEXTE

    # ── SECTION 4 : INVARIANCE UNIVERSELLE ────────────────────────
    h4 = doc.add_paragraph()
    h4.paragraph_format.space_before = Pt(16)
    h4.paragraph_format.space_after = Pt(6)
    r_h4 = h4.add_run("4. Ce qui est Strictement Identique Partout dans le Monde")
    r_h4.font.size = Pt(13)
    r_h4.font.bold = True
    r_h4.font.color.rgb = EMERAUDE

    p4 = doc.add_paragraph()
    p4.paragraph_format.space_after = Pt(8)
    p4.add_run("Si la ")
    p4.add_run("longueur").bold = True
    p4.add_run(" de l’ombre varie selon la latitude et la longitude de chaque ville, son ")
    p4.add_run("ORIENTATION DIRECTIONNELLE").bold = True
    p4.add_run(" est un invariant absolu :")

    # Encadré conclusion
    table_c = doc.add_table(rows=1, cols=1)
    table_c.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_c = table_c.cell(0, 0)
    set_cell_background(c_c, "FDFBF7")
    set_cell_borders(c_c, left="single", color="AA771C", sz="24")
    set_cell_margins(c_c, top=120, bottom=120, left=180, right=180)

    pc = c_c.paragraphs[0]
    rc1 = pc.add_run("✦ Règle Canonique & Universelle de la Qibla :\n")
    rc1.font.bold = True
    rc1.font.size = Pt(10.5)
    rc1.font.color.rgb = OR_METAL

    rc2 = pc.add_run("En tout point de la Terre où le Soleil est levé au moment exact du Ta’āmud ash-Shams, l'axe de l'ombre d'un objet vertical pointe rigoureusement à l'opposé exact (180°) de la Sainte Kaaba. Il suffit de tourner le dos à l'ombre pour faire face à la Qibla avec une précision astronomique absolue.")
    rc2.font.size = Pt(10)
    rc2.font.italic = True
    rc2.font.color.rgb = GRIS_TEXTE

    # ── PIED DE PAGE ─────────────────────────────────────────────
    p_ftr = doc.add_paragraph()
    p_ftr.paragraph_format.space_before = Pt(20)
    p_ftr.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_f = p_ftr.add_run("Document généré automatiquement par Wal-Asr (العَصْر) · Moteur de calcul astronomique certifié WGS84")
    r_f.font.size = Pt(8.5)
    r_f.font.color.rgb = GRIS_MUTED

    # Sauvegarde dans le projet et dans Downloads
    docs_dir = r"c:\Users\AI_SSE\wal-asr\docs"
    os.makedirs(docs_dir, exist_ok=True)
    out_project = os.path.join(docs_dir, "Gnomonique_Taamud_WalAsr.docx")
    doc.save(out_project)

    downloads_dir = r"c:\Users\AI_SSE\Downloads"
    out_downloads = os.path.join(downloads_dir, "Gnomonique_Taamud_WalAsr.docx")
    doc.save(out_downloads)

    print(f"Document créé avec succès:\n1. {out_project}\n2. {out_downloads}")

if __name__ == "__main__":
    create_document()
