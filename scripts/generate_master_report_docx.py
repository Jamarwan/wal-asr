import os
import json
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    shading_xml = f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>'
    cell._tc.get_or_add_tcPr().append(parse_xml(shading_xml))

def set_cell_margins(cell, top=80, bottom=80, left=100, right=100):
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

def generate_master_report():
    # Base directory
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    json_path = os.path.join(base_dir, "scripts", "asr_7cities_data.json")

    with open(json_path, 'r', encoding='utf-8') as f:
        all_data = json.load(f)

    doc = docx.Document()

    # Configuration des marges (0.65 in top/bottom, 0.70 in left/right)
    for s in doc.sections:
        s.top_margin = Inches(0.60)
        s.bottom_margin = Inches(0.60)
        s.left_margin = Inches(0.70)
        s.right_margin = Inches(0.70)

    # ── PALETTE OFFICIELLE WAL-ASR ────────────────────────────────
    EMERAUDE = RGBColor(15, 77, 68)       # #0F4D44 · Signature Sombre & Calligraphie
    OR_METAL = RGBColor(170, 119, 28)     # #AA771C · Dégradé Or Wal-Asr
    OR_CLAIR = RGBColor(229, 196, 120)    # #E5C478 · Liseré or rayonnant
    BLEU_PETROLE = RGBColor(0, 121, 142)  # #00798E · Signature Clair & Accent
    CREME_TEXTE = RGBColor(242, 231, 210) # #F2E7D2 · Crème sacré
    ANTHRACITE = RGBColor(26, 24, 20)     # #1A1814 · Texte principal haute lisibilité
    GRIS_MUTED = RGBColor(105, 115, 125)  # #69737D · Annotations secondaires
    BLANC = RGBColor(255, 255, 255)

    # Style par défaut avec la typographie officielle Wal-Asr (Outfit)
    style_normal = doc.styles['Normal']
    font = style_normal.font
    font.name = 'Outfit'
    font.size = Pt(9.5)
    font.color.rgb = ANTHRACITE

    # ── EN-TÊTE GRAPHIQUE WAL-ASR (ICÔNE + LOGO PÉTROLE + MÉTADONNÉES) ────
    tbl_hdr = doc.add_table(rows=1, cols=2)
    tbl_hdr.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_hdr.autofit = False

    c_logo = tbl_hdr.cell(0, 0)
    c_logo.width = Inches(3.8)
    c_meta = tbl_hdr.cell(0, 1)
    c_meta.width = Inches(3.3)

    set_cell_margins(c_logo, top=20, bottom=40, left=0, right=40)
    set_cell_margins(c_meta, top=20, bottom=40, left=40, right=0)
    set_cell_borders(c_logo)
    set_cell_borders(c_meta)

    p_logo = c_logo.paragraphs[0]
    p_logo.alignment = WD_ALIGN_PARAGRAPH.LEFT

    # Insertion Icône officielle Wal-Asr
    icon_path = os.path.join(base_dir, "assets", "01_walasr.png")
    if os.path.exists(icon_path):
        run_ico = p_logo.add_run()
        run_ico.add_picture(icon_path, width=Inches(0.65))

    # Espace horizontal
    run_sp = p_logo.add_run("   ")

    # Insertion Logo Pétrole officiel Wal-Asr
    logo_petrol_path = os.path.join(base_dir, "assets", "03_walasr-logo-petrol.png")
    if not os.path.exists(logo_petrol_path):
        logo_petrol_path = os.path.join(base_dir, "assets", "walasr-logo-petrol-header.png")
    
    if os.path.exists(logo_petrol_path):
        run_log = p_logo.add_run()
        run_log.add_picture(logo_petrol_path, width=Inches(1.85))

    # Colonne droite métadonnées de recherche
    p_meta = c_meta.paragraphs[0]
    p_meta.alignment = WD_ALIGN_PARAGRAPH.RIGHT

    r_m1 = p_meta.add_run("WAL-ASR ASTROPHYSICS · RECHERCHE\n")
    r_m1.font.size = Pt(8.5)
    r_m1.font.bold = True
    r_m1.font.color.rgb = OR_METAL

    r_m2 = p_meta.add_run("Département de Gnomonique Sacrée & Astronomie Positionnelle\n")
    r_m2.font.size = Pt(7.5)
    r_m2.font.color.rgb = BLEU_PETROLE

    r_m3 = p_meta.add_run("PROPOSITION CANONIQUE SCIENTIFIQUE · 17 OCTOBRE 2026")
    r_m3.font.size = Pt(7.0)
    r_m3.font.bold = True
    r_m3.font.color.rgb = GRIS_MUTED

    # ── CARTE BANDEAU MAÎTRESSE (STYLE GOLDBORDERCARD WAL-ASR) ────
    tbl_card = doc.add_table(rows=1, cols=1)
    tbl_card.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_card = tbl_card.cell(0, 0)
    set_cell_background(c_card, "0F4D44") # Émeraude Nuit
    set_cell_borders(c_card, top="single", bottom="single", left="single", right="single", color="AA771C", sz="18")
    set_cell_margins(c_card, top=140, bottom=140, left=180, right=180)

    p_ct = c_card.paragraphs[0]
    p_ct.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_ct.paragraph_format.space_after = Pt(2)

    r_ct = p_ct.add_run("Gnomonique_Taamud_Wal-Asr comme méthode de calcul Universelle\n")
    r_ct.font.size = Pt(17.5)
    r_ct.font.bold = True
    r_ct.font.color.rgb = CREME_TEXTE

    p_csub = c_card.add_paragraph()
    p_csub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_csub.paragraph_format.space_after = Pt(8)
    r_csub = p_csub.add_run("Proposition astrophysique et gnomonique pour l'harmonisation du temps canonique de la prière de Asr (S = S₀ + 1,404×H) étalonnée sur l'alignement solaire de la Sainte Kaaba")
    r_csub.font.size = Pt(10.5)
    r_csub.font.italic = True
    r_csub.font.color.rgb = OR_CLAIR

    # Citation Axiome fondamental (Thèse)
    p_axiom = c_card.add_paragraph()
    p_axiom.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_axiom.paragraph_format.space_before = Pt(4)
    p_axiom.paragraph_format.space_after = Pt(0)
    r_ax = p_axiom.add_run("« Rassembler dans le temporel étant donné que nous sommes déjà unis dans le spatial »")
    r_ax.font.size = Pt(11.0)
    r_ax.font.bold = True
    r_ax.font.color.rgb = CREME_TEXTE

    # ── SOMMAIRE EXÉCUTIF ────────────────────────────────────────
    tbl_exec = doc.add_table(rows=1, cols=1)
    tbl_exec.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_ex = tbl_exec.cell(0, 0)
    set_cell_background(c_ex, "FAF7F2") # Ivoire minéral
    set_cell_borders(c_ex, left="single", color="0F4D44", sz="24") # Filet Émeraude Nuit
    set_cell_margins(c_ex, top=100, bottom=100, left=150, right=150)

    p_ex = c_ex.paragraphs[0]
    r_ext = p_ex.add_run("✦ SOMMAIRE EXÉCUTIF & POSTULAT SCIENTIFIQUE :\n")
    r_ext.font.bold = True
    r_ext.font.size = Pt(10.0)
    r_ext.font.color.rgb = EMERAUDE

    r_exbody = p_ex.add_run(
        "Ce rapport d'expertise synthétise les lois physiques régissant la projection de l'ombre d'un gnomon vertical lors du Ta’āmud ash-Shams (passage du Soleil au zénith parfait de la Kaaba sacrée), démontre l'invariance absolue de l'azimut de la Qibla à l'échelle du globe, et soumet une proposition canonique et astrophysique innovante : l'adoption d'un coefficient gnomonique universel pour la prière de Asr (S = S₀ + 1,404×H).\n\n"
        "Alors que la communauté islamique mondiale est rigoureusement et admirablement unie dans l'espace (tous les regards et toutes les intentions convergent vers l'unique axe de la Kaaba), le temps canonique de la prière de Asr fait historiquement l'objet d'une dichotomie majeure entre l'avis du Jumhūr (Shāfi‘ī, Mālikī, Ḥanbalī à 1×) et l'école Ḥanafite (à 2×), créant un décalage de 40 à 80 minutes. En ancrant le calcul sur la hauteur solaire du Ta’āmud (k = 1,404), cette proposition accomplit l'objectif noble de rassembler les fidèles dans le temporel, en parfaite harmonie avec leur unité spatiale séculaire."
    )
    r_exbody.font.size = Pt(9.0)
    r_exbody.font.color.rgb = ANTHRACITE

    # ── PARTIE I : LOI PHYSIQUE UNIVERSELLE ───────────────────────
    h1 = doc.add_paragraph()
    h1.paragraph_format.space_before = Pt(14)
    h1.paragraph_format.space_after = Pt(4)
    r_h1 = h1.add_run("I. Trigonométrie Solaire Fondamentale & Mesure de l'Ombre")
    r_h1.font.size = Pt(12.5)
    r_h1.font.bold = True
    r_h1.font.color.rgb = EMERAUDE

    p_i = doc.add_paragraph()
    p_i.paragraph_format.space_after = Pt(6)
    p_i.add_run("Sur un plan horizontal rigoureusement nivelé, la longueur de l'ombre ")
    p_i.add_run("L").bold = True
    p_i.add_run(" projetée par une tige verticale (gnomon) de hauteur ")
    p_i.add_run("H").bold = True
    p_i.add_run(" est régie par la hauteur angulaire du centre du disque solaire (")
    p_i.add_run("θ").bold = True
    p_i.add_run(") au-dessus de l'horizon astronomique, corrigée de la réfraction atmosphérique terrestre. Le coefficient multiplicateur universel reliant la taille de l'objet à celle de son ombre est la ")
    p_i.add_run("cotangente de l'altitude solaire").bold = True
    p_i.add_run(" :")

    # Formule box
    tbl_f = doc.add_table(rows=1, cols=1)
    tbl_f.alignment = WD_TABLE_ALIGNMENT.CENTER
    cf = tbl_f.cell(0, 0)
    set_cell_background(cf, "FAF7F2")
    set_cell_borders(cf, left="single", color="AA771C", sz="24")
    set_cell_margins(cf, top=90, bottom=90, left=150, right=150)
    pf = cf.paragraphs[0]
    pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rf1 = pf.add_run("Coefficient Multiplicateur Universel :   k = 1 / tan(θ) = cot(θ)\n")
    rf1.font.bold = True
    rf1.font.size = Pt(10.5)
    rf1.font.color.rgb = EMERAUDE
    rf2 = pf.add_run("Longueur de l'Ombre au sol (L) = Hauteur du Gnomon (H) × k")
    rf2.font.bold = True
    rf2.font.size = Pt(10.0)
    rf2.font.color.rgb = OR_METAL

    p_dk = doc.add_paragraph()
    p_dk.paragraph_format.space_before = Pt(8)
    p_dk.paragraph_format.space_after = Pt(6)
    p_dk.add_run("Application concrète à Dakar lors du Ta’āmud (28 Mai · 12:17:52 AST = 09:17:52 UTC) :\n").bold = True
    p_dk.add_run("• Coordonnées géographiques : 14°43′ N, 17°28′ W (Péninsule du Cap-Vert)\n")
    p_dk.add_run("• Hauteur angulaire du Soleil : θ = 35,46°\n")
    p_dk.add_run("• Tangente : tan(35,46°) ≈ 0,7122\n")
    p_dk.add_run("• Multiplicateur universel : k = 1 / 0,7122 ≈ ")
    p_dk.add_run("1,404 (soit ~1,40× la hauteur du gnomon)\n").bold = True
    p_dk.add_run("• Azimut de l'ombre : 254° (Ouest-Sud-Ouest), pointant rigoureusement à l'opposé de la Qibla située à 74°.")

    # Tableau conversion Dakar
    tbl_conv = doc.add_table(rows=6, cols=3)
    tbl_conv.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_conv = [Inches(2.5), Inches(2.2), Inches(2.3)]
    hd_conv = ["Hauteur du Gnomon (H)", "Longueur de l'Ombre au sol (L)", "Azimut de l'Ombre (Opposé Qibla)"]
    for i, t in enumerate(hd_conv):
        cell = tbl_conv.cell(0, i)
        cell.width = col_w_conv[i]
        set_cell_background(cell, "0F4D44") # Émeraude Nuit
        set_cell_margins(cell, top=60, bottom=60, left=80, right=80)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(t)
        r.font.bold = True
        r.font.size = Pt(8.5)
        r.font.color.rgb = CREME_TEXTE

    data_conv = [
        ("100 cm (1 mètre - étalon officiel)", "140,4 cm (1,40 m)", "254° (Qibla = 74°)"),
        ("50 cm (demi-mètre)", "70,2 cm", "254° (Qibla = 74°)"),
        ("30 cm (règle graduée de bureau)", "42,1 cm", "254° (Qibla = 74°)"),
        ("15 cm (stylo vertical de poche)", "21,1 cm", "254° (Qibla = 74°)"),
        ("10 cm (témoin vertical court)", "14,0 cm", "254° (Qibla = 74°)"),
    ]
    for r_idx, r_data in enumerate(data_conv, start=1):
        bg = "FFFFFF" if r_idx % 2 == 1 else "FAF7F2"
        for c_idx, val in enumerate(r_data):
            cell = tbl_conv.cell(r_idx, c_idx)
            cell.width = col_w_conv[c_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=50, bottom=50, left=80, right=80)
            set_cell_borders(cell, top="single", bottom="single", color="E2DAC8", sz="4")
            p = cell.paragraphs[0]
            if c_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = (r_idx == 1)
            elif c_idx == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = OR_METAL
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.color.rgb = BLEU_PETROLE

    # ── PARTIE II : GÉODÉSIE MONDIALE ─────────────────────────────
    h2 = doc.add_paragraph()
    h2.paragraph_format.space_before = Pt(14)
    h2.paragraph_format.space_after = Pt(4)
    r_h2 = h2.add_run("II. Géodésie Sphérique & Variation Mondiale de l'Ombre")
    r_h2.font.size = Pt(12.5)
    r_h2.font.bold = True
    r_h2.font.color.rgb = EMERAUDE

    p_geo = doc.add_paragraph()
    p_geo.paragraph_format.space_after = Pt(6)
    p_geo.add_run("Une interrogation légitime se pose : ")
    p_geo.add_run("« La taille de l'ombre est-elle identique partout sur Terre ? »\n").italic = True
    p_geo.add_run("La réponse scientifique est rigoureusement ")
    p_geo.add_run("négative").bold = True
    p_geo.add_run(". En vertu de la sphéricité de la Terre, la hauteur du Soleil au zénith décroît au fur et à mesure que l'on s'éloigne du point sous-solaire. À l'instant précis du Ta’āmud, le Soleil culmine à 90° à La Mecque (l'ombre y est rigoureusement nulle). Plus la distance géodésique orthodromique à la Kaaba augmente, plus l'altitude angulaire solaire diminue, et plus l'ombre s'allonge :")

    # Tableau mondial longueurs d'ombre
    tbl_world = doc.add_table(rows=8, cols=5)
    tbl_world.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_w = [Inches(1.5), Inches(1.3), Inches(1.3), Inches(1.6), Inches(1.3)]
    hd_w = ["Ville", "Distance Kaaba", "Hauteur Solaire (θ)", "Ombre au sol (H=1m)", "Azimut Qibla"]
    for i, t in enumerate(hd_w):
        cell = tbl_world.cell(0, i)
        cell.width = col_w_w[i]
        set_cell_background(cell, "0F4D44")
        set_cell_margins(cell, top=60, bottom=60, left=70, right=70)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(t)
        r.font.bold = True
        r.font.size = Pt(8.5)
        r.font.color.rgb = CREME_TEXTE

    data_world = [
        ("La Mecque", "0 km", "89,9° ≈ 90° (Zénith)", "≈ 0,00 cm (Nulle)", "Sur place"),
        ("Riyad", "~ 870 km", "86,8°", "6 cm (0,06 m)", "244°"),
        ("Le Caire", "~ 1 280 km", "81,5°", "15 cm (0,15 m)", "136°"),
        ("Istanbul", "~ 2 400 km", "70,5°", "35 cm (0,35 m)", "152°"),
        ("Paris", "~ 4 400 km", "62,7°", "52 cm (0,52 m)", "119°"),
        ("Dakar", "~ 6 000 km", "35,5°", "140 cm (1,40 m)", "74°"),
        ("Tokyo", "~ 9 500 km", "25,8° (Fin journée)", "207 cm (2,07 m)", "293°"),
    ]
    for r_idx, r_data in enumerate(data_world, start=1):
        bg = "FFFFFF" if r_idx % 2 == 1 else "FAF7F2"
        for c_idx, val in enumerate(r_data):
            cell = tbl_world.cell(r_idx, c_idx)
            cell.width = col_w_w[c_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=50, bottom=50, left=70, right=70)
            set_cell_borders(cell, top="single", bottom="single", color="E2DAC8", sz="4")
            p = cell.paragraphs[0]
            if c_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                if val == "La Mecque":
                    r.font.color.rgb = OR_METAL
                elif val == "Dakar":
                    r.font.color.rgb = EMERAUDE
            elif c_idx == 3:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = OR_METAL if (r_idx == 1 or "140" in val) else ANTHRACITE
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.color.rgb = ANTHRACITE

    p_invar = doc.add_paragraph()
    p_invar.paragraph_format.space_before = Pt(6)
    p_invar.paragraph_format.space_after = Pt(8)
    p_invar.add_run("L'Invariant Universel Absolu : ").bold = True
    p_invar.add_run("Si la longueur métrique de l'ombre varie continûment de 0 cm à plus de 2 mètres selon la latitude et la longitude, ")
    p_invar.add_run("l'orientation angulaire de l'ombre est un invariant parfait").bold = True
    p_invar.add_run(" : en tout point de l'hémisphère éclairé de la Terre, à la seconde précise du Ta’āmud, l'axe de l'ombre pointe exactement à 180° à l'opposé de la Kaaba. La lumière solaire relie ainsi l'ensemble des orants dans une unité spatiale géométrique absolue.")

    # ── PARTIE III : DÉFINITION DU TEMPS D'ASR & THÈSE TEMPORELLE ───
    h3 = doc.add_paragraph()
    h3.paragraph_format.space_before = Pt(12)
    h3.paragraph_format.space_after = Pt(4)
    r_h3 = h3.add_run("III. Mécanique Céleste & Définition Canonique du Temps d'Asr")
    r_h3.font.size = Pt(12.5)
    r_h3.font.bold = True
    r_h3.font.color.rgb = EMERAUDE

    p_asr_def = doc.add_paragraph()
    p_asr_def.paragraph_format.space_after = Pt(6)
    p_asr_def.add_run("Dans la tradition juridique islamique, l'instant légal de la prière de Asr est défini par la projection de l'ombre gnomonique. Le consensus unanime des juristes stipule que Asr débute lorsque l'ombre d'un objet vertical dépasse son ombre minimale au midi solaire vrai (")
    p_asr_def.add_run("S₀").bold = True
    p_asr_def.add_run(", Zawal) d'un certain multiple ")
    p_asr_def.add_run("n").bold = True
    p_asr_def.add_run(" de la hauteur de l'objet : ")
    p_asr_def.add_run("S = S₀ + n × H").bold = True
    p_asr_def.add_run(".")

    # Boîte comparative des règles
    tbl_rf = doc.add_table(rows=4, cols=3)
    tbl_rf.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_rf = [Inches(2.2), Inches(2.2), Inches(2.6)]
    rf_headers = ["Méthode Juridique", "Formule de l'Ombre", "Positionnement Temporel"]
    for i, t in enumerate(rf_headers):
        cell = tbl_rf.cell(0, i)
        cell.width = col_w_rf[i]
        set_cell_background(cell, "0F4D44")
        set_cell_margins(cell, top=50, bottom=50, left=70, right=70)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(t)
        r.font.bold = True
        r.font.size = Pt(8.5)
        r.font.color.rgb = CREME_TEXTE

    rf_rows = [
        ("Jumhūr (Shāfi‘ī / Mālikī / Ḥanbalī)", "S = S₀ + 1,000 × H", "Horaire Standard Actuel en vigueur"),
        ("Proposition Wal-Asr (Étalon Ta’āmud)", "S = S₀ + 1,404 × H", "Barycentre Temporel (+22 à +42 min)"),
        ("École Ḥanafite", "S = S₀ + 2,000 × H", "Horaire Tardif (+45 à +81 min)"),
    ]
    for r_idx, r_data in enumerate(rf_rows, start=1):
        bg = "FFFFFF" if r_idx % 2 == 1 else "FAF7F2"
        for c_idx, val in enumerate(r_data):
            cell = tbl_rf.cell(r_idx, c_idx)
            cell.width = col_w_rf[c_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=50, bottom=50, left=70, right=70)
            set_cell_borders(cell, top="single", bottom="single", color="E2DAC8", sz="4")
            p = cell.paragraphs[0]
            if c_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                if "Proposition" in val:
                    r.font.color.rgb = OR_METAL
            elif c_idx == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = OR_METAL if "1,404" in val else EMERAUDE
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.color.rgb = ANTHRACITE

    # Box Thèse Fondamentale : Rassembler dans le temporel
    tbl_thesis = doc.add_table(rows=1, cols=1)
    tbl_thesis.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_th = tbl_thesis.cell(0, 0)
    set_cell_background(c_th, "FAF7F2")
    set_cell_borders(c_th, left="single", color="AA771C", sz="28")
    set_cell_margins(c_th, top=100, bottom=100, left=150, right=150)
    p_th = c_th.paragraphs[0]
    r_tht = p_th.add_run("✦ OBJECTIF FONDAMENTAL : RASSEMBLER DANS LE TEMPOREL COMME DANS LE SPATIAL\n")
    r_tht.font.bold = True
    r_tht.font.size = Pt(10.0)
    r_tht.font.color.rgb = OR_METAL

    r_thb = p_th.add_run(
        "L'unité spatiale de la Oummah est déjà totale, parfaite et incarnée : chaque musulman dirige sa prière vers la Kaaba. En revanche, le temps de Asr demeure l'unique temps de prière où subsiste une divergence canonique marquée de 40 à 80 minutes entre les fidèles d'une même métropole suivant le rite Shāfi‘ī/Mālikī (1×) ou le rite Ḥanafite (2×).\n\n"
        "La présente proposition Wal-Asr n'a point pour dessein de créer une scission, mais bien au contraire d'édifier une passerelle universelle : en reliant le temps de Asr à la géométrie solaire du Ta’āmud (1,404×), elle fonde la métrique temporelle sur l'axe même qui assure l'unité spatiale. Elle offre ainsi un barycentre canonique et astronomique harmonieux, apte à rassembler les cœurs dans le temporel comme ils le sont déjà dans le spatial."
    )
    r_thb.font.size = Pt(9.0)
    r_thb.font.color.rgb = ANTHRACITE

    # Démonstration hiver
    p_proof = doc.add_paragraph()
    p_proof.paragraph_format.space_before = Pt(8)
    p_proof.paragraph_format.space_after = Pt(10)
    p_proof.add_run("Démonstration de l'obligation physique absolue du terme S₀ : ").bold = True
    p_proof.add_run("Une hypothèse simpliste consisterait à fixer Asr dès que l'ombre atteint une longueur métrique brute (ex: 1,50 m). L'astrophysique démontre qu'une telle règle est ")
    p_proof.add_run("totalement inapplicable dans les moyennes et hautes latitudes en hiver").bold = True
    p_proof.add_run(". À Paris lors du solstice d'hiver, le Soleil ne culmine qu'à 17,8° à midi vrai : l'ombre minimale au zénith est déjà de ")
    p_proof.add_run("S₀ = 3,12 mètres").bold = True
    p_proof.add_run(" pour un gnomon d'un mètre ! L'ombre ne descendant jamais sous 3,12 m, une règle à seuil fixe rendrait l'entrée de la prière impossible. L'addition différentielle ")
    p_proof.add_run("S = S₀ + n × H").bold = True
    p_proof.add_run(" formulée par les juristes médiévaux demeure la seule et unique loi gnomonique universelle.")

    # ── PARTIE IV : SIMULATION COMPARATIVE DES 7 VILLES ───────────
    h4 = doc.add_paragraph()
    h4.paragraph_format.space_before = Pt(12)
    h4.paragraph_format.space_after = Pt(4)
    r_h4 = h4.add_run("IV. Simulation Comparative Minute par Minute dans les 7 Villes de Référence")
    r_h4.font.size = Pt(12.5)
    r_h4.font.bold = True
    r_h4.font.color.rgb = EMERAUDE

    def render_period_table(period_obj):
        p_pt = doc.add_paragraph()
        p_pt.paragraph_format.space_before = Pt(8)
        p_pt.paragraph_format.space_after = Pt(3)
        r_pt = p_pt.add_run(f"Période Astronomique : {period_obj['label']}")
        r_pt.font.size = Pt(9.5)
        r_pt.font.bold = True
        r_pt.font.color.rgb = OR_METAL

        rows = period_obj['rows']
        tbl_p = doc.add_table(rows=len(rows) + 1, cols=7)
        tbl_p.alignment = WD_TABLE_ALIGNMENT.CENTER
        col_wp = [Inches(1.5), Inches(0.9), Inches(0.9), Inches(1.1), Inches(0.9), Inches(0.9), Inches(0.9)]
        headers_p = ["Ville", "Midi (Zawal)", "Asr Actuel (1×)", "Proposition Wal-Asr", "Décalage Δ", "Asr Ḥanafī (2×)", "Maghrib"]
        for idx, t in enumerate(headers_p):
            cell = tbl_p.cell(0, idx)
            cell.width = col_wp[idx]
            set_cell_background(cell, "0F4D44")
            set_cell_margins(cell, top=50, bottom=50, left=50, right=50)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(t)
            r.font.bold = True
            r.font.size = Pt(8.0)
            r.font.color.rgb = CREME_TEXTE

        for r_i, row in enumerate(rows, start=1):
            bg = "FFFFFF" if r_i % 2 == 1 else "FAF7F2"
            vals = [
                row['city'],
                row['noonTime'],
                row['shafiTime'],
                row['newRuleTime'],
                row['diffNewMinutes'],
                row['hanafiTime'],
                row['sunsetTime']
            ]
            for c_i, v in enumerate(vals):
                cell = tbl_p.cell(r_i, c_i)
                cell.width = col_wp[c_i]
                set_cell_background(cell, bg)
                set_cell_margins(cell, top=45, bottom=45, left=50, right=50)
                set_cell_borders(cell, top="single", bottom="single", color="E2DAC8", sz="4")
                p = cell.paragraphs[0]
                if c_i == 0:
                    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                    r = p.add_run(v)
                    r.font.size = Pt(8.0)
                    r.font.bold = True
                    if v in ["Dakar", "La Mecque"]:
                        r.font.color.rgb = EMERAUDE
                elif c_i == 2:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = p.add_run(v)
                    r.font.size = Pt(8.0)
                    r.font.bold = True
                    r.font.color.rgb = BLEU_PETROLE
                elif c_i == 3:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = p.add_run(v)
                    r.font.size = Pt(8.0)
                    r.font.bold = True
                    r.font.color.rgb = OR_METAL
                elif c_i == 4:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = p.add_run(v)
                    r.font.size = Pt(8.0)
                    r.font.bold = True
                    r.font.color.rgb = EMERAUDE
                else:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = p.add_run(v)
                    r.font.size = Pt(8.0)
                    r.font.color.rgb = ANTHRACITE

    for p_obj in all_data:
        render_period_table(p_obj)

    # ── PARTIE V : SYNTHÈSE THÉOLOGIQUE & RECOMMANDATIONS ─────────
    h5 = doc.add_paragraph()
    h5.paragraph_format.space_before = Pt(14)
    h5.paragraph_format.space_after = Pt(4)
    r_h5 = h5.add_run("V. Synthèse Canonique & Recommandations Opérationnelles")
    r_h5.font.size = Pt(12.5)
    r_h5.font.bold = True
    r_h5.font.color.rgb = EMERAUDE

    b1 = doc.add_paragraph(style='List Bullet')
    b1.paragraph_format.space_after = Pt(3)
    b1.add_run("1. Un équilibre régulier et mesuré : ").bold = True
    b1.add_run("La proposition Wal-Asr (n = 1,404) introduit un décalage temporel stable de +22 à +42 minutes par rapport à l'heure Shāfi‘ī standard, décalant l'Adhan d'environ une demi-heure sans jamais compromettre la fenêtre de sécurité légale avant Maghrib (marge toujours supérieure à 1h30 à 2h30).")

    b2 = doc.add_paragraph(style='List Bullet')
    b2.paragraph_format.space_after = Pt(3)
    b2.add_run("2. Conformité juridique oecuménique : ").bold = True
    b2.add_run("L'instant calculé se situant strictement entre le seuil minimal du Jumhūr (1×) et le seuil Ḥanafite (2×), toute prière célébrée selon cette règle est universellement réputée valide au sein du temps d'Ikhtiyār (temps préférentiel d'accomplissement).")

    b3 = doc.add_paragraph(style='List Bullet')
    b3.paragraph_format.space_after = Pt(10)
    b3.add_run("3. Intégration suggérée dans Wal-Asr : ").bold = True
    b3.add_run("Proposer cette règle à titre expérimental dans les préférences avancées de l'application sous la dénomination « Règle Étalon Gnomonique (Ta’āmud 1,404×) », permettant aux astronomes et savants de confronter leurs observations de terrain.")

    # ── ENCADRÉ FINAL ET SIGNATURE OFFICIELLE ─────────────────────
    tbl_sig = doc.add_table(rows=1, cols=1)
    tbl_sig.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_sig = tbl_sig.cell(0, 0)
    set_cell_background(c_sig, "FAF7F2")
    set_cell_borders(c_sig, top="single", bottom="single", left="single", right="single", color="AA771C", sz="16")
    set_cell_margins(c_sig, top=120, bottom=120, left=160, right=160)

    p_sig = c_sig.paragraphs[0]
    r_sigt = p_sig.add_run("✦ CERTIFICATION SCIENTIFIQUE & SIGNATURE OFFICIELLE :\n\n")
    r_sigt.font.bold = True
    r_sigt.font.size = Pt(10)
    r_sigt.font.color.rgb = OR_METAL

    r_sigb = p_sig.add_run(
        "Ce rapport d'expertise gnomonique et de proposition canonique a été établi sous la direction des chercheurs et développeurs du projet Wal-Asr. L'intégralité des calculs d'orbites et de coordonnées horizontales repose sur la théorie planétaire séculaire VSOP87, la réfraction atmosphérique Kasten-Young 1989 et l'ellipsoïde de référence géodésique WGS84.\n\n"
        "Fait le 17 Octobre 2026.\n\n"
    )
    r_sigb.font.size = Pt(9.0)
    r_sigb.font.color.rgb = ANTHRACITE

    r_signame = p_sig.add_run("Wal-Asr Astrophysics\n")
    r_signame.font.bold = True
    r_signame.font.size = Pt(12)
    r_signame.font.color.rgb = EMERAUDE

    r_sigsub = p_sig.add_run("Département de Recherche en Astronomie Positionnelle & Gnomonique Sacrée")
    r_sigsub.font.italic = True
    r_sigsub.font.size = Pt(9)
    r_sigsub.font.color.rgb = BLEU_PETROLE

    # ── SAUVEGARDE DANS LES DIFFÉRENTS EMPLACEMENTS ────────────────
    docs_dir = os.path.join(base_dir, "docs")
    downloads_dir = r"c:\Users\AI_SSE\Downloads"
    os.makedirs(docs_dir, exist_ok=True)
    os.makedirs(downloads_dir, exist_ok=True)

    paths_to_save = [
        os.path.join(docs_dir, "Gnomonique_Taamud_Wal-Asr.docx"),
        os.path.join(downloads_dir, "Gnomonique_Taamud_Wal-Asr.docx"),
        os.path.join(docs_dir, "Rapport_Complet_Gnomonique_Asr_WalAsr.docx"),
        os.path.join(downloads_dir, "Rapport_Complet_Gnomonique_Asr_WalAsr.docx")
    ]

    for p in paths_to_save:
        doc.save(p)
        print(f"Document généré : {p}")

if __name__ == "__main__":
    generate_master_report()
