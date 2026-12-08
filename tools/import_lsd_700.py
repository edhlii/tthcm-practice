"""Extract the 700-question bank and its available explanations from HTML."""

import json
import re
import sys
from pathlib import Path


def extract_json(source, name):
    match = re.search(r"\bconst\s+" + name + r"\s*=\s*([^\r\n]+);", source)
    if not match:
        raise ValueError(f"Missing {name} in HTML source")
    return json.loads(match.group(1))


def main(source_path, output_path):
    source = source_path.read_text(encoding="utf-8")
    raw_questions = extract_json(source, "QUIZ_DATA")
    explanations = extract_json(source, "EXPLANATIONS")
    if len(raw_questions) != 700:
        raise ValueError(f"Expected 700 questions, found {len(raw_questions)}")

    questions = []
    seen = set()
    for index, item in enumerate(raw_questions, 1):
        source_id = f"ch{item['ch']}_q{item['num']}"
        if source_id in seen:
            raise ValueError(f"Duplicate question ID: {source_id}")
        seen.add(source_id)
        if set(item["options"]) != set("ABCD"):
            raise ValueError(f"Invalid option labels: {source_id}")
        options = {key.lower(): item["options"][key].strip() for key in "ABCD"}
        answer = item["ans"].lower()
        if answer not in options or not item["q"].strip() or any(not value for value in options.values()):
            raise ValueError(f"Invalid question: {source_id}")
        question = {
            "num": index,
            "chapter": item["ch"],
            "chapterNum": item["num"],
            "q": item["q"].strip(),
            "options": options,
            "ans": answer,
        }
        if source_id in explanations:
            question["explanation"] = explanations[source_id].strip()
        questions.append(question)

    if set(explanations) - seen:
        raise ValueError("Explanations refer to missing questions")
    output_path.write_text(
        "// Generated from the 700-question Lịch sử Đảng HTML by tools/import_lsd_700.py.\n"
        "const LSD_700_QUESTIONS = " + json.dumps(questions, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Imported {len(questions)} questions; {len(explanations)} have explanations.")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
