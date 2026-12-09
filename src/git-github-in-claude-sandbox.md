+++
title = "Claude sandbox 内で Git / GitHub を扱う"
date = 2026-12-09T20:00:00+09:00
+++

[Thoughtworks Technology Radar でも上がっていた脅威モデリング](https://notes.januswel.com/technology-radar-vol-35/#Threat_modeling:_%E8%84%85%E5%A8%81%E3%83%A2%E3%83%87%E3%83%AA%E3%83%B3%E3%82%B0)をやった結果、まあちょっと動いたほうが良いでしょうということでまずは sandbox を固めましょうというやつ。まだいろいろ最中なので落ち着いたらまとめるが GitHub とのやりとりは最低ラインでも割と複雑だったので先に書いておく。

## ポリシー

1. AI には git も含めて参照系のみ許可する
    - [intent debt / cognitive debt](https://arxiv.org/abs/2603.22106) の最小化を狙う
    - [lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) の観点から更新系の権限を持たせるのは危ないと判断した
2. GitHub には gh 経由でアクセスさせる
    - [情報収集の際は自律的に動いてほしいので CLI に寄せる](https://circleci.com/blog/mcp-vs-cli/)
    - 自分では gh を叩かない
3. 最低限の権限だけ持たせた fine-grained PAT で影響範囲を絞る
    - PAT は 1Password で管理し、coding agent 起動時に 1Password CLI で流し込む
    - Projects で repo をまたげるので、プロジェクトごとに 1 つの PAT 発行して利便性と影響のバランスをとる
4. coding agent として Claude Code を使う
    - `claude` コマンドで明示的に対話モードで起動する
5. CLAUDE.md、Permissions、Sandboxing でレイヤー別に対処する
    - それぞれ効くところが違う

設定をそれぞれ記載していく。

前提として [1Password CLI のセットアップ](https://www.1password.dev/cli/get-started)は済ませておくこと。

## CLAUDE.md

次を入れておく。最近のモデルは素直なのでこれだけでちゃんと効く。

```
`git` / `gh` コマンドは参照系のみ実行して良い
```

## `permissions`

git の更新系は ~/.claude/settings.json の `permissions` で止める。

```json:~/.claude/settings.json
{
  "permissions": {
    "disableBypassPermissionsMode": "disable",
    "deny": [
      "Edit(~/work/**/.git/HEAD)",
      "Edit(~/work/**/.git/objects/**)",
      "Edit(~/work/**/.git/refs/**)",
      "Edit(~/work/**/.git/packed-refs)",
      "Edit(~/work/**/.git/logs/**)",
      "Bash(git checkout:*)",
      "Bash(git * checkout *)",
      "Bash(git restore:*)",
      "Bash(git * restore *)",
      "Bash(git clean:*)",
      "Bash(git * clean *)",
      "Bash(git reset:*)",
      "Bash(git * reset *)"
    ]
  }
}
```

[`permissions` で指定した Edit のパスは sandbox にもマージされる](https://code.claude.com/docs/en/sandboxing#permission-rules)のでこれだけで commit などが止まる。

Bash で指定しているサブコマンド群は Edit で指定したものを書き換えずに更新するものたち。ないと commit 前の変更が吹っ飛ぶ可能性が残る。最近のモデルは素直だからそんなのは見たことがないが。


## `sandbox.filesystem`

同じく ~/.claude/settings.json の `sandbox.filesystem` は次。基本的に working tree と git / gh それぞれの設定のみ見せる。

```json:~/.claude/settings.json
{
  "sandbox": {
    "filesystem": {
      "denyRead": [
        "~/"
      ],
      "allowRead": [
        "~/work",
        "~/.config/git",
        "~/.config/gh/config.yml"
      ]
    }
  }
}
```

ここで注意が必要なのはふたつ。

### gh の hosts.yml

[OS がセキュアにクレデンシャルを格納できる仕組みを持っていない場合や `--insecure-storage` を指定した場合](https://cli.github.com/manual/gh_auth_login)は [~/.config/gh/hosts.yml にトークンが書かれてしまう](https://github.com/cli/cli/pull/7023)。

さらに gh は hosts.yml が存在していると必ず読みにいき、権限がない場合は実行失敗になる。hosts.yml が読めるもしくは存在せず、さらに GH_TOKEN が指定されていれば GH_TOKEN 経由のアクセスをする。かなり癖がある。

で、サーバーや最小限構成の distro Linux などではあえて GNOME keyring など動かしてないこともあり、ふとした瞬間に hosts.yml が書き出されてしまう。上記の設定はその場合に失敗するので気付けるはず。手元で使うマシンであれば、最近の OS はすべてサポートしているのであまり気にしなくてよい。

### macOS の symlink

macOS の場合、symlink の先のファイルなどを直接 `allowRead` に書いた場合、きちんと解決されないようだ。

```sh
ln -s ~/a ~/b
```

このように symlink 張っている場合、~/b/c.yml という形での `allowRead` 指定は operation not permitted になる。この場合 ~/a/c.yml という実体への `allowRead` 指定があってもダメなようだ。

この場合は ~/b を `allowRead` してやる必要がある。symlink ファイルを許可するとリンク先のツリーすべてが読めるようになるが仕方ない。最小限だけ開けたいとしてファイル指定するのが仇になってしまっている。これは sandbox 機能で使われている Seatbelt の挙動で、macOS 特有のようだ。

うちでは [dotfiles](https://github.com/januswel/dotfiles) で設定を管理していて、これを手元に持ってきて symlink 作っているのでハマった。


## 環境変数をマスクする

[Claude Code からは環境変数が見えないが通信する際に実際の値に差し替える、という機能がある](https://code.claude.com/docs/ja/sandboxing#mask-credentials)。これを使ってトークンが漏れる可能性を潰す。 ~/.claude/settings.json に書かないといけないようだ。

```json:~/.claude/settings.json
{
  "sandbox": {
    "credentials": {
      "envVars": [
        {
          "name": "GH_TOKEN",
          "mode": "mask",
          "injectHosts": [
            "api.github.com"
          ]
        }
      ]
    }
  }
}
```

これを使うには `sandbox.network.tlsTerminate` を設定する必要がある。

```json:~/.claude/settings.json
{
  "sandbox": {
    "network": {
      "tlsTerminate": {},
      "allowedDomains": [
        "*.github.com"
      ]
    }
  }
}
```

## fine-grained PAT

細かい説明は[公式サイト](https://docs.github.com/ja/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)を見てもらったほうがいいが、ポイントだけ書いておく。

- 対象 repo は個別に指定すべき
    - あとから増やせる
- 今回のポリシーに沿った Permissions は次をすべて Read-only
    - Repositories
        - Actions
        - Commit statuses
        - Contents
        - Issues
        - Metadata
    - Organizations
        - Projects

これで発行したものを 1Password の API credentials として保存しておく。


## claude 起動用スクリプト

こういうものを定義しておく。

```sh
cc() {
  project="$1"; shift
  OP_BIOMETRIC_UNLOCK_ENABLED=true \
    op run \
    --account <signin URL> \
    --env-file="$HOME/.config/claude-env/${project}" \
    --no-masking \
    -- claude "$@"
}
```

`<signin URL>` はそれぞれの環境用に変えてほしい。

[`OP_BIOMETRIC_UNLOCK_ENABLED` は CLI から 1Password アプリを見つけられないというバグがあるようでその迂回](https://www.1password.community/1password-at-work-58/op-cli-desktop-app-integration-fails-under-macos-tcc-group-container-protection-25123)。

`--no-masking` を指定しないと claude からの標準出力をパイプして伏字にして表示という処理をするらしく、claude が[非対話型モード](https://github.com/vadimdemedes/ink/blob/master/readme.md#interactive)で起動してしまう。


## プロジェクト用設定ファイル

で、例えば ~/.config/claude-env/awsomeproject を作って次のように書いておく。

```
GH_TOKEN=op://<vault id>/<item id>/credential
```

それぞれの ID は [`vault list`](https://www.1password.dev/cli/reference/management-commands/vault#vault-list) や [`item list`](https://www.1password.dev/cli/reference/management-commands/item#item-list) などのサブコマンドで調べること。このときにも `OP_BIOMETRIC_UNLOCK_ENABLED=true` を指定しないとダメな模様。


## 起動

```sh
cc awsomeproject
```

これで 1Password からの生体認証が求められて、Claude Code が立ち上がり、「直近 PR でなにやったっけ」などと聞いて返ってくれば OK。

