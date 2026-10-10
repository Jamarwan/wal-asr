#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script de génération du rapport Word (.docx) avec réels tableaux stylisés
Dossier cible : reports/analyse_erreurs_horaires_populaires_senegal.docx
Auteur : Antigravity AI Engine (Wal-Asr Astrophysics & System Audit)
"""

import os
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    """Définit la couleur de fond d'une cellule."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=120, bottom=120, left=150, right=150):
    """Définit les marges internes (padding) d'une cellule en dxa."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def set_table_borders(table, color="CBD5E1", sz="4", val="single"):
    """Définit les bordures d'un tableau Word."""
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)

def make_callout_box(doc, text_lines, bg_color="F8FAFC", border_color="0F4D44", title=None):
    """Crée un encadré / callout box élégant."""
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    
    cell = tbl.cell(0, 0)
    set_cell_background(cell, bg_color)
    set_cell_margins(cell, top=160, bottom=160, left=220, right=220)
    
    # Bordure gauche épaisse
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:left w:val="single" w:sz="24" w:space="0" w:color="{border_color}"/>'
        f'<w:top w:val="none"/>'
        f'<w:bottom w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.15
    
    if title:
        run_t = p.add_run(f"{title}\n")
        run_t.font.name = "Calibri"
        run_t.font.size = Pt(11)
        run_t.font.bold = True
        run_t.font.color.rgb = RGBColor.from_string(border_color)
    
    for i, line in enumerate(text_lines):
        if i > 0 or title:
            p_next = cell.add_paragraph()
            p_next.paragraph_format.space_before = Pt(2)
            p_next.paragraph_format.space_after = Pt(2)
            p_next.paragraph_format.line_spacing = 1.15
            run = p_next.add_run(line)
        else:
            run = p.add_run(line)
            
        run.font.name = "Calibri"
        run.font.size = Pt(10)
        run.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
    
    doc.add_paragraph().paragraph_format.space_after = Pt(4)

