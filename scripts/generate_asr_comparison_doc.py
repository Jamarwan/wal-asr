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

def set_cell_margins(cell, top=70, bottom=70, left=90, right=90):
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

def time_diff_str(t1, t2):
    # retourne l'écart entre t1 et t2 en heures et minutes (ex: 2h05)
    h1, m1 = map(int, t1.split(':'))
    h2, m2 = map(int, t2.split(':'))
    diff = (h2 * 60 + m2) - (h1 * 60 + m1)
    if diff < 0:
        diff += 24 * 60
    hh = diff // 60
    mm = diff % 60
    return f"{hh}h{mm:02d}"

def generate_comparison_doc():
    with open('scripts/asr_7cities_data.json', 'r', encoding='utf-8') as f:
        all_data = json.load(f)

    doc = docx.Document()

    # Marges de page
    for s in doc.sections:
        s.top_margin = Inches(0.65)
        s.bottom_margin = Inches(0.65)
        s.left_margin = Inches(0.75)
        s.right_margin = Inches(0.75)

    # Couleurs charte Wal-Asr
    EMERAUDE = RGBColor(15, 77, 68)       # #0F4D44
    OR_METAL = RGBColor(170, 119, 28)     # #AA771C
    BLEU_PETROLE = RGBColor(0, 121, 142)  # #00798E
    GRIS_TEXTE = RGBColor(35, 45, 55)      # #232D37
    GRIS_MUTED = RGBColor(105, 115, 125)  # #69737D

    # Style par défaut
    style_normal = doc.styles['Normal']
    font = style_normal.font
    font.name = 'Calibri'
    font.size = Pt(10)
    font.color.rgb = GRIS_TEXTE

    # ── EN-TÊTE ──────────────────────────────────────────────────
    p_hdr = doc.add_paragraph()
    p_hdr.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_hdr = p_hdr.add_run("WAL-ASR (العَصْر) · RAPPORT COMPARATIF HORAIRE OFFICIEL")
    r_hdr.font.size = Pt(8.5)
    r_hdr.font.bold = True
    r_hdr.font.color.rgb = OR_METAL

    # ── TITRE ────────────────────────────────────────────────────
    p_t = doc.add_paragraph()
    p_t.paragraph_format.space_before = Pt(4)
    p_t.paragraph_format.space_after = Pt(2)
    r_t = p_t.add_run("Comparatif Direct : Heures de Asr Actuelles vs Nouvelle Règle")
    r_t.font.size = Pt(18)
    r_t.font.bold = True
    r_t.font.color.rgb = EMERAUDE

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(10)
    r_sub = p_sub.add_run("Analyse d'impact minute par minute dans les 7 villes de référence mondiales")
    r_sub.font.size = Pt(11)
    r_sub.font.italic = True
    r_sub.font.color.rgb = BLEU_PETROLE

    # Ligne de séparation
    p_div = doc.add_paragraph()
    p_div.paragraph_format.space_after = Pt(10)
    r_div = p_div.add_run("―" * 60)
    r_div.font.size = Pt(9.5)
    r_div.font.color.rgb = OR_METAL

    # ── SECTION 1 : SYNTHÈSE DES DEUX RÈGLES ─────────────────────
    h1 = doc.add_paragraph()
    h1.paragraph_format.space_before = Pt(4)
    h1.paragraph_format.space_after = Pt(4)
    r_h1 = h1.add_run("1. Définition des Deux Méthodes de Calcul en Confrontation")
    r_h1.font.size = Pt(12)
    r_h1.font.bold = True
    r_h1.font.color.rgb = EMERAUDE

    p1 = doc.add_paragraph()
    p1.paragraph_format.space_after = Pt(6)
    p1.add_run("Ce rapport met en vis-à-vis direct l'horaire canonique actuellement appliqué par la majorité du monde musulman et l'horaire issu de la nouvelle règle gnomonique basée sur l'étalon d'ombre :")

    # Boîte de comparaison
    tbl_cmp = doc.add_table(rows=2, cols=2)
    tbl_cmp.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_cmp = [Inches(3.3), Inches(3.3)]

    # Cell 1: Règle Actuelle
    c1 = tbl_cmp.cell(0, 0)
    c1.width = col_w_cmp[0]
    set_cell_background(c1, "F4FAF8")
    set_cell_borders(c1, left="single", color="0F4D44", sz="24")
    set_cell_margins(c1, top=80, bottom=80, left=120, right=120)
    p_c1 = c1.paragraphs[0]
    rc1_t = p_c1.add_run("A. HEURE ACTUELLE EN VIGUEUR\n(Règle Shāfi‘ī / Jumhūr 1,000×)\n")
    rc1_t.font.bold = True
    rc1_t.font.size = Pt(9.5)
    rc1_t.font.color.rgb = EMERAUDE
    rc1_txt = p_c1.add_run("L'heure d'Asr commence dès que l'ombre de tout objet vertical dépasse la taille de son ombre au midi solaire vrai (S₀) d'une fois sa propre hauteur :\n")
    rc1_txt.font.size = Pt(9)
    rc1_f = p_c1.add_run("S_Asr = S₀ + 1,000 × H")
    rc1_f.font.bold = True
    rc1_f.font.size = Pt(9.5)
    rc1_f.font.color.rgb = EMERAUDE

    # Cell 2: Nouvelle Règle
    c2 = tbl_cmp.cell(0, 1)
    c2.width = col_w_cmp[1]
    set_cell_background(c2, "FDFBF7")
    set_cell_borders(c2, left="single", color="AA771C", sz="24")
    set_cell_margins(c2, top=80, bottom=80, left=120, right=120)
    p_c2 = c2.paragraphs[0]
    rc2_t = p_c2.add_run("B. NOUVELLE RÈGLE GNOMONIQUE\n(Règle Étalon Ta’āmud 1,404×)\n")
    rc2_t.font.bold = True
    rc2_t.font.size = Pt(9.5)
    rc2_t.font.color.rgb = OR_METAL
    rc2_txt = p_c2.add_run("L'heure d'Asr est décalée jusqu'à ce que l'ombre du gnomon atteigne la proportion exacte d'1,404 fois sa propre hauteur au-delà de S₀ :\n")
    rc2_txt.font.size = Pt(9)
    rc2_f = p_c2.add_run("S_Asr = S₀ + 1,404 × H")
    rc2_f.font.bold = True
    rc2_f.font.size = Pt(9.5)
    rc2_f.font.color.rgb = OR_METAL

    # ── SECTION 2 : COMPARATIF IMMÉDIAT (AUJOURD'HUI) ─────────────
    h2 = doc.add_paragraph()
    h2.paragraph_format.space_before = Pt(14)
    h2.paragraph_format.space_after = Pt(4)
    r_h2 = h2.add_run("2. Confrontation Directe des Horaires · Aujourd'hui (Automne / 17 Octobre)")
    r_h2.font.size = Pt(12)
    r_h2.font.bold = True
    r_h2.font.color.rgb = EMERAUDE

    p2 = doc.add_paragraph()
    p2.paragraph_format.space_after = Pt(6)
    p2.add_run("Voici le tableau comparatif instantané heure par heure dans les 7 villes de référence, montrant le décalage exact en minutes et la durée restante avant le coucher du Soleil (Maghrib) :")

    # Tableau Aujourd'hui
    current_season = [p for p in all_data if p['id'] == 'current'][0]
    tbl_today = doc.add_table(rows=8, cols=6)
    tbl_today.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_t = [Inches(1.6), Inches(1.0), Inches(1.1), Inches(1.0), Inches(1.0), Inches(1.1)]

    headers_today = ["Ville (Pays)", "Asr Actuel (1×)", "Nouvelle Règle", "Décalage (min)", "Maghrib", "Temps restant"]
    for idx, title in enumerate(headers_today):
        cell = tbl_today.cell(0, idx)
        cell.width = col_w_t[idx]
        set_cell_background(cell, "0F4D44")
        set_cell_margins(cell, top=60, bottom=60, left=60, right=60)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(title)
        r.font.bold = True
        r.font.size = Pt(8.5)
        r.font.color.rgb = RGBColor(255, 255, 255)

    for row_idx, row in enumerate(current_season['rows'], start=1):
        bg = "FFFFFF" if row_idx % 2 == 1 else "F9FBFB"
        rem_time = time_diff_str(row['newRuleTime'], row['sunsetTime'])
        values = [
            f"{row['city']} ({row['country']})",
            row['shafiTime'],
            row['newRuleTime'],
            row['diffNewMinutes'],
            row['sunsetTime'],
            rem_time
        ]
        for col_idx, val in enumerate(values):
            cell = tbl_today.cell(row_idx, col_idx)
            cell.width = col_w_t[col_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=50, bottom=50, left=60, right=60)
            set_cell_borders(cell, top="single", bottom="single", color="E0E6E6", sz="4")
            p = cell.paragraphs[0]
            if col_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(val)
                r.font.bold = True
                r.font.size = Pt(8.5)
                if "Dakar" in val or "La Mecque" in val:
                    r.font.color.rgb = EMERAUDE
            elif col_idx == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = BLEU_PETROLE
            elif col_idx == 2:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = OR_METAL
            elif col_idx == 3:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = EMERAUDE
            else:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.color.rgb = GRIS_TEXTE

    # ── SECTION 3 : CONFRONTATION AUX SOLSTICES ───────────────────
    h3 = doc.add_paragraph()
    h3.paragraph_format.space_before = Pt(14)
    h3.paragraph_format.space_after = Pt(4)
    r_h3 = h3.add_run("3. Évolution du Décalage au Solstice d'Été (28 Mai) et d'Hiver (21 Décembre)")
    r_h3.font.size = Pt(12)
    r_h3.font.bold = True
    r_h3.font.color.rgb = EMERAUDE

    p3 = doc.add_paragraph()
    p3.paragraph_format.space_after = Pt(6)
    p3.add_run("Ce tableau montre comment le décalage entre la règle actuelle et la nouvelle règle varie au cours de l'année :")

    # Tableau Saisonnier Comparé
    taamud_season = [p for p in all_data if p['id'] == 'taamud'][0]
    winter_season = [p for p in all_data if p['id'] == 'winter'][0]

    tbl_seasons = doc.add_table(rows=8, cols=7)
    tbl_seasons.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w_s = [Inches(1.5), Inches(0.9), Inches(0.9), Inches(0.8), Inches(0.9), Inches(0.9), Inches(0.8)]

    headers_s = ["Ville", "Été Actuel", "Été Nouveau", "Écart Été", "Hiver Actuel", "Hiver Nouveau", "Écart Hiver"]
    for idx, title in enumerate(headers_s):
        cell = tbl_seasons.cell(0, idx)
        cell.width = col_w_s[idx]
        set_cell_background(cell, "0F4D44")
        set_cell_margins(cell, top=60, bottom=60, left=50, right=50)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(title)
        r.font.bold = True
        r.font.size = Pt(8.5)
        r.font.color.rgb = RGBColor(255, 255, 255)

    for i in range(len(cities_names := [r['city'] for r in taamud_season['rows']])):
        row_t = taamud_season['rows'][i]
        row_w = winter_season['rows'][i]
        bg = "FFFFFF" if i % 2 == 0 else "F9FBFB"
        values = [
            row_t['city'],
            row_t['shafiTime'],
            row_t['newRuleTime'],
            row_t['diffNewMinutes'],
            row_w['shafiTime'],
            row_w['newRuleTime'],
            row_w['diffNewMinutes']
        ]
        for col_idx, val in enumerate(values):
            cell = tbl_seasons.cell(i + 1, col_idx)
            cell.width = col_w_s[col_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=50, bottom=50, left=50, right=50)
            set_cell_borders(cell, top="single", bottom="single", color="E0E6E6", sz="4")
            p = cell.paragraphs[0]
            if col_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                r = p.add_run(val)
                r.font.bold = True
                r.font.size = Pt(8.5)
            elif col_idx in [3, 6]:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = p.add_run(val)
                r.font.size = Pt(8.5)
                r.font.bold = True
                r.font.color.rgb = EMERAUDE if col_idx == 3 else OR_METAL
            elif col_idx in [2, 5]:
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

    # ── SECTION 4 : IMPACT PRATIQUE ──────────────────────────────
    h4 = doc.add_paragraph()
    h4.paragraph_format.space_before = Pt(14)
    h4.paragraph_format.space_after = Pt(4)
    r_h4 = h4.add_run("4. Ce que Cela Change Concrètement au Quotidien")
    r_h4.font.size = Pt(12)
    r_h4.font.bold = True
    r_h4.font.color.rgb = EMERAUDE

    b1 = doc.add_paragraph(style='List Bullet')
    b1.paragraph_format.space_after = Pt(3)
    b1.add_run("Un retard maîtrisé de 22 à 42 minutes : ").bold = True
    b1.add_run("L'appel à la prière de Asr intervient environ une demi-heure plus tard qu'actuellement. À Dakar aujourd'hui, au lieu de 16:16, l'Adhan retentirait à 16:44.")

    b2 = doc.add_paragraph(style='List Bullet')
    b2.paragraph_format.space_after = Pt(3)
    b2.add_run("Une conformité totale avec le Fiqh : ").bold = True
    b2.add_run("Comme l'horaire de la nouvelle règle est postérieur au seuil de 1× (Shāfi‘ī) et antérieur au seuil de 2× (Ḥanafī), toute prière accomplie à cette heure est incontestablement valide selon les 4 écoles juridiques.")

    b3 = doc.add_paragraph(style='List Bullet')
    b3.paragraph_format.space_after = Pt(8)
    b3.add_run("Temps disponible avant Maghrib préservé : ").bold = True
    b3.add_run("Les fidèles disposent toujours d'une large fenêtre de plus de 2 heures en été et de plus d'1h30 en hiver pour accomplir la prière avant le coucher du Soleil.")

    # Encadré final
    tbl_fn = doc.add_table(rows=1, cols=1)
    tbl_fn.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_fn = tbl_fn.cell(0, 0)
    set_cell_background(c_fn, "FDFBF7")
    set_cell_borders(c_fn, left="single", color="AA771C", sz="24")
    set_cell_margins(c_fn, top=80, bottom=80, left=140, right=140)

    p_fn = c_fn.paragraphs[0]
    r_fnt = p_fn.add_run("✦ Synthèse Exécutive Wal-Asr :\n")
    r_fnt.font.bold = True
    r_fnt.font.size = Pt(9.5)
    r_fnt.font.color.rgb = OR_METAL

    r_fntxt = p_fn.add_run("La nouvelle règle gnomonique propose un temps de prière d'Asr élégant, mesurable sur le terrain avec un gnomon d'1 m projetant 1,40 m d'ombre au-delà de S₀, offrant un compromis naturel et scientifiquement éprouvé sur tous les fuseaux horaires.")
    r_fntxt.font.size = Pt(9)
    r_fntxt.font.italic = True
    r_fntxt.font.color.rgb = GRIS_TEXTE

    # Sauvegarde
    docs_dir = r"c:\Users\AI_SSE\wal-asr\docs"
    os.makedirs(docs_dir, exist_ok=True)
    out_proj = os.path.join(docs_dir, "Comparatif_Asr_Actuel_vs_Nouvelle_Regle.docx")
    doc.save(out_proj)

    downloads_dir = r"c:\Users\AI_SSE\Downloads"
    out_dl = os.path.join(downloads_dir, "Comparatif_Asr_Actuel_vs_Nouvelle_Regle.docx")
    doc.save(out_dl)

    print(f"Document comparatif créé avec succès:\n1. {out_proj}\n2. {out_dl}")

if __name__ == "__main__":
    generate_comparison_doc()
