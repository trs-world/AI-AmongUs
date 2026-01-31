from __future__ import annotations

from pathlib import Path
from typing import Optional

from faster_whisper import WhisperModel


def transcribe_audio(
    *,
    input_path: Path,
    model_name: str = "small",
    language: Optional[str] = "ja",
    device: str = "cpu",
    compute_type: str = "int8",
) -> str:
    model = WhisperModel(model_name, device=device, compute_type=compute_type)

    segments, _info = model.transcribe(
        str(input_path),
        language=language,
        vad_filter=True,
    )

    parts: list[str] = []
    for s in segments:
        text = (s.text or "").strip()
        if text:
            parts.append(text)

    return "\n".join(parts).strip() + "\n"