def generate_report():
    doc = Document()
    
    # Marges 0.75 pouce (permet une excellente lisibilité pour les tableaux à 10 colonnes)
    for s in doc.sections:
        s.top_margin = Inches(0.7)
        s.bottom_margin = Inches(0.7)
        s.left_margin = Inches(0.7)
        s.right_margin = Inches(0.7)
        
        # En-tête et pied de page
        header = s.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("Wal-Asr Astrophysics & System Audit | Analyse Critique des Horaires au Sénégal")
        hrun.font.name = "Calibri"
        hrun.font.size = Pt(8.5)
        hrun.font.italic = True
        hrun.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
        
        footer = s.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.LEFT
        frun = fp.add_run("Auteur : Antigravity AI Engine (Wal-Asr Astrophysics & System Audit) — Usage Canonique & Scientifique")
        frun.font.name = "Calibri"
        frun.font.size = Pt(8.5)
        frun.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)

    # TITRE PRINCIPAL
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(0)
    title_p.paragraph_format.space_after = Pt(4)
    run_title = title_p.add_run("Étude Critique d'un Cas Réel : Les Erreurs Populaires dans la Diffusion des Horaires de Prière au Sénégal")
    run_title.font.name = "Calibri"
    run_title.font.size = Pt(20)
    run_title.font.bold = True
    run_title.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44) # Vert Émeraude Wal-Asr
    
    # SOUS-TITRE
    sub_p = doc.add_paragraph()
    sub_p.paragraph_format.space_before = Pt(0)
    sub_p.paragraph_format.space_after = Pt(12)
    run_sub = sub_p.add_run("Analyse Scientifique, Trigonométrique & Liturgique d'un Cas d'École")
    run_sub.font.name = "Calibri"
    run_sub.font.size = Pt(13)
    run_sub.font.italic = True
    run_sub.font.color.rgb = RGBColor(0x00, 0x79, 0x8E) # Bleu Pétrole Wal-Asr
    
    # FICHE METADONNEES
    meta_box = [
        "• Auteur : Antigravity AI Engine (Wal-Asr Astrophysics & System Audit)",
        "• Date de référence : Octobre 2026 (29 Rabia ath-Thani 1448 H)",
        "• Dépôt : wal-asr (Moteur astrophysique et validation liturgique)",
        "• Classification : Vulgarisation scientifique & Audit de conformité canonique"
    ]
    make_callout_box(doc, meta_box, bg_color="F1F5F9", border_color="0F4D44", title="INFORMATIONS DU RAPPORT D'AUDIT")

    # SECTION 1
    h1 = doc.add_heading("1. Contexte du Cas d'École & Données Transmises", level=1)
    h1.paragraph_format.space_before = Pt(14)
    h1.paragraph_format.space_after = Pt(6)
    for r in h1.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    p_ctx = doc.add_paragraph(
        "Le message suivant a été transmis par un fidèle, représentant un exemple typique des messages diffusés "
        "sur les réseaux sociaux et affichés sur les tableaux d'annonces de certaines mosquées au Sénégal :"
    )
    p_ctx.paragraph_format.space_after = Pt(6)

    # MESSAGE BRUT DANS UN BLOC STYLE
    msg_raw = [
        "Fadjr             05:46",
        "Subah             06:01",
        "Zouhr             14:15",
        "Asr               17:00 à partir du 14/10 16:45",
        "Maghrib           18:59",
        "Isha              19:59",
        "...................",
        "Pour les autres localités du Sénégal, il faut appliquer la règle suivante",
        "en considérant Dakar (+0mn) :",
        "Thiès (-1mn), Saint-Louis (-3mn), Louga (-3mn), Diourbel (-5mn),",
        "Fatick (-6mn), Kaolack (-6mn), Ziguinchor (-7mn), Kolda (-12mn),",
        "Matam (-15mn), Tamba (-15mn)"
    ]
    make_callout_box(doc, msg_raw, bg_color="F8FAFC", border_color="00798E", title="DOCUMENT BRUT TRANSMIS (MESSAGE POPULAIRE)")

    p_crit = doc.add_paragraph("Bien que ce message parte d'une intention pratique, il accumule trois niveaux d'erreurs graves :")
    p_crit.paragraph_format.space_after = Pt(4)
    
    b1 = doc.add_paragraph("1. Une confusion préjudiciable entre heure canonique d'entrée de prière (Waqt / Adhan) et heure de prière collective en congrégation (Iqama).", style='List Number')
    b1.paragraph_format.space_after = Pt(2)
    b2 = doc.add_paragraph("2. Une aberration trigonométrique : l'application d'un décalage forfaitaire unique et constant à toutes les prières toute l'année, sans considération de la latitude ni des saisons.", style='List Number')
    b2.paragraph_format.space_after = Pt(2)
    b3 = doc.add_paragraph("3. Des risques canoniques majeurs pouvant invalider le jeûne du Ramadan ou la validité même de la prière.", style='List Number')
    b3.paragraph_format.space_after = Pt(10)

    # SECTION 2
    h2 = doc.add_heading("2. Analyse 1 : Confusion entre Heure d'Entrée (Waqt) et Heure de Congrégation (Iqama)", level=1)
    h2.paragraph_format.space_before = Pt(14)
    h2.paragraph_format.space_after = Pt(6)
    for r in h2.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    p_iqama = doc.add_paragraph(
        "En droit musulman (Fiqh), la prière ne peut être accomplie qu'après l'entrée effective de son temps légal (Waqt), "
        "défini par la mécanique céleste du Soleil. Or, les horaires de ce message reflètent les habitudes d'organisation "
        "interne d'une mosquée particulière, et non les horaires légaux réels de Dakar :"
    )
    p_iqama.paragraph_format.space_after = Pt(8)

    # TABLEAU 1
    p_t1_title = doc.add_paragraph("Tableau 1 : Comparatif des Horaires à Dakar (10 Octobre 2026)")
    p_t1_title.runs[0].font.bold = True
    p_t1_title.runs[0].font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)
    p_t1_title.paragraph_format.space_after = Pt(4)

    t1_data = [
        ["Prière citée", "Heure Message", "Heure Canonique Réelle (Wal-Asr)", "Écart", "Nature de l'Erreur & Explication Liturgique"],
        ["Fadjr", "05:46", "05:49", "-3 min", "Angle astronomique de l'aube calculé à environ 19° au lieu de 18°."],
        ["Subah", "06:01", "Chourouq : 07:00", "-59 min", "Confusion terminologique : Dans le rite malikite sénégalais, Subah désigne l'obligation. 06h01 est l'Iqama collective. Le lever réel (Chourouq) a lieu à 07h00 et non 06h01."],
        ["Zouhr", "14:15", "12:58", "+1h 17 min", "Erreur critique : Le Dhuhr légal entre à 12h58 (Zawal). 14h15 est une heure d'Iqama tardive de mosquée fixée par commodité sociale pour le commerce."],
        ["Asr", "17:00\n(16:45 au 14/10)", "16:18", "+42 min", "Erreur critique : L'Asr légal entre dès que l'ombre égale l'objet (s=1), soit à 16h18. 17h00 est une heure d'Iqama collective qui change administrativement à date fixe."],
        ["Maghrib", "18:59", "18:53", "+6 min", "Le coucher réel (disparition du disque solaire) a lieu à 18h53. Les 6 minutes sont une marge d'Iqama de la mosquée."],
        ["Isha", "19:59", "20:00", "-1 min", "Fixé par commodité à exactement 1h00 après le Maghrib (18:59 + 60 min), alors que la disparition de la lueur crépusculaire a lieu à 20h00."]
    ]

    tbl1 = doc.add_table(rows=len(t1_data), cols=5)
    tbl1.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl1, color="CBD5E1")

    # Largeurs colonnes
    col_widths_t1 = [Inches(1.1), Inches(1.1), Inches(1.4), Inches(0.9), Inches(2.6)]

    for row_idx, row in enumerate(t1_data):
        is_header = (row_idx == 0)
        for col_idx, text in enumerate(row):
            cell = tbl1.cell(row_idx, col_idx)
            cell.width = col_widths_t1[col_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_margins(cell, top=100, bottom=100, left=120, right=120)
            
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.line_spacing = 1.05
            
            if is_header:
                set_cell_background(cell, "0F4D44")
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER if col_idx in [1, 2, 3] else WD_ALIGN_PARAGRAPH.LEFT
                run = p.add_run(text)
                run.font.name = "Calibri"
                run.font.size = Pt(9.5)
                run.font.bold = True
                run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
            else:
                bg = "F8FAFC" if row_idx % 2 == 1 else "FFFFFF"
                set_cell_background(cell, bg)
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER if col_idx in [1, 2, 3] else WD_ALIGN_PARAGRAPH.LEFT
                run = p.add_run(text)
                run.font.name = "Calibri"
                run.font.size = Pt(9)
                if col_idx == 0:
                    run.font.bold = True
                if col_idx == 3 and ("+" in text or "-" in text):
                    run.font.bold = True
                    if "1h" in text or "42 min" in text or "59 min" in text:
                        run.font.color.rgb = RGBColor(0xDC, 0x26, 0x26) # Rouge alerte

    doc.add_paragraph().paragraph_format.space_after = Pt(6)

    # SECTION 3
    h3 = doc.add_heading("3. Analyse 2 : L'Incohérence de la Règle des Décalages Régionaux", level=1)
    h3.paragraph_format.space_before = Pt(14)
    h3.paragraph_format.space_after = Pt(6)
    for r in h3.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    doc.add_paragraph(
        "Le message prescrit de soustraire un nombre invariable de minutes selon la ville (de -1 min pour Thiès "
        "à -15 min pour Tambacounda et Matam), quelle que soit la prière considérée."
    )

    doc.add_heading("3.1. D'où vient cette règle populaire ?", level=2)
    doc.add_paragraph(
        "Dakar se trouvant sur la presqu'île du Cap-Vert, à l'extrême ouest du continent africain (λ = -17.4467°), "
        "toutes les autres villes du Sénégal sont situées à l'Est. La Terre effectuant une rotation d'Ouest en Est de "
        "360° en 24 heures (15° par heure), le Soleil culmine et se couche plus tôt à l'Est qu'à l'Ouest au rythme de :"
    )
    
    p_eq1 = doc.add_paragraph("Δt_solaire = 4 minutes par degré de longitude (Δλ)")
    p_eq1.paragraph_format.left_indent = Inches(0.4)
    p_eq1.runs[0].font.bold = True
    p_eq1.runs[0].font.color.rgb = RGBColor(0x00, 0x79, 0x8E)

    doc.add_paragraph(
        "Pour Tambacounda (λ = -13.67°), l'écart est de +3.78° de longitude, soit 3.78 × 4 ≈ -15.1 min. "
        "Pour Matam (λ = -13.25°), l'écart est de +4.19°, soit 4.19 × 4 ≈ -16.8 min. "
        "C'est cette simple multiplication arithmétique qui a donné naissance aux approximations -15 min."
    )

    doc.add_heading("3.2. Pourquoi le décalage unique est scientifiquement faux ?", level=2)
    doc.add_paragraph(
        "La formule de longitude pure n'est rigoureusement exacte que pour le midi solaire (Dhuhr), "
        "car le passage au méridien local ne dépend que de la longitude."
    )
    doc.add_paragraph(
        "En revanche, pour le lever (Fajr, Chourouq) et le coucher (Maghrib, Isha), l'angle horaire du Soleil H "
        "dépend fondamentalement de la latitude φ de l'observateur et de la déclinaison solaire saisonnière δ selon "
        "la loi de trigonométrie sphérique :"
    )
    
    p_eq2 = doc.add_paragraph("cos(H) = [ sin(h0) - sin(φ) × sin(δ) ] / [ cos(φ) × cos(δ) ]")
    p_eq2.paragraph_format.left_indent = Inches(0.4)
    p_eq2.runs[0].font.bold = True
    p_eq2.runs[0].font.color.rgb = RGBColor(0x00, 0x79, 0x8E)

    doc.add_paragraph(
        "• Variation latitudinale : Le Sénégal s'étend du Nord (Saint-Louis à 16.03° N) au Sud (Ziguinchor à 12.58° N), "
        "soit près de 400 km d'écart nord-sud.\n"
        "• Effet des saisons : En été (solstice de juin, δ = +23.5°), les journées sont nettement plus longues au Nord qu'au Sud. "
        "En hiver (solstice de décembre, δ = -23.5°), la situation s'inverse.\n"
        "Par conséquent, il est physiquement impossible qu'un décalage unique de -7 min soit exact à Ziguinchor pour toutes les prières et toute l'année."
    )

    # SECTION 4 - TABLEAU 2
    h4 = doc.add_heading("4. Tableau Comparatif Intégral : Règle Populaire vs Réalité Scientifique (Wal-Asr)", level=1)
    h4.paragraph_format.space_before = Pt(14)
    h4.paragraph_format.space_after = Pt(6)
    for r in h4.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    doc.add_paragraph(
        "Voici la confrontation exacte calculée au 10 octobre 2026 par le moteur astrophysique de Wal-Asr "
        "(coordonnées géodésiques WGS-84, réfraction atmosphérique de Bennett et demi-diamètre solaire pris en compte) :"
    )

    p_t2_title = doc.add_paragraph("Tableau 2 : Confrontation Ville par Ville des 5 Prières Canoniques au Sénégal (10 Octobre 2026)")
    p_t2_title.runs[0].font.bold = True
    p_t2_title.runs[0].font.color.rgb = RGBColor(0x00, 0x79, 0x8E)
    p_t2_title.paragraph_format.space_after = Pt(4)

    t2_headers = ["Localité", "Latitude", "Longitude", "Règle", "Δ Fajr", "Δ Dhuhr", "Δ Asr", "Δ Maghrib", "Δ Isha", "Erreur Max de la Règle"]
    t2_rows = [
        ["Dakar", "14.69°", "-17.45°", "0 min", "0 min", "0 min", "0 min", "0 min", "0 min", "0 min (Référence)"],
        ["Thiès", "14.79°", "-16.93°", "-1 min", "-2 min", "-2 min", "-3 min", "-2 min", "-2 min", "1 à 2 min d'erreur"],
        ["Saint-Louis", "16.03°", "-16.48°", "-3 min", "-3 min", "-4 min", "-4 min", "-5 min", "-4 min", "2 min au Maghrib"],
        ["Louga", "15.62°", "-16.22°", "-3 min", "-5 min", "-5 min", "-5 min", "-5 min", "-5 min", "2 min systématique"],
        ["Diourbel", "14.65°", "-16.23°", "-5 min", "-5 min", "-5 min", "-5 min", "-5 min", "-5 min", "Exact au 10/10"],
        ["Fatick", "14.33°", "-16.41°", "-6 min", "-4 min", "-4 min", "-5 min", "-4 min", "-4 min", "2 min d'avance abusive !"],
        ["Kaolack", "14.15°", "-16.08°", "-6 min", "-5 min", "-6 min", "-6 min", "-5 min", "-5 min", "1 min d'écart"],
        ["Ziguinchor", "12.58°", "-16.27°", "-7 min", "-5 min", "-5 min", "-6 min", "-4 min", "-4 min", "3 min de fausse avance !"],
        ["Kolda", "12.88°", "-14.95°", "-12 min", "-10 min", "-10 min", "-11 min", "-9 min", "-10 min", "3 min au Maghrib !"],
        ["Matam", "15.66°", "-13.26°", "-15 min", "-16 min", "-17 min", "-17 min", "-17 min", "-17 min", "2 min de retard"],
        ["Tambacounda", "13.77°", "-13.67°", "-15 min", "-15 min", "-15 min", "-16 min", "-15 min", "-15 min", "1 min d'écart"]
    ]

    tbl2 = doc.add_table(rows=len(t2_rows) + 1, cols=10)
    tbl2.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl2, color="CBD5E1")

    col_widths_t2 = [Inches(1.0), Inches(0.6), Inches(0.6), Inches(0.6), Inches(0.55), Inches(0.55), Inches(0.55), Inches(0.65), Inches(0.55), Inches(1.35)]

    # Header row
    for col_idx, text in enumerate(t2_headers):
        cell = tbl2.cell(0, col_idx)
        cell.width = col_widths_t2[col_idx]
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_background(cell, "00798E")
        set_cell_margins(cell, top=100, bottom=100, left=60, right=60)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if col_idx > 0 else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(1)
        run = p.add_run(text)
        run.font.name = "Calibri"
        run.font.size = Pt(8.5)
        run.font.bold = True
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    # Data rows
    for row_idx, r_data in enumerate(t2_rows):
        is_alert_city = r_data[0] in ["Ziguinchor", "Fatick", "Kolda"]
        for col_idx, text in enumerate(r_data):
            cell = tbl2.cell(row_idx + 1, col_idx)
            cell.width = col_widths_t2[col_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            
            if is_alert_city and col_idx in [7, 9]:
                set_cell_background(cell, "FEE2E2") # Rouge doux pour les erreurs critiques
            elif row_idx % 2 == 1:
                set_cell_background(cell, "F8FAFC")
            else:
                set_cell_background(cell, "FFFFFF")
                
            set_cell_margins(cell, top=80, bottom=80, left=50, right=50)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if (1 <= col_idx <= 8) else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(1)
            run = p.add_run(text)
            run.font.name = "Calibri"
            run.font.size = Pt(8.5)
            if col_idx == 0:
                run.font.bold = True
            if is_alert_city and col_idx == 9:
                run.font.bold = True
                run.font.color.rgb = RGBColor(0xDC, 0x26, 0x26)
            elif col_idx in [4, 5, 6, 7, 8]:
                run.font.bold = True
                run.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    doc.add_paragraph().paragraph_format.space_after = Pt(8)

    # SECTION 5
    h5 = doc.add_heading("5. Les Risques Canoniques et Liturgiques Majeurs", level=1)
    h5.paragraph_format.space_before = Pt(14)
    h5.paragraph_format.space_after = Pt(6)
    for r in h5.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    # Risque 1
    doc.add_heading("Risque 1 : Rupture du Jeûne (Iftar) Avant l'Heure Légale (Cas de Ziguinchor, Fatick et Kolda)", level=2)
    doc.add_paragraph(
        "• À Ziguinchor, le message prescrit de retrancher -7 min au Maghrib de Dakar. "
        "Si le Maghrib de Dakar est à 18h53, le fidèle de Ziguinchor calcule : 18h53 - 7 min = 18h46.\n"
        "• Or, le coucher réel du Soleil à Ziguinchor n'a lieu qu'à 18h49.\n"
        "• Conséquence juridique (Fiqh) : Le fidèle rompt son jeûne 3 minutes avant la disparition complète du disque solaire. "
        "Selon le consensus unanime des quatre écoles sunnites (Ijma'), le jeûne est invalide et doit obligatoirement être rattrapé (Qada)."
    )

    # Risque 2
    doc.add_heading("Risque 2 : Prière Accomplie Avant l'Entrée du Temps (Salat Qabl al-Waqt)", level=2)
    doc.add_paragraph(
        "Toute prière accomplie ne serait-ce qu'une minute avant son heure légale est juridiquement nulle et non avenue (Batila). "
        "Dans les régions du Sud (Casamance, Siné-Saloum), la règle forfaitaire anticipe abusivement l'heure du Maghrib et de l'Isha de 2 à 3 minutes."
    )

    # Risque 3
    doc.add_heading("Risque 3 : Retard Excessivement Dangereux pour Dhuhr et Asr", level=2)
    doc.add_paragraph(
        "Un fidèle pensant que le Dhuhr entre à 14h15 et l'Asr à 17h00 retarde ses prières dans le temps de nécessité blâmable (Waqt ad-Darouri). "
        "En hiver au Sénégal (décembre/janvier), le coucher du soleil intervient dès 18h25 : fixer l'Asr à 17h00 laisse moins d'une heure et quart, "
        "en plein jaunissement solaire (Isfirar), ce qui est canoniquement réprouvé (Makrouh)."
    )

    # SECTION 6 - SYNTHESE
    h6 = doc.add_heading("6. Synthèse & Recommandations", level=1)
    h6.paragraph_before = Pt(14)
    h6.paragraph_after = Pt(6)
    for r in h6.runs:
        r.font.name = "Calibri"
        r.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    synth_points = [
        "1. Heures de mosquée vs Heures canoniques : Les heures de Zouhr (14:15) et Asr (17:00) sont des heures de congrégation et non des heures légales d'entrée de prière (Zawal à 12:58, Asr à 16:18).",
        "2. Règle des décalages obsolète : Les décalages forfaitaires (-1 à -15 min) reposent sur une approximation coloniale de longitude qui ignore l'angle d'inclinaison de la Terre et les saisons.",
        "3. Invalidation du jeûne : À Ziguinchor, Fatick et Kolda, la règle induit une avance de 2 à 3 minutes provoquant une rupture prématurée du jeûne du Ramadan avant le coucher réel du soleil.",
        "4. Solution définitive : Seul un calcul géodésique GPS temps réel (moteur astrophysique de Wal-Asr) garantit la conformité canonique absolue et la validité des actes cultuels."
    ]
    make_callout_box(doc, synth_points, bg_color="ECFDF5", border_color="0F4D44", title="SYNTHÈSE DU DIAGNOSTIC SCIENTIFIQUE & CANONIQUE")

    p_conclusion = doc.add_paragraph(
        "Ce document illustre la raison d'être fondamentale de l'application Wal-Asr : libérer les fidèles des approximations "
        "forfaitaires en calculant les coordonnées astronomiques exactes en tout point du territoire sénégalais et mondial."
    )
    p_conclusion.paragraph_format.space_before = Pt(8)
    p_conclusion.paragraph_format.space_after = Pt(12)
    p_conclusion.runs[0].font.italic = True

    # Signature officielle
    p_sig = doc.add_paragraph()
    p_sig.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r_sig = p_sig.add_run("Rapport certifié par Antigravity AI Engine (Wal-Asr Astrophysics & System Audit)\nProjet Wal-Asr — Octobre 2026")
    r_sig.font.name = "Calibri"
    r_sig.font.size = Pt(9.5)
    r_sig.font.bold = True
    r_sig.font.color.rgb = RGBColor(0x0F, 0x4D, 0x44)

    output_path = r"c:\Users\AI_SSE\wal-asr\reports\analyse_erreurs_horaires_populaires_senegal.docx"
    doc.save(output_path)
    print(f"Rapport Word généré avec succès : {output_path}")

if __name__ == "__main__":
    generate_report()
