from __future__ import annotations

import argparse
from pathlib import Path
from typing import Optional

from .format_post import format_note_markdown
from .transcribe import transcribe_audio


def _read_api_key(api_key: Optional[str], api_key_file: Optional[str]) -> Optional[str]:
    if api_key:
        return api_key.strip() or None
    if api_key_file:
        p = Path(api_key_file)
        if p.exists() and p.is_file():
            return p.read_text(encoding="utf-8").strip() or None
    return None


def _cmd_transcribe(args: argparse.Namespace) -> int:
    input_path = Path(args.input_path)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    transcript_path = out_dir / f"{input_path.stem}.txt"

    text = transcribe_audio(
        input_path=input_path,
        model_name=args.model,
        language=args.language,
        device=args.device,
        compute_type=args.compute_type,
    )

    transcript_path.write_text(text, encoding="utf-8")
    print(f"Saved: {transcript_path}")
    return 0


def _cmd_post(args: argparse.Namespace) -> int:
    transcript_path = Path(args.transcript_path)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    md_path = out_dir / f"{transcript_path.stem}.md"

    resolved_api_key = _read_api_key(args.api_key, args.api_key_file)
    use_ai = not args.no_ai

    transcript = transcript_path.read_text(encoding="utf-8")
    markdown = format_note_markdown(
        transcript=transcript,
        title=args.title or transcript_path.stem,
        use_ai=use_ai,
        api_key=resolved_api_key,
    )

    md_path.write_text(markdown, encoding="utf-8")
    print(f"Saved: {md_path}")
    return 0


def _cmd_pipeline(args: argparse.Namespace) -> int:
    input_path = Path(args.input_path)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    transcript_path = out_dir / f"{input_path.stem}.txt"
    md_path = out_dir / f"{input_path.stem}.md"

    resolved_api_key = _read_api_key(args.api_key, args.api_key_file)
    use_ai = not args.no_ai

    transcript = transcribe_audio(
        input_path=input_path,
        model_name=args.model,
        language=args.language,
        device=args.device,
        compute_type=args.compute_type,
    )
    transcript_path.write_text(transcript, encoding="utf-8")

    markdown = format_note_markdown(
        transcript=transcript,
        title=args.title or input_path.stem,
        use_ai=use_ai,
        api_key=resolved_api_key,
    )
    md_path.write_text(markdown, encoding="utf-8")

    print(f"Saved: {transcript_path}")
    print(f"Saved: {md_path}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="voice_blog", add_help=True)
    sub = p.add_subparsers(dest="command", required=True)

    p_trans = sub.add_parser("transcribe")
    p_trans.add_argument("input_path")
    p_trans.add_argument("--out-dir", "-o", default="out")
    p_trans.add_argument("--model", default="small")
    p_trans.add_argument("--language", default="ja")
    p_trans.add_argument("--device", default="cpu", choices=["cpu", "cuda", "auto"])
    p_trans.add_argument("--compute-type", default="int8")
    p_trans.set_defaults(func=_cmd_transcribe)

    p_post = sub.add_parser("post")
    p_post.add_argument("transcript_path")
    p_post.add_argument("--out-dir", "-o", default="out")
    p_post.add_argument("--title", default=None)
    p_post.add_argument("--use-ai", action="store_true", help="(互換用。デフォルトでAIは有効)")
    p_post.add_argument("--no-ai", action="store_true", help="AI整形を無効化")
    p_post.add_argument("--api-key", default=None)
    p_post.add_argument("--api-key-file", default=None)
    p_post.set_defaults(func=_cmd_post)

    p_pipe = sub.add_parser("pipeline")
    p_pipe.add_argument("input_path")
    p_pipe.add_argument("--out-dir", "-o", default="out")
    p_pipe.add_argument("--model", default="small")
    p_pipe.add_argument("--language", default="ja")
    p_pipe.add_argument("--device", default="cpu", choices=["cpu", "cuda", "auto"])
    p_pipe.add_argument("--compute-type", default="int8")
    p_pipe.add_argument("--title", default=None)
    p_pipe.add_argument("--use-ai", action="store_true", help="(互換用。デフォルトでAIは有効)")
    p_pipe.add_argument("--no-ai", action="store_true", help="AI整形を無効化")
    p_pipe.add_argument("--api-key", default=None)
    p_pipe.add_argument("--api-key-file", default=None)
    p_pipe.set_defaults(func=_cmd_pipeline)

    return p


def main(argv: Optional[list[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))
