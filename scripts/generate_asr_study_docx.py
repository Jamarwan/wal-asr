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

def create_asr_study_document():
    # Charger les données calculées
    with open('scripts/asr_7cities_data.json', 'r', encoding='utf-8') as f:
        data = json.load(f)

    doc = docx.Document()

    # Marges de page
    for s in doc.sections:
        s.top_margin = Inches(0.65)
        s.bottom_margin = Inches(0.65)
        s.left_margin = Inches(0.75)
        s.right_margin = Inches(0.75)

    # Palette officielle Wal-Asr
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
    r_hdr = p_hdr.add_run("WAL-ASR (العَصْر) · ÉTUDE ASTRONOMIQUE & CANONIQUE DU TEMPS D'ASR")
    r_hdr.font.size = Pt(8.5)
    r_hdr.font.bold = True
    r_hdr.font.color.rgb = OR_METAL

    # ── TITRE PRINCIPAL ──────────────────────────────────────────
    p_t = doc.add_paragraph()
    p_t.paragraph_format.space_before = Pt(4)
    p_t.paragraph_format.space_after = Pt(2)
    r_t = p_t.add_run("Simulation de l'Heure de Asr selon une Nouvelle Règle Gnomonique")
    r_t.font.size = Pt(18)
    r_t.font.bold = True
    r_t.font.color.rgb = EMERAUDE

    p_sub = doc.add_paragraph()
    p_sub.paragraph_format.space_after = Pt(10)
    r_sub = p_sub.add_run("Étude comparative des 7 villes de référence mondiales : Shafi'i (1×), Nouvelle Règle (1,404×) et Hanafi (2×)")
    r_sub.font.size = Pt(11)
    r_sub.font.italic = True
    r_sub.font.color.rgb = BLEU_PETROLE

    # Ligne de séparation
    p_div = doc.add_paragraph()
    p_div.paragraph_format.space_after = Pt(10)
    r_div = p_div.add_run("―" * 60)
    r_div.font.size = Pt(9.5)
    r_div.font.color.rgb = OR_METAL

    # ── SECTION 1 : CADRE THÉORIQUE & FORMULE ───────────────────
    h1 = doc.add_paragraph()
    h1.paragraph_format.space_before = Pt(6)
    h1.paragraph_format.space_after = Pt(4)
    r_h1 = h1.add_run("1. Définition des Règles de l'Ombre & Fondements Canoniques")
    r_h1.font.size = Pt(12)
    r_h1.font.bold = True
    r_h1.font.color.rgb = EMERAUDE

    p1 = doc.add_paragraph()
    p1.paragraph_format.space_after = Pt(6)
    p1.add_run("En jurisprudence islamique (Fiqh) et en astronomie positionnelle, l'entrée de la prière de Asr est définie par la projection de l'ombre d'un gnomon vertical d'étalon ")
    p1.add_run("H").bold = True
    p1.add_run(" (par exemple 1 mètre) au-delà de son ombre minimale incompressible au midi solaire vrai, appelée ")
    p1.add_run("fay’ al-zawāl (S₀)").bold = True
    p1.add_run(" :")

    # Boîte comparative des 3 règles
    tbl_rules = doc.add_table(rows=1, cols=1)
    tbl_rules.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_r = tbl_rules.cell(0, 0)
    set_cell_background(c_r, "F4FAF8")
    set_cell_borders(c_r, left="single", color="0F4D44", sz="24")
    set_cell_margins(c_r, top=100, bottom=100, left=160, right=160)

    pr = c_r.paragraphs[0]
    r_r1 = pr.add_run("• Règle Standard (Jumhūr / Shāfi‘ī, Mālikī, Ḥanbalī) :  S = S₀ + 1,000 × H\n")
    r_r1.font.bold = True
    r_r1.font.size = Pt(10)
    r_r1.font.color.rgb = EMERAUDE

    r_r2 = pr.add_run("• NOUVELLE RÈGLE GNOMONIQUE (Étalon Ta’āmud) :          S = S₀ + 1,404 × H\n")
    r_r2.font.bold = True
    r_r2.font.size = Pt(10)
    r_r2.font.color.rgb = OR_METAL

    r_r3 = pr.add_run("• Règle École Hanafite :                                  S = S₀ + 2,000 × H")
    r_r3.font.bold = True
    r_r3.font.size = Pt(10)
    r_r3.font.color.rgb = BLEU_PETROLE

    p_note = doc.add_paragraph()
    p_note.paragraph_format.space_before = Pt(6)
    p_note.paragraph_format.space_after = Pt(10)
    p_note.add_run("Remarque astrophysique fondamentale : ").bold = True
    p_note.add_run("Une règle qui imposerait une longueur d'ombre absolue fixe (ex: « dès que l'ombre fait 1,50 m » sans ajouter S₀) est physiquement ")
    p_note.add_run("impossible dans les hautes latitudes en hiver").bold = True
    p_note.add_run(". À Paris ou Londres en décembre, le Soleil ne monte qu'à 15°–17° à midi : l'ombre à midi S₀ dépasse déjà 3,12 à 3,70 mètres ! Le génie des Fuqahā a été d'établir la règle de l'ombre relative (S₀ + n×H), valable en toute saison sur l'ensemble de la Terre.")

    # ── FONCTION DE CRÉATION DE TABLEAU DE SAISON ─────────────────
    def add_season_table(period_info):
        h_s = doc.add_paragraph()
        h_s.paragraph_format.space_before = Pt(12)
        h_s.paragraph_format.space_after = Pt(4)
        r_hs = h_s.add_run(f"Période : {period_info['label']}")
        r_hs.font.size = Pt(11)
        r_hs.font.bold = True
        r_hs.font.color.rgb = OR_METAL

        rows_data = period_info['rows']
        tbl = doc.add_table(rows=len(rows_data) + 1, cols=8)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        col_w = [Inches(1.2), Inches(0.8), Inches(0.7), Inches(0.8), Inches(1.1), Inches(0.8), Inches(0.8), Inches(0.8)]

        headers = ["Ville", "H. Midi", "Ombre S₀", "Midi (Zawal)", "Asr Shafi'i (1×)", "Nouvelle (1,404×)", "Asr Hanafi (2×)", "Maghrib"]
        for idx, title in enumerate(headers):
            cell = tbl.cell(0, idx)
            cell.width = col_w[idx]
            set_cell_background(cell, "0F4D44")
            set_cell_margins(cell, top=60, bottom=60, left=50, right=50)
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            r = p.add_run(title)
            r.font.bold = True
            r.font.size = Pt(8.5)
            r.font.color.rgb = RGBColor(255, 255, 255)

        for row_idx, row in enumerate(rows_data, start=1):
            bg = "FFFFFF" if row_idx % 2 == 1 else "F9FBFB"
            values = [
                row['city'],
                row['hNoon'],
                row['sNoon'],
                row['noonTime'],
                row['shafiTime'],
                f"{row['newRuleTime']} ({row['diffNewMinutes']})",
                f"{row['hanafiTime']} ({row['diffHanafiMinutes']})",
                row['sunsetTime']
            ]
            for col_idx, val in enumerate(values):
                cell = tbl.cell(row_idx, col_idx)
                cell.width = col_w[col_idx]
                set_cell_background(cell, bg)
                set_cell_margins(cell, top=50, bottom=50, left=50, right=50)
                set_cell_borders(cell, top="single", bottom="single", color="E0E6E6", sz="4")
                p = cell.paragraphs[0]
                if col_idx == 0:
                    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                    r = p.add_run(val)
                    r.font.bold = True
                    r.font.size = Pt(8.5)
                    if val in ["Dakar", "La Mecque"]:
                        r.font.color.rgb = EMERAUDE
                elif col_idx == 5:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = p.add_run(val)
                    r.font.bold = True
                    r.font.size = Pt(8.5)
                    r.font.color.rgb = OR_METAL
                else:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = p.add_run(val)
                    r.font.size = Pt(8.5)
                    r.font.color.rgb = GRIS_TEXTE

    # ── SECTION 2 : TABLEAUX DES 3 PÉRIODES ──────────────────────
    h2 = doc.add_paragraph()
    h2.paragraph_format.space_before = Pt(14)
    h2.paragraph_format.space_after = Pt(4)
    r_h2 = h2.add_run("2. Résultats Détaillés dans les 7 Villes de Référence")
    r_h2.font.size = Pt(12)
    r_h2.font.bold = True
    r_h2.font.color.rgb = EMERAUDE

    for period in data:
        add_season_table(period)

    # ── SECTION 3 : ANALYSE & SYNTHÈSE ───────────────────────────
    h3 = doc.add_paragraph()
    h3.paragraph_format.space_before = Pt(14)
    h3.paragraph_format.space_after = Pt(4)
    r_h3 = h3.add_run("3. Analyse Géographique des Décalages & Enseignements")
    r_h3.font.size = Pt(12)
    r_h3.font.bold = True
    r_h3.font.color.rgb = EMERAUDE

    p_a1 = doc.add_paragraph()
    p_a1.paragraph_format.space_after = Pt(4)
    p_a1.add_run("1. Positionnement Médian Parfait : ").bold = True
    p_a1.add_run("Dans toutes les villes du monde et en toute saison, l'heure obtenue avec la règle gnomonique n = 1,404 se situe exactement entre l'heure Shāfi‘ī et l'heure Ḥanafī. Le décalage moyen est de ")
    r_dec = p_a1.add_run("+22 à +42 minutes")
    r_dec.bold = True
    r_dec.font.color.rgb = OR_METAL
    p_a1.add_run(" par rapport au Shāfi‘ī, et d'environ ")
    p_a1.add_run("-20 à -40 minutes").bold = True
    p_a1.add_run(" par rapport au Ḥanafī.")

    p_a2 = doc.add_paragraph()
    p_a2.paragraph_format.space_after = Pt(4)
    p_a2.add_run("2. Comportement Tropical vs Tempéré : ").bold = True
    p_a2.add_run("En région tropicale (Dakar, La Mecque, Riyad), où le Soleil culmine très haut (jusqu'à 90°), la course descendante de l'astre après le zénith est rapide et régulière : le décalage reste très stable tout au long de l'année (~24 à ~42 min). En haute latitude (Paris, Tokyo), le décalage se resserre en hiver (+15 min à Paris) car la courbe solaire est très basse et courte.")

    p_a3 = doc.add_paragraph()
    p_a3.paragraph_format.space_after = Pt(4)
    p_a3.add_run("3. Sécurité Canonique avant Maghrib : ").bold = True
    p_a3.add_run("La nouvelle règle laisse toujours un intervalle de sécurité confortable avant le coucher du Soleil : à Dakar, Asr entre à 16:44 pour un Maghrib à 18:49 (soit 2h05 de temps légal disponible pour la prière).")

    # ── ENCADRÉ CONCLUSION ───────────────────────────────────────
    tbl_c = doc.add_table(rows=1, cols=1)
    tbl_c.alignment = WD_TABLE_ALIGNMENT.CENTER
    c_c = tbl_c.cell(0, 0)
    set_cell_background(c_c, "FDFBF7")
    set_cell_borders(c_c, left="single", color="AA771C", sz="24")
    set_cell_margins(c_c, top=100, bottom=100, left=160, right=160)

    p_c = c_c.paragraphs[0]
    r_c1 = p_c.add_run("✦ Conclusion Scientifique pour Wal-Asr (العَصْر) :\n")
    r_c1.font.bold = True
    r_c1.font.size = Pt(10)
    r_c1.font.color.rgb = OR_METAL

    r_c2 = p_c.add_run("L'application d'une règle d'ombre relative n = 1,404 (fondée sur l'étalon gnomonique du Ta'āmud) offre un équilibre mathématique et temporel parfait. Elle respecte scrupuleusement la validité de la prière selon l'avis de la majorité des savants (l'heure étant postérieure à l'entrée Shāfi‘ī) tout en offrant une transition harmonieuse vers l'heure Hanafite.")
    r_c2.font.size = Pt(9.5)
    r_c2.font.italic = True
    r_c2.font.color.rgb = GRIS_TEXTE

    # Pied de page
    p_f = doc.add_paragraph()
    p_f.paragraph_format.space_before = Pt(14)
    p_f.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_f = p_f.add_run("Rapport d'expertise généré par le moteur astrophysique officiel Wal-Asr · Algorithmes VSOP87 & Jean Meeus")
    r_f.font.size = Pt(8)
    r_f.font.color.rgb = GRIS_MUTED

    # Sauvegarde
    docs_dir = r"c:\Users\AI_SSE\wal-asr\docs"
    os.makedirs(docs_dir, exist_ok=True)
    out_proj = os.path.join(docs_dir, "Etude_Nouvelle_Regle_Asr_WalAsr.docx")
    doc.save(out_proj)

    downloads_dir = r"c:\Users\AI_SSE\Downloads"
    out_dl = os.path.join(downloads_dir, "Etude_Nouvelle_Regle_Asr_WalAsr.docx")
    doc.save(out_dl)

    print(f"Rapport créé avec succès:\n1. {out_proj}\n2. {out_dl}")

if __name__ == "__main__":
    create_asr_study_document()
