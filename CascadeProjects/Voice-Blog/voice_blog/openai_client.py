from __future__ import annotations

import os
from dotenv import load_dotenv

load_dotenv()

def try_generate_note_markdown_with_ai(
    *,
    transcript: str,
    title: str,
    api_key: str | None = None,
    example_texts: list[str] | None = None,
) -> str | None:
    api_key = api_key or os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None

    try:
        from openai import OpenAI  # type: ignore
    except Exception as e:
        print(f"Error importing OpenAI: {e}")
        return None

    client = OpenAI(api_key=api_key)

    examples_section = ""
    if example_texts:
        examples_str = "\n\n---\n\n".join(example_texts)
        examples_section = (
            "以下は、筆者の過去のブログ記事の例です。これらの文体、口調、見出しの付け方、導入・まとめのパターンを強く参考にしてください。\n"
            "## 過去の執筆例\n"
            f"{examples_str}\n"
            "## 執筆例終了\n\n"
        )

    prompt = (
        "あなたは編集者ではなく、筆者本人（ラジオの話者）として文章を書いてください。\n"
        "次のラジオ文字起こしを、Noteに投稿できるブログ記事としてMarkdownで整形してください。\n\n"
        f"{examples_section}"
        "【構成ルール】\n"
        "- 必ず『## 導入』→『## 内容』→『## まとめ』の順で構成する\n"
        "- 各大見出し(##)の間には必ず『---』で水平線を入れて視覚的に区切る\n"
        "- 文字起こし全文は載せない（記事として完成させる）\n\n"

        "【導入のルール】\n"
        "- 導入は簡潔に3〜5文程度。ラジオの近況報告（久しぶり、○日ぶり等）は入れない\n"
        "- 最初に挨拶と自己紹介、次にトピックの紹介、最後に記事で何を話すかの予告\n"
        "- 例: 「こんにちは、ゆっくりつるです。今回は〜についてお話しします。〜が話題になっていますよね。今回は〜を掘り下げていきます。」\n\n"

        "【内容のルール】\n"
        "- 『## 内容』の配下に『### 小見出し』で話題を分ける\n"
        "- さらに細かい項目がある場合は『#### 小小見出し』も使う\n"
        "- 長い段落は2〜3文ごとに改行を入れて読みやすくする\n"
        "- 箇条書きを使う場合、各項目には太字(`**〜**`)でラベルをつけ、その下に説明文を独立した行で書く\n"
        "- 重要なキーワードや概念は`**太字**`で強調する\n"
        "- 固有名詞、ツール名、数字（期間・回数など）は落とさない\n\n"

        "【まとめのルール】\n"
        "- 『## まとめ』は『## 内容』の外に独立したセクションとして書く\n"
        "- 要点の振り返り + 筆者の個人的意見（「個人的には〜」）+ 行動の促し（チャンネル紹介等）\n"
        "- 最後に締めの挨拶「それでは今日はこの辺で。良い一日を！」など\n\n"

        "【文体ルール】\n"
        "- 一人称は「僕」\n"
        "- 文字起こしの口癖（例: いや/まあ/〜って感じ/〜なんですよね）を適度に混ぜる\n"
        "- ただし読みやすさ優先で、フィラーは入れすぎない\n"
        "- ラジオ特有の表現（「ラジオを始めます」等）は入れない\n"
        "- 筆者の名前はゆっくりつるです\n\n"

        "【出力形式・改行ルール（非常に重要）】\n"
        "- 1文ごとに改行する。文末には半角スペース2つ(  )をつけてからの改行\n"
        "- 2〜3文ごとに空行を入れて段落を分ける\n"
        "- 見出しの前後には必ず空行を入れる\n"
        "- 箇条書きの各項目の後にも空行を入れる\n"
        "- 出力はMarkdown本文のみ。コードブロック(```)で絶対に囲わない\n"
        "- 最終出力はMarkdownのみ\n\n"

        f"タイトル: {title}\n\n"
        "文字起こし:\n"
        f"{transcript}\n"
    )

    try:
        resp = client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": "You are a helpful writing assistant."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=8000,
            temperature=0.4,
        )
    except Exception as e:
        print(f"Error calling OpenAI API: {e}")
        return None

    content = (resp.choices[0].message.content or "").strip()
    return content or None
