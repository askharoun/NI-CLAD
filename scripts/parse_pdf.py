from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
PDF_PATH = ROOT / "CLAD Sample Exam.pdf"
SOURCE_IMAGES_DIR = ROOT / "images"
PUBLIC_IMAGES_DIR = ROOT / "public" / "assets" / "questions"
DATA_DIR = ROOT / "data"
OUTPUT_PATH = DATA_DIR / "questions.json"
ANSWER_LETTERS = ["A", "B", "C", "D"]


def main() -> None:
    reader = PdfReader(str(PDF_PATH))
    questions = parse_questions(reader)
    answers = parse_answers(reader.pages[-1].extract_text() or "")
    image_map = build_image_map()

    compiled = []
    for question in questions:
        question_id = question["id"]
        image_meta = image_map.get(question_id, default_image_meta(question_id))
        correct_answers = answers.get(question_id, [])
        has_blank_choice = any(not value for value in question["choices"].values())
        has_visual_aid = bool(
            image_meta["images"]["diagram"]
            or image_meta["images"]["support"]
            or image_meta["images"]["choiceImages"]
            or has_blank_choice
        )

        compiled.append(
            {
                "id": question_id,
                "prompt": question["prompt"],
                "choices": question["choices"],
                "correctAnswers": correct_answers,
                "isMultiSelect": len(correct_answers) > 1,
                "sharedWith": image_meta["sharedWith"],
                "sourceFolder": image_meta["sourceFolder"],
                "hasVisualAid": has_visual_aid,
                "images": image_meta["images"],
            }
        )

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(compiled, indent=2), encoding="utf-8")
    print(f"Wrote {len(compiled)} questions to {OUTPUT_PATH}")


def parse_questions(reader: PdfReader) -> list[dict[str, object]]:
    source_text = "\n".join(page.extract_text() or "" for page in reader.pages[2:14])
    source_text = re.sub(r"CLAD Sample Exam\s*\n\s*Page \d+ of 15\s*", "\n", source_text)
    source_text = source_text.replace("Sample Exam Items:", "")
    source_text = re.sub(
        r"More than one answer may be correct for these questions\.\s+Circle ALL of the correct\s+answers\.\s*",
        "",
        source_text,
        flags=re.MULTILINE,
    )
    source_text = re.sub(r"\n{3,}", "\n\n", source_text)

    questions: list[dict[str, object]] = []
    for block in re.split(r"\n(?=\d+\. )", source_text):
        block = block.strip()
        if not re.match(r"^\d+\. ", block):
            continue

        question_match = re.match(r"^(\d+)\.\s*(.*)$", block, flags=re.DOTALL)
        if not question_match:
            continue

        question_id = int(question_match.group(1))
        body = question_match.group(2).strip()
        choice_matches = list(re.finditer(r"(?m)^([a-d])\.\s*", body))
        prompt = clean_text(body[: choice_matches[0].start()] if choice_matches else body)

        choices = {letter: "" for letter in ANSWER_LETTERS}
        for index, match in enumerate(choice_matches):
            answer = match.group(1).upper()
            next_start = (
                choice_matches[index + 1].start()
                if index + 1 < len(choice_matches)
                else len(body)
            )
            choices[answer] = clean_text(body[match.end() : next_start])

        questions.append({"id": question_id, "prompt": prompt, "choices": choices})

    return questions


def parse_answers(solution_text: str) -> dict[int, list[str]]:
    answer_map: dict[int, list[str]] = {}
    for question_id, answer_blob in re.findall(
        r"(\d+)\.\s*([a-d](?:\s*,\s*[a-d])*)", solution_text, flags=re.IGNORECASE
    ):
        answer_map[int(question_id)] = [
            answer.strip().upper() for answer in answer_blob.split(",")
        ]

    return answer_map


def build_image_map() -> dict[int, dict[str, object]]:
    if PUBLIC_IMAGES_DIR.exists():
        shutil.rmtree(PUBLIC_IMAGES_DIR)
    PUBLIC_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    question_map: dict[int, dict[str, object]] = {}

    for folder in sorted(SOURCE_IMAGES_DIR.iterdir(), key=natural_sort_key):
        if not folder.is_dir():
            continue

        question_ids = [int(value) for value in re.findall(r"\d+", folder.name)]
        folder_slug = "-".join(str(value) for value in question_ids)
        target_dir = PUBLIC_IMAGES_DIR / folder_slug
        target_dir.mkdir(parents=True, exist_ok=True)

        copied_assets = []
        for image_path in sorted(folder.glob("*.png"), key=natural_sort_key):
            filename_slug = slugify(image_path.stem)
            destination = target_dir / f"{filename_slug}{image_path.suffix.lower()}"
            shutil.copy2(image_path, destination)
            copied_assets.append(
                {
                    "originalName": image_path.name,
                    "stem": image_path.stem,
                    "slug": filename_slug,
                    "path": f"/assets/questions/{folder_slug}/{destination.name}",
                }
            )

        main_image = select_main_image(copied_assets, folder_slug, question_ids)
        diagram = next(
            (
                asset["path"]
                for asset in copied_assets
                if asset["slug"] in {"diagram", "helper"}
            ),
            None,
        )
        choice_images = {
            answer: asset["path"]
            for answer in ANSWER_LETTERS
            for asset in copied_assets
            if asset["slug"] == f"option-{answer.lower()}"
        }
        consumed_paths = {
            value
            for value in [
                main_image,
                diagram,
                *choice_images.values(),
            ]
            if value
        }
        support_assets = [
            {
                "id": asset["slug"],
                "label": asset["stem"],
                "path": asset["path"],
            }
            for asset in copied_assets
            if asset["path"] not in consumed_paths
        ]

        for question_id in question_ids:
            question_map[question_id] = {
                "sharedWith": [value for value in question_ids if value != question_id],
                "sourceFolder": folder.name,
                "images": {
                    "originalScan": main_image,
                    "diagram": diagram,
                    "support": support_assets,
                    "choiceImages": choice_images,
                },
            }

    return question_map


def select_main_image(
    assets: list[dict[str, str]], folder_slug: str, question_ids: list[int]
) -> str | None:
    preferred_slugs = [folder_slug, str(question_ids[0])]

    for preferred in preferred_slugs:
        for asset in assets:
            if asset["slug"] == preferred:
                return asset["path"]

    if not assets:
        return None

    return assets[0]["path"]


def default_image_meta(question_id: int) -> dict[str, object]:
    return {
        "sharedWith": [],
        "sourceFolder": str(question_id),
        "images": {
            "originalScan": None,
            "diagram": None,
            "support": [],
            "choiceImages": {},
        },
    }


def clean_text(value: str) -> str:
    value = value.replace("\u2019", "'").replace("\u201c", '"').replace("\u201d", '"')
    value = re.sub(r"[ \t]+", " ", value)
    value = re.sub(r" *\n *", "\n", value)
    value = re.sub(r"\n\.\s*(?=\n|$)", "\n", value)
    return value.strip()


def natural_sort_key(path: Path) -> list[object]:
    return [int(text) if text.isdigit() else text.lower() for text in re.split(r"(\d+)", path.name)]


def slugify(value: str) -> str:
    value = value.strip().lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    value = re.sub(r"-{2,}", "-", value)
    return value.strip("-")


if __name__ == "__main__":
    main()
