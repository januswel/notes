# Notes

[januswel の個人ブログ](https://notes.januswel.com)の素。

## Build

ツールは [mise](https://mise.jdx.dev/) で入れる。

```sh
mise install
pnpm install
mise run build
```

CI (Cloudflare Workers Builds) は `./build.sh` を実行する。mise を入れてから `mise run build` を呼ぶ。

## Local preview

```sh
mise run dev:local
```
