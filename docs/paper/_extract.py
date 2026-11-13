"""Extract text from the background PDFs into .txt files for reading."""
from pathlib import Path
from pypdf import PdfReader

here = Path(__file__).parent
for pdf in sorted(here.glob("*.pdf")):
    out = pdf.with_suffix(".txt")
    reader = PdfReader(str(pdf))
    pages = []
    for i, page in enumerate(reader.pages, 1):
        pages.append(f"\n\n===== PAGE {i} =====\n\n" + (page.extract_text() or ""))
    out.write_text("".join(pages), encoding="utf-8")
    print(f"{pdf.name}: {len(reader.pages)} pages -> {out.name}")
