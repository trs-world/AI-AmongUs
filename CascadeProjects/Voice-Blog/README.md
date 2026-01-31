# Voice-Blog

ラジオ音声を文字起こしして、Noteに貼り付けできるブログ形式（Markdown）にまとめるツールです。

## セットアップ

- Python を用意
- ffmpeg をインストール（`faster-whisper` の音声デコードで必要）

依存関係:

```bash
pip install -r requirements.txt
```

（AIで整形したい場合は追加で `openai` を入れてください）

```bash
pip install openai
```

## 使い方

### 1) 文字起こし

```bash
python -m voice_blog transcribe path\\to\\radio.mp3 --out-dir out --model small --language ja
```

### 2) Note用Markdown生成

```bash
python -m voice_blog post out\\radio.txt --out-dir out --title "今回のラジオ" --use-ai
```

APIキーをコマンドに渡す場合:

```bash
python -m voice_blog post out\\radio.txt --out-dir out --title "今回のラジオ" --use-ai --api-key "sk-..."
```

APIキーをファイルから読む場合（例: `C:\\keys\\openai.txt` にキーだけ書いておく）:

```bash
python -m voice_blog post out\\radio.txt --out-dir out --title "今回のラジオ" --use-ai --api-key-file C:\\keys\\openai.txt
```

AI整形を使わない場合:

```bash
python -m voice_blog post out\\radio.txt --out-dir out --no-ai
```

### 3) 一括実行（音声→文字起こし→Markdown）

```bash
python -m voice_blog pipeline path\\to\\radio.mp3 --out-dir out --model small --language ja --title "今回のラジオ" --use-ai
```

APIキーをコマンドに渡す場合:

```bash
python -m voice_blog pipeline path\\to\\radio.mp3 --out-dir out --title "今回のラジオ" --use-ai --api-key "sk-..."
```

## AI整形（任意）

環境変数 `OPENAI_API_KEY` が設定されている場合のみAI整形が有効になります。

- `OPENAI_API_KEY`: OpenAI APIキー
- `OPENAI_MODEL`: 省略可（デフォルト `gpt-4o-mini`）
