"""Extract the four onthiptit HTML previews as one question bank."""

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path


EXPECTED = [17, 48, 73, 52]
VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}


class Element:
    def __init__(self, tag, attrs=None):
        self.tag = tag
        self.attrs = dict(attrs or [])
        self.children = []

    def has_class(self, name):
        return name in self.attrs.get("class", "").split()

    def descendants(self):
        for child in self.children:
            if isinstance(child, Element):
                yield child
                yield from child.descendants()

    def find(self, tag, class_name=None):
        return next((node for node in self.descendants()
                     if node.tag == tag and (class_name is None or node.has_class(class_name))), None)

    def text(self):
        return "".join(child.text() if isinstance(child, Element) else child for child in self.children)


class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Element("root")
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Element(tag, attrs))

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def clean(text):
    return re.sub(r"\s+", " ", text).strip()


def parse_file(path, chapter, start_num):
    parser = Parser()
    parser.feed(path.read_text(encoding="utf-8"))
    rows = [node for node in parser.root.descendants() if node.tag == "li" and node.has_class("preview-item")]
    if len(rows) != EXPECTED[chapter]:
        raise ValueError(f"{path.name}: expected {EXPECTED[chapter]} questions, found {len(rows)}")
    questions = []
    for local_num, row in enumerate(rows, 1):
        number_node = row.find("span", "q-no")
        question_node = row.find("p", "preview-q")
        choice_list = row.find("ul", "rv-choices")
        explanation_node = row.find("div", "explain")
        if not all((number_node, question_node, choice_list)):
            raise ValueError(f"{path.name}: incomplete question {local_num}")
        number_match = re.fullmatch(r"Câu\s+(\d+)", clean(number_node.text()))
        if not number_match or int(number_match.group(1)) != local_num:
            raise ValueError(f"{path.name}: unexpected question number at row {local_num}")

        choices = [node for node in choice_list.children if isinstance(node, Element) and node.tag == "li"]
        if len(choices) != 4:
            raise ValueError(f"{path.name}: expected four choices for question {local_num}")
        options = {}
        correct = []
        for index, choice in enumerate(choices):
            letter = choice.find("span", "letter")
            value = choice.find("span", "choice-text")
            key = "abcd"[index]
            if letter is None or value is None or clean(letter.text()).lower() != key:
                raise ValueError(f"{path.name}: invalid choice label at question {local_num}")
            options[key] = clean(value.text())
            if choice.has_class("is-ok"):
                correct.append(key)
        if len(correct) != 1 or not all(options.values()):
            raise ValueError(f"{path.name}: invalid answer at question {local_num}")

        explanation_p = explanation_node.find("p") if explanation_node else None
        explanation = clean(explanation_p.text()) if explanation_p else ""
        question = {
            "num": start_num + local_num,
            "chapter": chapter,
            "chapterNum": local_num,
            "q": clean(question_node.text()),
            "options": options,
            "ans": correct[0],
        }
        if not question["q"]:
            raise ValueError(f"{path.name}: empty question {local_num}")
        if explanation:
            question["explanation"] = explanation
        questions.append(question)
    return questions


def main(paths, output):
    if len(paths) != 4:
        raise ValueError("Provide files in this order: Nhập môn, Chương 1, Chương 2, Chương 3")
    questions = []
    for chapter, path in enumerate(paths):
        questions.extend(parse_file(path, chapter, len(questions)))
    output.write_text(
        "// Generated from the four onthiptit HTML files by tools/import_onthiptit.py.\n"
        "const ONTHIPTIT_QUESTIONS = " + json.dumps(questions, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Imported {len(questions)} questions; {sum('explanation' in q for q in questions)} have explanations.")


if __name__ == "__main__":
    main([Path(value) for value in sys.argv[1:-1]], Path(sys.argv[-1]))
