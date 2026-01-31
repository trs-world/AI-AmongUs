from __future__ import annotations

from datetime import date

from .openai_client import try_generate_note_markdown_with_ai


def _strip_code_fence_if_present(text: str) -> str:
    t = text.strip()
    if not t.startswith("```"):
        return text

    lines = t.splitlines()
    if len(lines) < 3:
        return text

    if not lines[0].startswith("```"):
        return text
    if not lines[-1].strip().startswith("```"):
        return text

    inner = "\n".join(lines[1:-1]).strip()
    return inner + "\n"


def _fallback_markdown(*, transcript: str, title: str) -> str:
    today = date.today().isoformat()
    transcript = transcript.strip()

    return (
        f"# {title}\n\n"
        f"{today}\n\n"
        "## 導入\n\n"
        "（ここに導入を入れる）\n\n"
        "## 内容\n\n"
        "（ここに話した内容を整理して入れる）\n\n"
        "## まとめ\n\n"
        "（ここにまとめを入れる）\n\n"
        "---\n\n"
        "## 文字起こし（全文）\n\n"
        f"{transcript}\n"
    )


def format_note_markdown(
    *,
    transcript: str,
    title: str,
    use_ai: bool = True,
    api_key: str | None = None,
    example_texts: list[str] | None = None,
) -> str:
    transcript = transcript.strip()

    if use_ai:
        ai_md = try_generate_note_markdown_with_ai(
            transcript=transcript,
            title=title,
            api_key=api_key,
            example_texts=example_texts,
        )
        if ai_md:
            return _strip_code_fence_if_present(ai_md)

    return _fallback_markdown(transcript=transcript, title=title)
