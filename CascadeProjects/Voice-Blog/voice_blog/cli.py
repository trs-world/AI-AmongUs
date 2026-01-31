from __future__ import annotations

from pathlib import Path
from typing import Optional

import typer
from rich.console import Console

from .format_post import format_note_markdown
from .transcribe import transcribe_audio

app = typer.Typer(add_completion=False)
console = Console()


@app.command()
def transcribe(
    input_path: Path = typer.Argument(..., exists=True, dir_okay=False, readable=True),
    out_dir: Path = typer.Option(Path("out"), "--out-dir", "-o"),
    model: str = typer.Option("small", "--model"),
    language: Optional[str] = typer.Option("ja", "--language"),
) -> None:
    """音声ファイルを文字起こしして out_dir に保存します。"""

    out_dir.mkdir(parents=True, exist_ok=True)
    transcript_path = out_dir / f"{input_path.stem}.txt"

    console.print(f"[bold]Input:[/bold] {input_path}")
    console.print(f"[bold]Model:[/bold] {model}")

    text = transcribe_audio(
        input_path=input_path,
        model_name=model,
        language=language,
    )

    transcript_path.write_text(text, encoding="utf-8")
    console.print(f"[green]Saved:[/green] {transcript_path}")


@app.command()
def post(
    transcript_path: Path = typer.Argument(..., exists=True, dir_okay=False, readable=True),
    out_dir: Path = typer.Option(Path("out"), "--out-dir", "-o"),
    title: Optional[str] = typer.Option(None, "--title"),
    use_ai: bool = typer.Option(False, "--use-ai"),
    no_ai: bool = typer.Option(False, "--no-ai"),
    api_key: Optional[str] = typer.Option(None, "--api-key"),
    api_key_file: Optional[Path] = typer.Option(
        None,
        "--api-key-file",
        exists=True,
        dir_okay=False,
        readable=True,
    ),
    examples_dir: Optional[Path] = typer.Option(
        None,
        "--examples-dir",
        exists=True,
        file_okay=False,
        readable=True,
        help="過去の執筆例（Markdownファイル）が格納されたディレクトリ。文体を学習させるために使用します。",
    ),
) -> None:
    """文字起こしテキストからNote貼り付け用Markdownを生成します。"""

    out_dir.mkdir(parents=True, exist_ok=True)
    md_path = out_dir / f"{transcript_path.stem}.md"

    resolved_api_key = api_key
    if not resolved_api_key:
        if api_key_file:
            resolved_api_key = api_key_file.read_text(encoding="utf-8").strip() or None
        elif Path("openai.txt").exists():
             resolved_api_key = Path("openai.txt").read_text(encoding="utf-8").strip() or None


    transcript = transcript_path.read_text(encoding="utf-8")
    
    example_texts = []
    if examples_dir and examples_dir.exists():
        # Markdownファイルを名前順で取得し、最大3つまで読み込む
        md_files = sorted(list(examples_dir.glob("*.md")))[:3]
        for f in md_files:
            try:
                content = f.read_text(encoding="utf-8").strip()
                if content:
                    example_texts.append(content)
            except Exception as e:
                console.print(f"[yellow]Warning:[/yellow] Failed to read example file {f}: {e}")

    markdown = format_note_markdown(
        transcript=transcript,
        title=title or transcript_path.stem,
        use_ai=not no_ai,
        api_key=resolved_api_key,
        example_texts=example_texts,
    )

    md_path.write_text(markdown, encoding="utf-8")
    console.print(f"[green]Saved:[/green] {md_path}")


@app.command()
def pipeline(
    input_path: Path = typer.Argument(..., exists=True, dir_okay=False, readable=True),
    out_dir: Path = typer.Option(Path("out"), "--out-dir", "-o"),
    model: str = typer.Option("small", "--model"),
    language: Optional[str] = typer.Option("ja", "--language"),
    title: Optional[str] = typer.Option(None, "--title"),
    use_ai: bool = typer.Option(False, "--use-ai"),
    no_ai: bool = typer.Option(False, "--no-ai"),
    api_key: Optional[str] = typer.Option(None, "--api-key"),
    api_key_file: Optional[Path] = typer.Option(
        None,
        "--api-key-file",
        exists=True,
        dir_okay=False,
        readable=True,
    ),
    examples_dir: Optional[Path] = typer.Option(
        None,
        "--examples-dir",
        exists=True,
        file_okay=False,
        readable=True,
        help="過去の執筆例（Markdownファイル）が格納されたディレクトリ。文体を学習させるために使用します。",
    ),
) -> None:
    """音声→文字起こし→Note用Markdown生成を一括実行します。"""

    out_dir.mkdir(parents=True, exist_ok=True)
    transcript_path = out_dir / f"{input_path.stem}.txt"
    md_path = out_dir / f"{input_path.stem}.md"

    resolved_api_key = api_key
    if not resolved_api_key:
        if api_key_file:
            resolved_api_key = api_key_file.read_text(encoding="utf-8").strip() or None
        elif Path("openai.txt").exists():
             resolved_api_key = Path("openai.txt").read_text(encoding="utf-8").strip() or None

    transcript = transcribe_audio(
        input_path=input_path,
        model_name=model,
        language=language,
    )
    transcript_path.write_text(transcript, encoding="utf-8")

    transcript_path.write_text(transcript, encoding="utf-8")

    example_texts = []
    if examples_dir and examples_dir.exists():
        # Markdownファイルを名前順で取得し、最大3つまで読み込む
        md_files = sorted(list(examples_dir.glob("*.md")))[:3]
        for f in md_files:
            try:
                content = f.read_text(encoding="utf-8").strip()
                if content:
                    example_texts.append(content)
            except Exception as e:
                console.print(f"[yellow]Warning:[/yellow] Failed to read example file {f}: {e}")

    markdown = format_note_markdown(
        transcript=transcript,
        title=title or input_path.stem,
        use_ai=not no_ai,
        api_key=resolved_api_key,
        example_texts=example_texts,
    )
    md_path.write_text(markdown, encoding="utf-8")

    console.print(f"[green]Saved:[/green] {transcript_path}")
    console.print(f"[green]Saved:[/green] {md_path}")
