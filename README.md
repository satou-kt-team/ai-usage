# ai-usage

AI の使用率（数字だけ）を置く公開リポジトリ。iPhone の Scriptable ウィジェット用。

- ブランチ `data` に置く（main は README だけ）。
- `usage.json`：サーバーの `ai-usage-publish` が20分ごとに更新する。中身は残り％・リセット時刻・API の今月の額だけで、トークンやログイン情報は入れない。
- `widget.js`：Scriptable に貼るスクリプト（Medium ウィジェット）。ログインなしで `usage.json` を読み、取れないときは前回の値を「古い」と表示する。
- このリポジトリでは GitHub Actions を使わない。
