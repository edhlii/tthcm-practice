"""Import answer-marked questions from the supplied Lịch sử Đảng DOCX.

Yellow-highlighted choices and fill-in answers are included. Some source
choices have a missing or repeated final label; their position supplies D.
"""

import json
import re
import sys
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile


W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
OPTION = re.compile(r"^([A-D])\s*[.)]\s*(.*)$", re.DOTALL)


def normalize(text):
    return re.sub(r"\s+", " ", text).strip()


def paragraph_parts(paragraph):
    text = []
    highlighted = []
    for run in paragraph.findall(".//" + W + "r"):
        value = "".join(node.text or "" for node in run.findall(".//" + W + "t"))
        text.append(value)
        mark = run.find(".//" + W + "highlight")
        if mark is not None and mark.get(W + "val") == "yellow":
            highlighted.append(value)
    return normalize("".join(text)), normalize("".join(highlighted))


def main(source, output):
    with ZipFile(source) as archive:
        body = ET.fromstring(archive.read("word/document.xml")).find(W + "body")

    questions = []
    skipped = []
    chapter = -1
    for child in body:
        if child.tag == W + "p":
            title, _ = paragraph_parts(child)
            if title.startswith("Chương"):
                chapter += 1
        if child.tag != W + "tbl":
            continue
        for row in child.findall(W + "tr")[1:]:
            cells = row.findall(W + "tc")
            source_num = normalize("".join(n.text or "" for n in cells[0].findall(".//" + W + "t")))
            parts = [paragraph_parts(p) for p in cells[-1].findall(".//" + W + "p")]
            parts = [(text, marked) for text, marked in parts if text]
            item = {"num": len(questions) + 1, "chapter": chapter, "chapterNum": int(source_num)}
            option_parts = parts[1:]
            if len(option_parts) in (2, 4) and all(
                OPTION.match(text) and OPTION.match(text).group(1).lower() == "abcd"[i]
                for i, (text, _) in enumerate(option_parts[:-1])
            ):
                options = {}
                marked_choices = []
                for i, (text, marked) in enumerate(option_parts):
                    match = OPTION.match(text)
                    # The final choice is occasionally unlabeled or repeats C.
                    if i == len(option_parts) - 1 and match and match.group(1).lower() not in ("abcd"[i], "abcd"[i - 1]):
                        skipped.append((chapter, source_num, "unexpected final choice label"))
                        break
                    options["abcd"[i]] = normalize(match.group(2) if match else text)
                    if marked:
                        marked_choices.append("abcd"[i])
                if len(options) != len(option_parts) or len(marked_choices) != 1:
                    skipped.append((chapter, source_num, "missing or multiple marked choices"))
                    continue
                item.update({"q": parts[0][0], "options": options, "ans": marked_choices[0]})
            elif len(parts) == 2 and parts[1][1] and parts[1][0] == parts[1][1]:
                item.update({"q": parts[0][0], "answerText": parts[1][1]})
            elif len(parts) == 1 and parts[0][1]:
                answer_text = parts[0][1]
                prompt = parts[0][0]
                if not prompt.endswith(answer_text):
                    skipped.append((chapter, source_num, "answer is embedded in prompt"))
                    continue
                item.update({"q": prompt[: -len(answer_text)].strip(), "answerText": answer_text})
            else:
                skipped.append((chapter, source_num, "missing marked answer or incomplete options"))
                continue
            questions.append(item)

    output.write_text(
        "// Generated from LSD_hard_cang.docx by tools/import_lsd.py.\n"
        "const LSD_QUESTIONS = " + json.dumps(questions, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Imported {len(questions)} questions ({sum('answerText' in q for q in questions)} fill-ins).")
    print(f"Skipped {len(skipped)} without a usable marked answer.")
    for row in skipped:
        print("  ", row)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
